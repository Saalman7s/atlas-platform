export const creditStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار تأیید',
  APPROVED: 'تأیید شده',
  ACTIVE: 'فعال',
  COMPLETED: 'تکمیل شده',
  REJECTED: 'رد شده',
  CANCELLED: 'لغو شده',
  EXPIRED: 'منقضی',
}

export const creditStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  PENDING: 'warning',
  APPROVED: 'info',
  ACTIVE: 'success',
  COMPLETED: 'secondary',
  REJECTED: 'destructive',
  CANCELLED: 'outline',
  EXPIRED: 'secondary',
}

export const creditTypeLabels: Record<string, string> = {
  LOAN: 'وام',
  INSTALLMENT_PURCHASE: 'خرید اقساطی',
  DEPOSIT: 'ودیعه',
}

export const installmentStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  PAID: 'پرداخت شده',
  PARTIAL: 'ناقص',
  OVERDUE: 'معوق',
  CANCELLED: 'لغو',
}

export const installmentStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  PENDING: 'warning',
  PAID: 'success',
  PARTIAL: 'info',
  OVERDUE: 'destructive',
  CANCELLED: 'outline',
}

export const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 12, 18, 24, 36, 48, 60]

export const CREDIT_STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['COMPLETED', 'CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
  COMPLETED: [],
  EXPIRED: [],
}
