import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Worker } from 'bullmq';
import { buildRedisConnection } from '@atlas/jobs';

const envCandidates = [
  resolve(process.cwd(), '.env'),
  resolve(__dirname, '..', '.env'),
  resolve(__dirname, '..', '..', '.env'),
  resolve(__dirname, '..', '..', '..', '.env'),
];

for (const p of envCandidates) {
  if (existsSync(p)) config({ path: p, override: false });
}

const QUEUE_PREFIX = process.env['QUEUE_PREFIX'] ?? 'kalapix';
const QUEUE_NAMES = ['ingest', 'optimize', 'fetch', 'snapp', 'sync'] as const;

const connection = buildRedisConnection();
const workers: Worker[] = [];

for (const name of QUEUE_NAMES) {
  const worker = new Worker(
    name,
    async (job) => {
      process.stdout.write(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'log',
          context: `Worker:${name}`,
          message: `job received`,
          jobId: job.id,
          jobName: job.name,
        }) + '\n',
      );
    },
    { connection, prefix: QUEUE_PREFIX, concurrency: 1 },
  );

  worker.on('failed', (job, err) => {
    process.stderr.write(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        context: `Worker:${name}`,
        message: err.message,
        jobId: job?.id,
      }) + '\n',
    );
  });

  workers.push(worker);
  process.stdout.write(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'log',
      context: 'KalaPix Worker',
      message: `Worker listening on ${QUEUE_PREFIX}:${name}`,
    }) + '\n',
  );
}

async function shutdown() {
  for (const w of workers) await w.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
