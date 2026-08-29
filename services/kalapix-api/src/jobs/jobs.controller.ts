import { Controller, Get, Param, Post } from '@nestjs/common';
import { JobsService } from './jobs.service';

@Controller('api/v1/jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get(':queue/:id')
  async status(@Param('queue') queue: string, @Param('id') id: string) {
    return this.jobsService.getStatus(queue, id);
  }

  @Post(':queue/:id/cancel')
  async cancel(@Param('queue') queue: string, @Param('id') id: string) {
    return this.jobsService.cancel(queue, id);
  }
}
