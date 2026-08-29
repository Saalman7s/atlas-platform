import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueuesService } from '../queues/queues.service';
import { ALL_QUEUES } from '../queues/queues.constants';

/**
 * Generic BullMQ job-status/cancel surface — port of `GET /api/job/{id}`
 * and `POST /api/job/{id}/cancel` (dashboard/api.py, backed by Python's
 * in-process `job_manager.py`). Every enqueue endpoint in this API
 * (`sites.service.ts`'s `enqueueSiteSync`/`enqueuePreCheck`/etc.) already
 * returns a `jobId`; this is what the UI polls with it. Unlike Python's
 * cooperative in-process jobs, BullMQ jobs run in a separate worker
 * process — cancellation here is best-effort: a job that hasn't started
 * yet is removed outright, but one already `active` in the worker cannot
 * be preempted mid-flight (same limitation Python's job_manager had for
 * jobs past their next cooperative-cancel checkpoint).
 */
@Injectable()
export class JobsService {
  constructor(private readonly queues: QueuesService) {}

  private assertKnownQueue(queueName: string): void {
    if (!(ALL_QUEUES as readonly string[]).includes(queueName)) {
      throw new BadRequestException(`Unknown queue "${queueName}" — expected one of: ${ALL_QUEUES.join(', ')}`);
    }
  }

  async getStatus(queueName: string, jobId: string) {
    this.assertKnownQueue(queueName);
    const queue = this.queues.getQueue(queueName);
    const job = await Job.fromId(queue, jobId);
    if (!job) throw new NotFoundException(`Job ${jobId} not found in queue ${queueName}`);

    const state = await job.getState();
    return {
      id: job.id,
      queue: queueName,
      name: job.name,
      state,
      progress: job.progress ?? null,
      data: job.data,
      returnvalue: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null,
      attemptsMade: job.attemptsMade,
      timestamp: job.timestamp,
      processedOn: job.processedOn ?? null,
      finishedOn: job.finishedOn ?? null,
    };
  }

  async cancel(queueName: string, jobId: string) {
    this.assertKnownQueue(queueName);
    const queue = this.queues.getQueue(queueName);
    const job = await Job.fromId(queue, jobId);
    if (!job) throw new NotFoundException(`Job ${jobId} not found in queue ${queueName}`);

    const state = await job.getState();
    if (state === 'active') {
      return { ok: false, state, message: 'Job is already running and cannot be preempted mid-flight' };
    }

    await job.remove();
    return { ok: true, state: 'removed' };
  }
}
