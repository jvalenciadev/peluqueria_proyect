import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { App } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { FIREBASE_ADMIN } from '../common/firebase/firebase-admin.module';
import { PrismaService } from '../common/prisma/prisma.service';
import { MailgunService } from '../mail/mailgun.service';
import { TwilioService } from '../sms/twilio.service';

const INTERVALO_MS = 10_000;

@Injectable()
export class NotificacionWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificacionWorker.name);
  private intervalo: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailgun: MailgunService,
    private readonly twilio: TwilioService,
    @Inject(FIREBASE_ADMIN) private readonly firebaseApp: App,
  ) {}

  onModuleInit(): void {
    this.intervalo = setInterval(() => void this.procesarPendientes(), INTERVALO_MS);
    this.logger.log('NotificacionWorker iniciado — polling cada 10s');
  }

  onModuleDestroy(): void {
    if (this.intervalo) clearInterval(this.intervalo);
  }

  private async procesarPendientes(): Promise<void> {
    try {
      const pendientes = await this.prisma.notificaciones.findMany({
        where: { estado: 'PENDIENTE' },
        take: 10,
        orderBy: { creado_en: 'asc' },
      });
      if (pendientes.length === 0) return;

      for (const notif of pendientes) {
        let estadoFinal: 'ENVIADO' | 'FALLIDO' = 'ENVIADO';
        let errorDetalle: string | null = null;

        try {
          if (notif.canal === 'PUSH' && notif.usuario_id) {
            const dispositivos = await this.prisma.dispositivos_usuario.findMany({
              where: { usuario_id: notif.usuario_id, esta_activo: true },
              select: { id: true, token_push: true },
            });
            const tokens = dispositivos.map((d) => d.token_push).filter(Boolean);
            if (tokens.length > 0 && this.firebaseApp.options.projectId !== 'disabled') {
              const res = await getMessaging(this.firebaseApp).sendEachForMulticast({
                tokens,
                notification: {
                  title: notif.titulo,
                  body: notif.cuerpo,
                },
                data: {
                  tipo_evento: String(notif.tipo_evento),
                  notificacion_id: notif.id,
                },
              });
              // Desactivar tokens inválidos reportados por FCM
              res.responses.forEach((resp, idx) => {
                if (!resp.success && dispositivos[idx]) {
                  void this.prisma.dispositivos_usuario.update({
                    where: { id: dispositivos[idx]!.id },
                    data: { esta_activo: false },
                  });
                }
              });
            }
          } else if (notif.canal === 'CORREO' && notif.destinatario) {
            await this.mailgun.sendEmail({
              to: notif.destinatario,
              subject: notif.titulo,
              text: notif.cuerpo,
            });
          } else if (notif.canal === 'SMS' && notif.destinatario) {
            const extra = notif.datos_extra as Record<string, unknown> | null;
            if (extra?.['whatsapp'] === true) {
              await this.twilio.enviarWhatsApp(notif.destinatario, notif.cuerpo);
            } else {
              await this.twilio.enviarSms(notif.destinatario, notif.cuerpo);
            }
          }
        } catch (err: unknown) {
          estadoFinal = 'FALLIDO';
          errorDetalle = err instanceof Error ? err.message : String(err);
          this.logger.warn(
            `Fallo enviando notificación ${notif.id} [${notif.canal}]: ${errorDetalle}`,
          );
        }

        await this.prisma.notificaciones.update({
          where: { id: notif.id },
          data: {
            estado: estadoFinal,
            enviado_en: estadoFinal === 'ENVIADO' ? new Date() : null,
            ...(errorDetalle
              ? { datos_extra: { error: errorDetalle } }
              : {}),
          },
        });
      }
    } catch (err: unknown) {
      this.logger.error(`NotificacionWorker error: ${String(err)}`);
    }
  }
}
