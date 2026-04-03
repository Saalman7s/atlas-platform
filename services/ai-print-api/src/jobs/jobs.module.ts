import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { StorageModule } from '../storage/storage.module';
import { JobsController } from './jobs.controller';
import { JobWorkerService } from './job-worker.service';
import { JobsService } from './jobs.service';

@Module({
  imports: [AiModule, StorageModule],
  controllers: [JobsController],
  providers: [JobsService, JobWorkerService],
  exports: [JobsService],
})
export class JobsModule {}
