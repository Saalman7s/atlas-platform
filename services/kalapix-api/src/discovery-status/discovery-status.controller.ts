import { Controller, Get, Post } from '@nestjs/common';
import { DiscoveryStatusService } from './discovery-status.service';

@Controller('api/v1/discovery-status')
export class DiscoveryStatusController {
  constructor(private readonly service: DiscoveryStatusService) {}

  @Get()
  async getStatus() {
    return this.service.getStatus();
  }

  @Post('resume')
  async resume() {
    return this.service.resume();
  }
}
