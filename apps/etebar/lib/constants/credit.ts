export const creditStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  FINANCIAL_REVIEW: 'در بررسی مالی',
  APPROVED: 'تأیید شده',
  REJECTED: 'رد شده',
  CANCELLED: 'لغو شده',
}

export const creditStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  PENDING: 'warning',
  FINANCIAL_REVIEW: 'info',
  APPROVED: 'success',
  REJECTED: 'destructive',
  CANCELLED: 'outline',
}

export const creditTypeLabels: Record<string, string> = {
  REQUEST: 'درخواست اعتبار',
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
  PENDING: ['FINANCIAL_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED'],
  FINANCIAL_REVIEW: ['APPROVED', 'REJECTED', 'CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
  APPROVED: [],
}

// ── IntroductionRequest ──────────────────────────────────────────

export const introductionRequestStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  APPROVED: 'تأیید شده',
  REJECTED: 'رد شده',
  CANCELLED: 'لغو شده',
}

export const introductionRequestStatusVariants: Record<string, 'warning' | 'success' | 'destructive' | 'outline'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  CANCELLED: 'outline',
}

export const INTRODUCTION_REQUEST_STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: [],
  REJECTED: [],
  CANCELLED: [],
}
