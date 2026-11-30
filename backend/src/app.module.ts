import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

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
import { FirebaseAdminModule } from './common/firebase/firebase-admin.module';

// Negocio
import { MailModule } from './mail/mail.module';
import { AuthModule } from './auth/auth.module';
import { GeoModule } from './geo/geo.module';
import { NegociosModule } from './negocios/negocios.module';
import { ServiciosModule } from './servicios/servicios.module';
import { EmpleadosModule } from './empleados/empleados.module';
import { ColasModule } from './colas/colas.module';
import { CitasModule } from './citas/citas.module';
import { WorkersModule } from './workers/workers.module';
import { NotificacionesModule } from './notificaciones/notificaciones.module';
import { VentasModule } from './ventas/ventas.module';
import { InventarioModule } from './inventario/inventario.module';
import { RbacModule } from './rbac/rbac.module';
import { ClientesModule } from './clientes/clientes.module';
import { ComisionesModule } from './comisiones/comisiones.module';
import { FidelidadModule } from './fidelidad/fidelidad.module';
import { SocialModule } from './social/social.module';
import { SmsModule } from './sms/sms.module';
import { ReportesModule } from './reportes/reportes.module';
import { SuscripcionesModule } from './suscripciones/suscripciones.module';
import { SuperadminModule } from './superadmin/superadmin.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { UsuariosModule } from './usuarios/usuarios.module';

// Guards globales
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { TenantGuard } from './common/guards/tenant.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { PermisosGuard } from './common/guards/permisos.guard';

// Interceptors globales
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { RlsInterceptor } from './common/interceptors/rls.interceptor';

// Filters globales
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';

// Middleware
import { IdempotencyMiddleware } from './common/middleware/idempotency.middleware';

// App raíz
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { InfraController } from './infra/infra.controller';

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

    // ── Rate Limiting global (100 req/min por IP) ────────────────────────────
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    // ── Infraestructura ─────────────────────────────────────────────────────
    PrismaModule,
    RedisModule,
    FirebaseAdminModule,

    // ── Dominio ─────────────────────────────────────────────────────────────
    MailModule,
    AuthModule,
    GeoModule,
    NegociosModule,
    ServiciosModule,
    EmpleadosModule,
    ColasModule,
    CitasModule,
    WorkersModule,
    NotificacionesModule,
    VentasModule,
    InventarioModule,
    RbacModule,
    ClientesModule,
    ComisionesModule,
    FidelidadModule,
    SocialModule,
    ReportesModule,
    SuscripcionesModule,
    SuperadminModule,
    AuditoriaModule,
    UsuariosModule,
    SmsModule,
  ],
  controllers: [AppController, InfraController],
  providers: [
    AppService,

    // ── Guards globales (orden estricto: Throttler → JWT → Tenant → Roles → Permisos) ───
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermisosGuard },

    // ── Interceptors globales (orden: Logging → Transform → RLS) ──────────
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: RlsInterceptor },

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
