import { Job, Queue } from 'bullmq';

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
