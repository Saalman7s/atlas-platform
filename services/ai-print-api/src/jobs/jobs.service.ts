import { Injectable, NotFoundException } from '@nestjs/common';
import { JobStatus, Priority } from '@prisma/ai-print-client';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import {
  IMAGE_JOB_DEAD_LETTER_QUEUE_NAME,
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
    const connection = {
      host: process.env['REDIS_HOST'] ?? 'localhost',
      port: Number(process.env['REDIS_PORT'] ?? 6379),
      password: process.env['REDIS_PASSWORD'] || undefined,
      maxRetriesPerRequest: null,
    };

    this.queue = new Queue(IMAGE_JOB_QUEUE_NAME, {
      connection,
      prefix: IMAGE_JOB_QUEUE_PREFIX,
      defaultJobOptions: {
        attempts: Number(process.env['JOB_ATTEMPTS'] ?? 3),
        backoff: {
          type: 'exponential',
          delay: Number(process.env['JOB_BACKOFF_MS'] ?? 2000),
        },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    });

    this.deadLetterQueue = new Queue(IMAGE_JOB_DEAD_LETTER_QUEUE_NAME, {
      connection,
      prefix: IMAGE_JOB_QUEUE_PREFIX,
      defaultJobOptions: {
        removeOnComplete: 1_000,
        removeOnFail: false,
      },
    });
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
    await this.deadLetterQueue.add('dead-letter', payload, {
      jobId: `${opts.jobId}-dlq`,
    });
  }

  getDeadLetterQueue() {
    return this.deadLetterQueue;
  }
}
