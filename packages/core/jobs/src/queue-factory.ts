import { Queue, QueueOptions } from 'bullmq';

export type RedisConnectionConfig = {
  host?: string;
  port?: number;
  password?: string;
};

export type QueueFactoryOptions = {
  name: string;
  prefix?: string;
  connection?: RedisConnectionConfig;
  attempts?: number;
  backoffMs?: number;
  removeOnComplete?: number;
  removeOnFail?: number;
};

/** Builds the Redis connection object from env vars with optional overrides. */
export function buildRedisConnection(override?: RedisConnectionConfig) {
  return {
    host: override?.host ?? process.env['REDIS_HOST'] ?? 'localhost',
    port: override?.port ?? Number(process.env['REDIS_PORT'] ?? 6379),
    password: (override?.password ?? process.env['REDIS_PASSWORD']) || undefined,
    maxRetriesPerRequest: null as null,
  };
}

/** Creates a BullMQ Queue with platform-standard defaults. */
export function createQueue(opts: QueueFactoryOptions): Queue {
  const connection = buildRedisConnection(opts.connection);
  const queueOptions: QueueOptions = {
    connection,
    ...(opts.prefix ? { prefix: opts.prefix } : {}),
    defaultJobOptions: {
      attempts: opts.attempts ?? Number(process.env['JOB_ATTEMPTS'] ?? 3),
      backoff: {
        type: 'exponential',
        delay: opts.backoffMs ?? Number(process.env['JOB_BACKOFF_MS'] ?? 2000),
      },
      removeOnComplete: opts.removeOnComplete ?? 100,
      removeOnFail: opts.removeOnFail ?? 500,
    },
  };

  return new Queue(opts.name, queueOptions);
}

/** Creates a dead-letter queue companion for the given queue name. */
export function createDeadLetterQueue(opts: {
  name: string;
  prefix?: string;
  connection?: RedisConnectionConfig;
}): Queue {
  const connection = buildRedisConnection(opts.connection);
  return new Queue(`${opts.name}-dead-letter`, {
    connection,
    ...(opts.prefix ? { prefix: opts.prefix } : {}),
    defaultJobOptions: {
      removeOnComplete: 1_000,
      removeOnFail: false,
    },
  });
}
