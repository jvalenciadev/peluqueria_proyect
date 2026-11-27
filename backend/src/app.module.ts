import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

// Configs
import { configValidationSchema } from './config/config.validation';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import redisConfig from './config/redis.config';
import mailgunConfig from './config/mailgun.config';
import twilioConfig from './config/twilio.config';
import firebaseConfig from './config/firebase.config';
import resendConfig from './config/resend.config';
import sentryConfig from './config/sentry.config';

// Infraestructura global
import { PrismaModule } from './common/prisma/prisma.module';
import { RedisModule } from './common/redis/redis.module';

// Negocio
import { MailModule } from './mail/mail.module';
import { AuthModule } from './auth/auth.module';

// Guards globales
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { PermisosGuard } from './common/guards/permisos.guard';

// Interceptors globales
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { RlsInterceptor } from './common/interceptors/rls.interceptor';
import { TenantInterceptor } from './common/interceptors/tenant.interceptor';

// Filters globales
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';

// Middleware
import { IdempotencyMiddleware } from './common/middleware/idempotency.middleware';

// App raíz
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    // ── Configuración ────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [
        appConfig,
        databaseConfig,
        jwtConfig,
        redisConfig,
        mailgunConfig,
        twilioConfig,
        firebaseConfig,
        resendConfig,
        sentryConfig,
      ],
      validationSchema: configValidationSchema,
    }),

    // ── Infraestructura ─────────────────────────────────────────────────────
    PrismaModule,
    RedisModule,

    // ── Dominio ─────────────────────────────────────────────────────────────
    MailModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,

    // ── Guards globales (orden importa: JWT → Roles → Permisos) ─────────────
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermisosGuard },

    // ── Interceptors globales (orden: Logging → Transform → RLS → Tenant) ──
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: RlsInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TenantInterceptor },

    // ── Filters globales (orden: Prisma → Http, el último declarado tiene prioridad) ─
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Idempotency solo en rutas POST críticas
    consumer
      .apply(IdempotencyMiddleware)
      .forRoutes(
        { path: 'colas/tickets', method: RequestMethod.POST },
        { path: 'ventas/ordenes', method: RequestMethod.POST },
        { path: 'caja/apertura', method: RequestMethod.POST },
      );
  }
}
