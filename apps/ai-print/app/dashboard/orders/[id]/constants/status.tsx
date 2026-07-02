// Source: apps/etebar/app/dashboard/*/constants/status.tsx (pattern)
import type { BadgeProps } from '@/components/ui/badge';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار',
  PROCESSING: 'در حال پردازش',
  PREVIEW_READY: 'پیش‌نمایش آماده',
  PAID: 'پرداخت شده',
  PRINT_READY: 'آماده چاپ',
  COMPLETED: 'تکمیل شده',
  FAILED: 'ناموفق',
  CANCELLED: 'لغو شده',
};

export const ORDER_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  PENDING: 'warning',
  PROCESSING: 'info',
  PREVIEW_READY: 'info',
  PAID: 'success',
  PRINT_READY: 'success',
  COMPLETED: 'success',
  FAILED: 'destructive',
  CANCELLED: 'secondary',
};

export const JOB_STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار',
  RUNNING: 'در حال اجرا',
  COMPLETED: 'تکمیل شده',
  FAILED: 'ناموفق',
};

export const JOB_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  PENDING: 'warning',
  RUNNING: 'info',
  COMPLETED: 'success',
  FAILED: 'destructive',
};

export const FILE_TYPE_LABELS: Record<string, string> = {
  ORIGINAL: 'فایل اصلی',
  PREVIEW: 'پیش‌نمایش (واترمارک)',
  HQ: 'کیفیت بالا',
  PRINT_READY: 'آماده چاپ (TIFF)',
};

export function getOrderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

export function getOrderStatusVariant(status: string): BadgeVariant {
  return ORDER_STATUS_VARIANTS[status] ?? 'secondary';
}

export function getJobStatusLabel(status: string): string {
  return JOB_STATUS_LABELS[status] ?? status;
}

export function getJobStatusVariant(status: string): BadgeVariant {
  return JOB_STATUS_VARIANTS[status] ?? 'secondary';
}

export function getFileTypeLabel(type: string): string {
  return FILE_TYPE_LABELS[type] ?? type;
}
