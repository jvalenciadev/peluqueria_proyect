import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from '../../common/types/jwt-payload.interface';
import { RedisService } from '../../common/redis/redis.service';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    config: ConfigService,
    private readonly redis: RedisService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('token_refresco'),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.refreshSecret') ?? 'fallback_refresh_secret',
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload): Promise<JwtPayload> {
    // Verificar en Redis que el refresh token esté activo
    const key = `refresh:${payload.sub}:${payload.jti}`;
    const existe = await this.redis.exists(key);
    if (!existe) {
      throw new UnauthorizedException('Token de refresco inválido o expirado');
    }
    return payload;
  }
}
