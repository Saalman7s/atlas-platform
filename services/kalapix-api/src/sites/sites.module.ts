import { Module } from '@nestjs/common';
import { QueuesModule } from '../queues/queues.module';
import { SitesController } from './sites.controller';
import { SitesService } from './sites.service';

@Module({
  imports: [QueuesModule],
  controllers: [SitesController],
  providers: [SitesService],
})
export class SitesModule {}
