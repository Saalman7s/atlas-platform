import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Job, Queue, Worker } from 'bullmq';
import { buildRedisConnection, createQueue } from '@atlas/jobs';
import { fanOutSiteSync } from './sync/sync-site';
import { syncStoreProduct } from './sync/sync-product';
import { preCheckSite } from './sync/pre-check-site';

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
const SYNC_CONCURRENCY = Number(process.env['SYNC_QUEUE_CONCURRENCY'] ?? 2);

function log(context: string, message: string, extra: Record<string, unknown> = {}) {
  process.stdout.write(
    JSON.stringify({ timestamp: new Date().toISOString(), level: 'log', context, message, ...extra }) + '\n',
  );
}

function logError(context: string, message: string, extra: Record<string, unknown> = {}) {
  process.stderr.write(
    JSON.stringify({ timestamp: new Date().toISOString(), level: 'error', context, message, ...extra }) + '\n',
  );
}

const connection = buildRedisConnection();
const workers: Worker[] = [];
const queues: Queue[] = [];

// The sync queue's own Queue handle — the 'sync-site' job uses it to fan
// out one 'sync-product' job per store_product that needs syncing.
const syncQueue = createQueue({ name: 'sync', prefix: QUEUE_PREFIX });
queues.push(syncQueue);

async function processSyncJob(job: Job): Promise<unknown> {
  if (job.name === 'sync-site') {
    const { siteId, slot } = job.data as { siteId: number; slot?: number };
    const result = await fanOutSiteSync(syncQueue, siteId, slot ?? 1);
    log('Worker:sync', 'site sync fanned out', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'sync-product') {
    const { siteId, storeProductId, slot } = job.data as {
      siteId: number;
      storeProductId: number;
      slot?: number;
    };
    const ok = await syncStoreProduct(siteId, storeProductId, slot ?? 1);
    return { ok };
  }
  if (job.name === 'pre-check') {
    const { siteId } = job.data as { siteId: number };
    const result = await preCheckSite(siteId);
    log('Worker:sync', 'pre-check complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  throw new Error(`Unknown job name for sync queue: ${job.name}`);
}

for (const name of QUEUE_NAMES) {
  const worker = new Worker(
    name,
    name === 'sync'
      ? processSyncJob
      : async (job) => {
          log(`Worker:${name}`, 'job received', { jobId: job.id, jobName: job.name });
        },
    { connection, prefix: QUEUE_PREFIX, concurrency: name === 'sync' ? SYNC_CONCURRENCY : 1 },
  );

  worker.on('failed', (job, err) => {
    logError(`Worker:${name}`, err.message, { jobId: job?.id, jobName: job?.name });
  });

  workers.push(worker);
  log('KalaPix Worker', `Worker listening on ${QUEUE_PREFIX}:${name}`);
}

async function shutdown() {
  for (const w of workers) await w.close();
  for (const q of queues) await q.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
