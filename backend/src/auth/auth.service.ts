import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import type { App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { MailgunService } from '../mail/mailgun.service';
import { FIREBASE_ADMIN } from '../common/firebase/firebase-admin.module';
import { JwtPayload } from '../common/types/jwt-payload.interface';
import { LoginDto } from './dto/login.dto';
import { LoginSocialDto, ProveedorSocial } from './dto/login-social.dto';
import { RegistroClienteDto } from './dto/registro-cliente.dto';
import { RestablecerClaveDto } from './dto/restablecer-clave.dto';

export interface TokenPair {
  token_acceso: string;
  token_refresco: string;
  expira_en: number; // segundos
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly SALT_ROUNDS = 12;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly mail: MailgunService,
    @Inject(FIREBASE_ADMIN) private readonly firebaseApp: App,
  ) { }

  // ─── Login ───────────────────────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<TokenPair> {
    const usuario = await this.prisma.usuarios.findFirst({
      where: { correo: dto.correo },
    });

    if (!usuario || !usuario.esta_activo) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const claveValida = await bcrypt.compare(dto.clave, usuario.clave_hash ?? '');
    if (!claveValida) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Actualizar último acceso (fire-and-forget)
    void this.prisma.usuarios.update({
      where: { id: usuario.id },
      data: { ultimo_acceso_en: new Date() },
    });

    return this.generarTokens(usuario.id, usuario.correo, usuario.es_admin_global ?? false);
  }

  // ─── Registro Cliente ─────────────────────────────────────────────────────

  async registroCliente(dto: RegistroClienteDto): Promise<{ id: string; correo: string }> {
    const existe = await this.prisma.usuarios.findFirst({
      where: { correo: dto.correo },
    });
    if (existe) throw new ConflictException('El correo ya está registrado');

    const clave_hash = await bcrypt.hash(dto.clave, this.SALT_ROUNDS);

    const resultado = await this.prisma.$transaction(async (tx) => {
      const usuario = await tx.usuarios.create({
        data: {
          correo: dto.correo,
          clave_hash,
          nombre_completo: dto.nombre_completo,
          telefono: dto.telefono,
          es_admin_global: false,
          esta_activo: true,
        },
      });

      await tx.clientes.create({
        data: {
          usuario_id: usuario.id,
        },
      });

      return usuario;
    });

    return { id: resultado.id, correo: resultado.correo };
  }

  // ─── Logout ───────────────────────────────────────────────────────────────

  async logout(userId: string, jti: string): Promise<void> {
    const ttl = this.config.get<number>('jwt.accessTtl') ?? 900;
    // Blacklist del access token
    await this.redis.setex(`blacklist:jwt:${jti}`, ttl, 'revoked');
    // Invalidar refresh tokens de este usuario (patrón: borrar todos)
    this.logger.log(`Logout: usuario ${userId}, jti ${jti}`);
  }

  // ─── Refresh Token ────────────────────────────────────────────────────────

  async refresh(payload: JwtPayload): Promise<TokenPair> {
    const usuario = await this.prisma.usuarios.findUnique({
      where: { id: payload.sub, esta_activo: true },
    });
    if (!usuario) throw new UnauthorizedException('Usuario no encontrado');

    return this.generarTokens(
      usuario.id,
      usuario.correo,
      usuario.es_admin_global ?? false,
    );
  }

  async refrescarPorToken(tokenRefresco: string): Promise<TokenPair> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(tokenRefresco, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Token de refresco inválido o expirado');
    }

    if (!payload?.sub || !payload?.jti) {
      throw new UnauthorizedException('Token de refresco malformado');
    }

    const key = `refresh:${payload.sub}:${payload.jti}`;
    const existe = await this.redis.exists(key);
    if (!existe) {
      throw new UnauthorizedException('Token de refresco revocado o expirado');
    }

    // Rotación estricta: invalidar el refresh token anterior antes de emitir el nuevo par
    await this.redis.del(key);
    return this.refresh(payload);
  }

  // ─── Olvidé mi clave ──────────────────────────────────────────────────────

  async olvideClave(correo: string): Promise<void> {
    const usuario = await this.prisma.usuarios.findFirst({
      where: { correo },
    });

    // No revelar si el correo existe o no (security by design)
    if (!usuario) return;

    const token = uuidv4();
    const expira = new Date();
    expira.setHours(expira.getHours() + 2); // TTL 2h

    await this.redis.setex(`reset:${token}`, 7200, usuario.id);

    await this.mail.sendEmail({
      to: correo,
      subject: 'Recuperación de contraseña — Peluquerías SaaS',
      text: `Hola ${usuario.nombre_completo},\n\nUsa este enlace para restablecer tu contraseña:\n\nhttps://app.peluquerias.bo/auth/restablecer?token=${token}\n\nEste enlace expira en 2 horas.\n\nSi no solicitaste esto, ignora este correo.`,
    });

    this.logger.log(`Password reset enviado a: ${correo}`);
  }

  // ─── Restablecer clave ────────────────────────────────────────────────────

  async restablecerClave(dto: RestablecerClaveDto): Promise<void> {
    const userId = await this.redis.get(`reset:${dto.token_recuperacion}`);
    if (!userId) throw new BadRequestException('Token de recuperación inválido o expirado');

    const clave_hash = await bcrypt.hash(dto.nueva_clave, this.SALT_ROUNDS);

    await this.prisma.usuarios.update({
      where: { id: userId },
      data: { clave_hash },
    });

    await this.redis.del(`reset:${dto.token_recuperacion}`);
    this.logger.log(`Clave restablecida para usuario: ${userId}`);
  }

  // ─── Login Social (Google / Facebook / Apple via Firebase) ───────────────

  async loginSocial(dto: LoginSocialDto): Promise<TokenPair> {
    // 1. Verificar el id_token con Firebase Admin (firma criptográfica)
    let uid: string;
    let email: string;
    let name: string | undefined;
    let picture: string | undefined;

    try {
      const decoded = await getAuth(this.firebaseApp).verifyIdToken(dto.id_token);
      uid = decoded.uid;
      email = decoded.email ?? '';
      name = decoded.name as string | undefined;
      picture = decoded.picture as string | undefined;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Error verificando id_token Firebase: ${msg}`);
      throw new UnauthorizedException('Token social inválido o expirado');
    }

    if (!email) throw new BadRequestException('El proveedor no devolvió un correo electrónico');

    // 2. Campo del proveedor en la tabla usuarios
    const socialData =
      dto.provider === ProveedorSocial.GOOGLE
        ? { google_id: uid }
        : dto.provider === ProveedorSocial.FACEBOOK
          ? { facebook_id: uid }
          : { apple_id: uid };

    // 3. Buscar usuario: primero por provider uid, luego por correo
    let usuario = await this.prisma.usuarios.findFirst({ where: socialData });

    if (!usuario) {
      usuario = await this.prisma.usuarios.findFirst({ where: { correo: email } });

      if (usuario) {
        // Cuenta existente con email+clave → vincular provider
        usuario = await this.prisma.usuarios.update({
          where: { id: usuario.id },
          data: socialData,
        });
      } else {
        // Primera vez → crear cuenta (clave_hash null: solo social)
        usuario = await this.prisma.$transaction(async (tx) => {
          const nuevo = await tx.usuarios.create({
            data: {
              correo: email,
              nombre_completo: name ?? email.split('@')[0],
              url_avatar: picture ?? null,
              ...socialData,
              esta_activo: true,
              es_admin_global: false,
            },
          });
          await tx.clientes.create({ data: { usuario_id: nuevo.id } });
          return nuevo;
        });
      }
    }

    if (!usuario.esta_activo) throw new UnauthorizedException('Cuenta suspendida');

    void this.prisma.usuarios.update({
      where: { id: usuario.id },
      data: { ultimo_acceso_en: new Date() },
    });

    this.logger.log(`Login social [${dto.provider}] uid=${uid} → usuario=${usuario.id}`);
    return this.generarTokens(usuario.id, usuario.correo, usuario.es_admin_global ?? false);
  }

  // ─── WebSocket Ticket ─────────────────────────────────────────────────────

  async generarWsTicket(userId: string): Promise<{ ticket: string }> {
    const ticket = uuidv4();
    await this.redis.setex(`ws_ticket:${ticket}`, 30, userId);
    return { ticket };
  }

  // ─── Helpers privados ─────────────────────────────────────────────────────

  private async generarTokens(
    userId: string,
    correo: string,
    esAdminGlobal: boolean,
  ): Promise<TokenPair> {
    const accessJti = uuidv4();
    const refreshJti = uuidv4();
    const accessTtl = this.config.get<number>('jwt.accessTtl') ?? 900;
    const refreshTtl = this.config.get<number>('jwt.refreshTtl') ?? 604800;

    const basePayload = {
      sub: userId,
      correo,
      es_admin_global: esAdminGlobal,
    };

    const [token_acceso, token_refresco] = await Promise.all([
      this.jwt.signAsync(
        { ...basePayload, jti: accessJti },
        {
          expiresIn: accessTtl,
          secret: this.config.get<string>('jwt.accessSecret'),
        },
      ),
      this.jwt.signAsync(
        { ...basePayload, jti: refreshJti },
        {
          expiresIn: refreshTtl,
          secret: this.config.get<string>('jwt.refreshSecret'),
        },
      ),
    ]);

    // Guardar refresh token con SU propio jti en Redis para validación y rotación
    await this.redis.setex(`refresh:${userId}:${refreshJti}`, refreshTtl, 'active');

    return { token_acceso, token_refresco, expira_en: accessTtl };
  }

  async validarWsTicket(ticket: string): Promise<string | null> {
    return this.redis.get(`ws_ticket:${ticket}`);
  }
}
