import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { SocialService } from './social.service';
import { SocialController } from './social.controller';
import { StorageService } from './storage.service';

@Module({
  imports: [PrismaModule],
  providers: [SocialService, StorageService],
  controllers: [SocialController],
  exports: [SocialService],
})
export class SocialModule {}
