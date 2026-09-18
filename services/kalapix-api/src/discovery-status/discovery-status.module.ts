import { Module } from '@nestjs/common';
import { DiscoveryStatusController } from './discovery-status.controller';
import { DiscoveryStatusService } from './discovery-status.service';

@Module({
  controllers: [DiscoveryStatusController],
  providers: [DiscoveryStatusService],
})
export class DiscoveryStatusModule {}
