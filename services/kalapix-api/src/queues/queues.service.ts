import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { createQueue } from '@atlas/jobs';
import {
  ALL_QUEUES,
  KALAPIX_QUEUE_PREFIX,
} from './queues.constants';

@Injectable()
export class QueuesService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(QueuesService.name);
  private readonly queues = new Map<string, Queue>();

  async onModuleInit(): Promise<void> {
    for (const name of ALL_QUEUES) {
      const queue = createQueue({ name, prefix: KALAPIX_QUEUE_PREFIX });
      this.queues.set(name, queue);
      await queue.waitUntilReady();
      this.logger.log(`Queue ready: ${KALAPIX_QUEUE_PREFIX}:${name}`);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    for (const [name, queue] of this.queues) {
      await queue.close();
      this.logger.log(`Queue closed: ${name}`);
    }
  }

  getQueue(name: string): Queue {
    const queue = this.queues.get(name);
    if (!queue) {
      throw new Error(`Queue "${name}" is not registered`);
    }
    return queue;
  }
}
