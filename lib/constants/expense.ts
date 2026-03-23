export const expenseCategoryLabels: Record<string, string> = {
  ADVERTISING: 'تبلیغات',
  OFFICE: 'اداری',
  SALARY: 'حقوق',
  RENT: 'اجاره',
  UTILITIES: 'قبوض',
  TRANSPORTATION: 'حمل‌ونقل',
  SUPPLIES: 'ملزومات',
  MAINTENANCE: 'تعمیرات',
  INSURANCE: 'بیمه',
  TAX: 'مالیات',
  OTHER: 'سایر',
}

export const expenseStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار تأیید',
  APPROVED: 'تأیید‌شده',
  REJECTED: 'رد‌شده',
  PAID: 'پرداخت‌شده',
}

export const expenseStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  PENDING: 'warning',
  APPROVED: 'info',
  REJECTED: 'destructive',
  PAID: 'success',
}

export const expenseCategoryVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  ADVERTISING: 'primary',
  OFFICE: 'secondary',
  SALARY: 'success',
  RENT: 'info',
  UTILITIES: 'warning',
  TRANSPORTATION: 'outline',
  SUPPLIES: 'secondary',
  MAINTENANCE: 'warning',
  INSURANCE: 'info',
  TAX: 'destructive',
  OTHER: 'secondary',
}

export const EXPENSE_STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['PAID'],
  REJECTED: ['PENDING'],
  PAID: [],
}

export const EXPENSE_CATEGORIES = ['ADVERTISING', 'OFFICE', 'SALARY', 'RENT', 'UTILITIES', 'TRANSPORTATION', 'SUPPLIES', 'MAINTENANCE', 'INSURANCE', 'TAX', 'OTHER'] as const
export const EXPENSE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'PAID'] as const
