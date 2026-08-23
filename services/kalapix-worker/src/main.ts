import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Job, Queue, Worker } from 'bullmq';
import { buildRedisConnection, createQueue } from '@atlas/jobs';
import { fanOutSiteSync } from './sync/sync-site';
import { syncStoreProduct } from './sync/sync-product';
import { preCheckSite } from './sync/pre-check-site';
import { processExcel } from './ingest/process-excel';
import { runMatcher } from './ingest/matcher';
import { optimizeImageById } from './ingest/optimize';
import { detectDuplicates } from './ingest/deduplicate';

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

/**
 * صف kalapix:ingest — جایگزین scan/ingest/process/match پایتون. 'process-excel'
 * یک اکسل کاتالوگ را پردازش می‌کند (پورت excel_processor.py)؛ 'match' موتور
 * تطبیق را روی کل دیتابیس اجرا می‌کند (پورت matcher.py). اسکن دایرکتوری محلی
 * (scan/scan-folder) اینجا صف نمی‌شود چون به مسیر هاست نیاز دارد که این
 * کانتینر mount نمی‌کند — به‌جایش اسکریپت host-side در services/kalapix-api/scripts.
 */
async function processIngestJob(job: Job): Promise<unknown> {
  if (job.name === 'process-excel') {
    const { fileBase64, versionId, defaultCategory } = job.data as {
      fileBase64: string;
      versionId: string;
      defaultCategory: string;
    };
    return processExcel(Buffer.from(fileBase64, 'base64'), versionId, defaultCategory);
  }
  if (job.name === 'match') {
    return runMatcher();
  }
  throw new Error(`Unknown job name for ingest queue: ${job.name}`);
}

/**
 * صف kalapix:optimize — جایگزین optimize/deduplicate پایتون. 'optimize-image'
 * یک تصویر را از MinIO دانلود، ریسایز/WebP/thumbnail تولید و دوباره آپلود
 * می‌کند (پورت optimizer.py)؛ 'detect-duplicates' تصاویر/بارکدهای تکراری را
 * روی کل دیتابیس شناسایی می‌کند (پورت deduplicator.py).
 */
async function processOptimizeJob(job: Job): Promise<unknown> {
  if (job.name === 'optimize-image') {
    const { imageId } = job.data as { imageId: number };
    return optimizeImageById(imageId);
  }
  if (job.name === 'detect-duplicates') {
    return detectDuplicates();
  }
  throw new Error(`Unknown job name for optimize queue: ${job.name}`);
}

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

const JOB_PROCESSORS: Partial<Record<(typeof QUEUE_NAMES)[number], (job: Job) => Promise<unknown>>> = {
  sync: processSyncJob,
  ingest: processIngestJob,
  optimize: processOptimizeJob,
};

for (const name of QUEUE_NAMES) {
  const worker = new Worker(
    name,
    JOB_PROCESSORS[name] ??
      (async (job) => {
        log(`Worker:${name}`, 'job received', { jobId: job.id, jobName: job.name });
      }),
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
