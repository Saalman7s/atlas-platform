export const contractTypeLabels: Record<string, string> = {
  GOODS: 'کالایی',
  SERVICE: 'خدماتی',
  MIXED: 'ترکیبی',
}

export const contractStatusLabels: Record<string, string> = {
  DRAFT: 'پیش‌نویس',
  ACTIVE: 'فعال',
  EXPIRED: 'منقضی',
  TERMINATED: 'فسخ‌شده',
  SUSPENDED: 'معلق',
}

export const contractStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  DRAFT: 'secondary',
  ACTIVE: 'success',
  EXPIRED: 'outline',
  TERMINATED: 'destructive',
  SUSPENDED: 'warning',
}

export const contractTypeVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  GOODS: 'info',
  SERVICE: 'primary',
  MIXED: 'warning',
}

export const CONTRACT_STATUS_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['ACTIVE'],
  ACTIVE: ['SUSPENDED', 'TERMINATED', 'EXPIRED'],
  SUSPENDED: ['ACTIVE', 'TERMINATED'],
  EXPIRED: [],
  TERMINATED: [],
}

export const CONTRACT_TYPES = ['GOODS', 'SERVICE', 'MIXED'] as const
export const CONTRACT_STATUSES = ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED', 'SUSPENDED'] as const
