import { registerAs } from '@nestjs/config';

export interface FirebaseConfig {
  projectId: string;
  privateKey: string;
  clientEmail: string;
}

export default registerAs(
  'firebase',
  (): FirebaseConfig => ({
    projectId: process.env.FIREBASE_PROJECT_ID ?? '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n'),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? '',
  }),
);
