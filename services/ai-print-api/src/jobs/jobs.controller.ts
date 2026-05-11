import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Priority } from '@prisma/ai-print-client';
import { TenantAuthGuard } from '../auth/tenant-auth.guard';
import { JobsService } from './jobs.service';

type EnqueueJobBody = {
  orderId: string;
  provider?: string;
  priority?: Priority;
  prompt: string;
  inputFileId?: string;
};

@Controller('api/v1/jobs')
@UseGuards(TenantAuthGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  async enqueue(@Body() body: EnqueueJobBody) {
    return this.jobsService.enqueue(body);
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.jobsService.getById(id);
  }
}
