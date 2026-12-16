/** Application statuses that occupy a seat, including paid/review states. */
export const OCCUPYING_APPLICATION_STATUSES = ['PENDING', 'APPROVED', 'PAYMENT_REVIEW', 'COMPLETED'] as const
/** Accepted statuses counted against capacity after manager approval. */
export const ACCEPTED_APPLICATION_STATUSES = ['APPROVED', 'PAYMENT_REVIEW', 'COMPLETED'] as const

export const ITEKAF_APPLICATION_STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار بررسی',
  APPROVED: 'پذیرفته‌شده',
  WAITLISTED: 'فهرست انتظار',
  REJECTED: 'پذیرفته‌نشده',
  CANCELLED: 'لغوشده',
  PAYMENT_REVIEW: 'بررسی واریزی',
  COMPLETED: 'تکمیل‌شده',
}
