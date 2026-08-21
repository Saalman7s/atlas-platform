import { Module } from '@nestjs/common';
import { StructuredLoggerService } from '@atlas/nestjs';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { QueuesModule } from './queues/queues.module';

@Module({
  imports: [PrismaModule, HealthModule, QueuesModule],
  providers: [StructuredLoggerService],
})
export class AppModule {}
