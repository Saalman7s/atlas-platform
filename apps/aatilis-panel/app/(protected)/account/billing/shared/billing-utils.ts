import { toJalali } from '@atlas/persian-date';
import type { BadgeProps } from '@atlas/ui';

export const formatPriceToman = (value?: number | string | null) => {
  if (value === null || value === undefined) return '۰ تومان';
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '۰ تومان';
  return `${numeric.toLocaleString('fa-IR')} تومان`;
};

export const formatDateFa = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return toJalali(date);
};

export const toPaymentStatus = (
  status?: string | null,
): { label: string; variant: NonNullable<BadgeProps['variant']> } => {
  switch (status) {
    case 'COMPLETED':
      return { label: 'پرداخت شده', variant: 'success' };
    case 'FAILED':
      return { label: 'ناموفق', variant: 'destructive' };
    case 'REFUNDED':
      return { label: 'بازگشت وجه', variant: 'warning' };
    case 'PROCESSING':
      return { label: 'در حال پردازش', variant: 'secondary' };
    case 'PENDING':
      return { label: 'در انتظار پرداخت', variant: 'warning' };
    default:
      return { label: 'نامشخص', variant: 'secondary' };
  }
};

export const toItemTypeLabel = (type?: string | null) => {
  switch (type) {
    case 'plugin':
      return 'افزونه';
    case 'design':
      return 'سفارش طراحی';
    default:
      return 'نامشخص';
  }
};
