import { Job, Queue } from 'bullmq';

export type RepeatableJobOptions = {
  /** Stable id for the scheduler — reusing it updates the existing schedule instead of duplicating it. */
  schedulerId: string;
  /** BullMQ job name the worker's processor switches on (job.name). */
  jobName: string;
  /** Repeat interval in milliseconds (BullMQ's `every`). Use a cron string via `pattern` instead if needed. */
  everyMs?: number;
  pattern?: string;
  data?: Record<string, unknown>;
};

/**
 * Registers (or updates) a BullMQ repeatable job via `upsertJobScheduler`.
 * Replaces a systemd/cron watcher: call this once at worker startup — BullMQ
 * persists the schedule in Redis, so re-calling with the same `schedulerId`
 * on every restart is idempotent (it just reconciles the existing schedule).
 */
export async function registerRepeatable(queue: Queue, opts: RepeatableJobOptions): Promise<void> {
  await queue.upsertJobScheduler(
    opts.schedulerId,
    opts.pattern ? { pattern: opts.pattern } : { every: opts.everyMs ?? 60_000 },
    { name: opts.jobName, data: opts.data ?? {} },
  );
}

/** Reports progress (0–100) on a BullMQ job. */
export async function reportProgress(job: Job, percent: number): Promise<void> {
  await job.updateProgress(Math.min(100, Math.max(0, percent)));
}

/** Sends a job to a dead-letter queue. Does not throw — errors are logged to stderr. */
export async function sendToDeadLetterQueue(
  dlq: Queue,
  payload: Record<string, unknown>,
  jobId: string,
): Promise<void> {
  try {
    await dlq.add('dead-letter', payload, { jobId: `${jobId}-dlq` });
  } catch (err) {
    process.stderr.write(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        context: 'sendToDeadLetterQueue',
        message: err instanceof Error ? err.message : String(err),
      }) + '\n',
    );
  }
}
