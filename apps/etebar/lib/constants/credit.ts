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

// ── PurchaseRequest ──────────────────────────────────────────────

export const purchaseRequestStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار بررسی فروشگاه',
  TERMS_SET: 'شرایط تعیین شد',
  PERSONNEL_CONFIRMED: 'تأیید پرسنل',
  DELIVERED: 'تحویل ثبت شد',
  DELIVERY_CONFIRMED: 'تحویل تأیید شد',
  COMPLETED: 'تکمیل شد',
  REJECTED: 'رد شده',
  CANCELLED: 'لغو شده',
}

export const purchaseRequestStatusVariants: Record<string, 'warning' | 'success' | 'destructive' | 'outline' | 'primary' | 'info'> = {
  PENDING: 'warning',
  TERMS_SET: 'info',
  PERSONNEL_CONFIRMED: 'primary',
  DELIVERED: 'primary',
  DELIVERY_CONFIRMED: 'success',
  COMPLETED: 'success',
  REJECTED: 'destructive',
  CANCELLED: 'outline',
}

// اقدام بعدی برای هر وضعیت (برای نمایش دکمه‌های workflow)
export const PURCHASE_REQUEST_NEXT_ACTION: Record<string, { label: string; action: string; role: 'supplier' | 'personnel' | 'admin' } | null> = {
  PENDING: { label: 'تعیین مبلغ و اقساط', action: 'set-terms', role: 'supplier' },
  TERMS_SET: { label: 'تأیید خرید توسط پرسنل', action: 'personnel-confirm', role: 'personnel' },
  PERSONNEL_CONFIRMED: { label: 'ثبت تحویل کالا', action: 'delivery', role: 'supplier' },
  DELIVERED: { label: 'تأیید تحویل توسط پرسنل', action: 'delivery-confirm', role: 'personnel' },
  DELIVERY_CONFIRMED: null,
  COMPLETED: null,
  REJECTED: null,
  CANCELLED: null,
}
