import { Global, Module } from '@nestjs/common';
import { MailgunService } from './mailgun.service';
import { MailController } from './mail.controller';

@Global()
@Module({
  controllers: [MailController],
  providers: [MailgunService],
  exports: [MailgunService],
})
export class MailModule {}
