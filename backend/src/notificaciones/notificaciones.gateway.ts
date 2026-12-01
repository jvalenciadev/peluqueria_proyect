import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException, OnModuleDestroy } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../common/redis/redis.service';
import type Redis from 'ioredis';

interface JwtWsPayload {
  sub: string;
  negocio_id?: string | null;
}

@WebSocketGateway({
  namespace: '/ws',
  cors: {
    origin: (process.env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    credentials: true,
  },
})
export class NotificacionesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
  private readonly logger = new Logger(NotificacionesGateway.name);
  private subscriber: Redis | null = null;

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) { }

  async afterInit(): Promise<void> {
    this.subscriber = this.redis.createSubscriber();

    this.subscriber.on('pmessage', (_pattern, canal, message) => {
      this.reenviarEvento(canal, message);
    });

    await this.subscriber.psubscribe(
      'cola:establecimiento:*',
      'citas:establecimiento:*',
      'eventos:*',
    );

    this.logger.log('NotificacionesGateway iniciado — suscrito a canales Redis');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.subscriber) {
      await this.subscriber.quit();
    }
  }

  async handleConnection(socket: Socket): Promise<void> {
    try {
      const payload = await this.autenticar(socket);
      const establecimientoId = socket.handshake.query['establecimiento_id'];
      if (typeof establecimientoId === 'string' && establecimientoId) {
        void socket.join(`est:${establecimientoId}`);
      }
      void socket.join(`usr:${payload.sub}`);
      this.logger.log(`WS conectado: uid=${payload.sub}`);
    } catch {
      socket.disconnect(true);
    }
  }

  handleDisconnect(socket: Socket): void {
    this.logger.log(`WS desconectado: id=${socket.id}`);
  }

  private async autenticar(socket: Socket): Promise<JwtWsPayload> {
    const authObj = (socket.handshake.auth ?? {}) as Record<string, unknown>;
    const wsTicket = authObj['ticket'];
    if (typeof wsTicket === 'string' && wsTicket) {
      const uid = await this.redis.get(`ws_ticket:${wsTicket}`);
      if (uid) {
        await this.redis.del(`ws_ticket:${wsTicket}`);
        return { sub: uid };
      }
    }

    const token =
      authObj['token'] ??
      socket.handshake.headers['authorization']?.toString().replace('Bearer ', '');

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Token requerido');
    }

    try {
      return this.jwtService.verify<JwtWsPayload>(token, {
        secret: this.config.get<string>('jwt.accessSecret'),
      });
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
  }

  private reenviarEvento(canal: string, message: string): void {
    try {
      const datos = JSON.parse(message) as Record<string, unknown>;
      const partes = canal.split(':');
      const establecimientoId = partes[partes.length - 1];

      if (establecimientoId && canal.includes('establecimiento:')) {
        this.server
          .to(`est:${establecimientoId}`)
          .emit('evento', { canal, ...datos });
      } else {
        this.server.emit('evento', { canal, ...datos });
      }
    } catch (err: unknown) {
      this.logger.error(`Error reenviando WS: ${String(err)}`);
    }
  }
}
