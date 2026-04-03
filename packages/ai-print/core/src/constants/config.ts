export const PORTS = {
  API: 4010,
  DASHBOARD: 4020,
  POSTGRES: 5544,
  REDIS: 6388,
  MINIO_API: 9010,
  MINIO_CONSOLE: 9011,
} as const;

export const QUEUES = {
  IMAGE_JOBS: 'image-jobs',
  PROCESS_JOB: 'process-job',
} as const;

export const STORAGE = {
  DEFAULT_BUCKET: 'aip-assets',
  PREVIEW_EXPIRY_SECONDS: 60 * 60,
  HQ_EXPIRY_SECONDS: 15 * 60,
} as const;

export const LIMITS = {
  MAX_UPLOAD_BYTES: 25 * 1024 * 1024,
  PREVIEW_MAX_WIDTH: 800,
  WORKER_CONCURRENCY: 3,
} as const;
