import { registerAs } from '@nestjs/config';

export interface MailgunConfig {
  apiKey: string;
  domain: string;
  from: string;
  url: string;
}

export default registerAs(
  'mailgun',
  (): MailgunConfig => ({
    apiKey: process.env.MAILGUN_API_KEY ?? '',
    domain: process.env.MAILGUN_DOMAIN ?? '',
    from: process.env.MAILGUN_FROM ?? '',
    url: process.env.MAILGUN_URL ?? 'https://api.mailgun.net',
  }),
);
