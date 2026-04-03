export const IMAGE_JOB_QUEUE_NAME = 'image-jobs';
export const PROCESS_JOB_NAME = 'process-job';
export const IMAGE_JOB_DEAD_LETTER_QUEUE_NAME = 'image-jobs-dead-letter';
export const IMAGE_JOB_QUEUE_PREFIX = process.env['QUEUE_PREFIX'] ?? 'aipp';
