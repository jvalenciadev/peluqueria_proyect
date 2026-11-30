import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma/prisma.service';
import { ActualizarPerfilUsuarioDto, CambiarClaveDto } from './dto/usuarios.dto';

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) { }

  async obtenerPerfil(usuarioId: string) {
    const usuario = await this.prisma.usuarios.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        nombre_completo: true,
        correo: true,
        telefono: true,
        url_avatar: true,
        ultimo_acceso_en: true,
        creado_en: true,
      },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }

  async actualizarPerfil(usuarioId: string, dto: ActualizarPerfilUsuarioDto) {
    return this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: {
        ...(dto.nombre_completo !== undefined ? { nombre_completo: dto.nombre_completo } : {}),
        ...(dto.telefono !== undefined ? { telefono: dto.telefono } : {}),
        actualizado_en: new Date(),
      },
      select: {
        id: true,
        nombre_completo: true,
        correo: true,
        telefono: true,
        url_avatar: true,
        actualizado_en: true,
      },
    });
  }

  async cambiarClave(usuarioId: string, dto: CambiarClaveDto): Promise<void> {
    const usuario = await this.prisma.usuarios.findUnique({
      where: { id: usuarioId },
      select: { clave_hash: true },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    if (!usuario.clave_hash) {
      throw new UnauthorizedException('Cuenta sin clave configurada (usa login social)');
    }

    const valida = await bcrypt.compare(dto.clave_actual, usuario.clave_hash);
    if (!valida) throw new UnauthorizedException('Clave actual incorrecta');

    const nuevaHash = await bcrypt.hash(dto.clave_nueva, 12);
    await this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: { clave_hash: nuevaHash, actualizado_en: new Date() },
    });
  }
}
