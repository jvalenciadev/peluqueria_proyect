import { Global, Module, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { App, initializeApp, getApps, cert } from 'firebase-admin/app';

export const FIREBASE_ADMIN = 'FIREBASE_ADMIN';

@Global()
@Module({
  providers: [
    {
      provide: FIREBASE_ADMIN,
      inject: [ConfigService],
      useFactory: (config: ConfigService): App => {
        const projectId = config.get<string>('firebase.projectId') ?? '';
        const clientEmail = config.get<string>('firebase.clientEmail') ?? '';
        const privateKey = config.get<string>('firebase.privateKey') ?? '';

        // Si ya hay una app inicializada, reutilizarla (hot-reload safe)
        if (getApps().length > 0) return getApps()[0]!;

        if (!projectId || !clientEmail || !privateKey) {
          new Logger('FirebaseAdminModule').warn(
            'Firebase credentials incompletas — login-social deshabilitado',
          );
          return initializeApp({ projectId: 'disabled' });
        }

        return initializeApp({
          credential: cert({ projectId, clientEmail, privateKey }),
        });
      },
    },
  ],
  exports: [FIREBASE_ADMIN],
})
export class FirebaseAdminModule implements OnApplicationBootstrap {
  private readonly logger = new Logger(FirebaseAdminModule.name);

  onApplicationBootstrap() {
    const apps = getApps();
    if (apps.length > 0) {
      this.logger.log(`Firebase Admin inicializado: ${apps[0]?.name ?? '-'}`);
    }
  }
}
