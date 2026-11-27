import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma/prisma.module';
import { RedisModule } from '../common/redis/redis.module';
import { OutboxWorker } from './outbox.worker';

@Module({
  imports: [PrismaModule, RedisModule],
  providers: [OutboxWorker],
})
export class WorkersModule {}
