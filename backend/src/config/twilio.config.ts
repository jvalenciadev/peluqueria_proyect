import { registerAs } from '@nestjs/config';

export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string;
  whatsappNumber: string;
  whatsappTemplateSid: string;
}

export default registerAs(
  'twilio',
  (): TwilioConfig => ({
    accountSid:          process.env.TWILIO_ACCOUNT_SID           ?? '',
    authToken:           process.env.TWILIO_AUTH_TOKEN            ?? '',
    fromNumber:          process.env.TWILIO_FROM_NUMBER           ?? '',
    whatsappNumber:      process.env.TWILIO_WHATSAPP_NUMBER       ?? '',
    whatsappTemplateSid: process.env.TWILIO_WHATSAPP_TEMPLATE_SID ?? '',
  }),
);
