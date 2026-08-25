import { Injectable, NotFoundException } from '@nestjs/common';
import { JobStatus, Priority } from '@prisma/ai-print-client';
import { Queue } from 'bullmq';
import { createDeadLetterQueue, createQueue, sendToDeadLetterQueue } from '@atlas/jobs';
import { PrismaService } from '../prisma/prisma.service';
import {
  IMAGE_JOB_QUEUE_PREFIX,
  IMAGE_JOB_QUEUE_NAME,
  PROCESS_JOB_NAME,
} from './jobs.constants';

type EnqueueJobInput = {
  orderId: string;
  provider?: string;
  priority?: Priority;
  prompt: string;
  inputFileId?: string;
};

@Injectable()
export class JobsService {
  private readonly queue: Queue;
  private readonly deadLetterQueue: Queue;

  constructor(private readonly prisma: PrismaService) {
    this.queue = createQueue({ name: IMAGE_JOB_QUEUE_NAME, prefix: IMAGE_JOB_QUEUE_PREFIX });
    this.deadLetterQueue = createDeadLetterQueue({ name: IMAGE_JOB_QUEUE_NAME, prefix: IMAGE_JOB_QUEUE_PREFIX });
  }

  async enqueue(input: EnqueueJobInput) {
    const order = await this.prisma.order.findUnique({
      where: { id: input.orderId },
      select: { id: true },
    });

    if (!order) {
      throw new NotFoundException(
        `Order with id ${input.orderId} was not found`,
      );
    }

    const job = await this.prisma.job.create({
      data: {
        orderId: input.orderId,
        provider: input.provider,
        status: JobStatus.PENDING,
        prompt: input.prompt,
        inputFileId: input.inputFileId,
        maxAttempts: Number(process.env['JOB_ATTEMPTS'] ?? 3),
      },
    });

    await this.queue.add(
      PROCESS_JOB_NAME,
      {
        dbJobId: job.id,
        orderId: input.orderId,
        provider: input.provider ?? 'openai',
        prompt: input.prompt,
        inputFileId: input.inputFileId,
      },
      {
        jobId: job.id,
        priority: input.priority === Priority.URGENT ? 1 : 10,
      },
    );

    return job;
  }

  async getById(jobId: string) {
    return this.prisma.job.findUnique({ where: { id: jobId } });
  }

  getQueue() {
    return this.queue;
  }

  async addToDeadLetterQueue(
    payload: Record<string, unknown>,
    opts: { jobId: string },
  ): Promise<void> {
    await sendToDeadLetterQueue(this.deadLetterQueue, payload, opts.jobId);
  }

  getDeadLetterQueue() {
    return this.deadLetterQueue;
  }
}
