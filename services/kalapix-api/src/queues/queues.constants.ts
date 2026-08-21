export const KALAPIX_QUEUE_PREFIX = process.env['QUEUE_PREFIX'] ?? 'kalapix';

export const QUEUE_INGEST = 'ingest';
export const QUEUE_OPTIMIZE = 'optimize';
export const QUEUE_FETCH = 'fetch';
export const QUEUE_SNAPP = 'snapp';
export const QUEUE_SYNC = 'sync';

export const ALL_QUEUES = [
  QUEUE_INGEST,
  QUEUE_OPTIMIZE,
  QUEUE_FETCH,
  QUEUE_SNAPP,
  QUEUE_SYNC,
] as const;
