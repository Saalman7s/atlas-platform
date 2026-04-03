export enum ServiceType {
  PORTRAIT_RETOUCH = 'portrait_retouch',
  BACKGROUND_REMOVE = 'background_remove',
  ARTISTIC_STYLE = 'artistic_style',
  PHOTO_RESTORE = 'photo_restore',
  CLOTHING_CHANGE = 'clothing_change',
  POSTER_CREATE = 'poster_create',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PREVIEW_READY = 'PREVIEW_READY',
  PAID = 'PAID',
  PRINT_READY = 'PRINT_READY',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum JobStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum Priority {
  NORMAL = 'NORMAL',
  URGENT = 'URGENT',
}

export enum FileType {
  ORIGINAL = 'ORIGINAL',
  PREVIEW = 'PREVIEW',
  HQ = 'HQ',
  PRINT_READY = 'PRINT_READY',
}

export enum AiProvider {
  OPENAI = 'openai',
  GEMINI = 'gemini',
  GAPGPT = 'gapgpt',
}
