export const contractTypeLabels: Record<string, string> = {
  FACILITATION: 'تسهیل‌گری',
  ADVERTISING: 'تبلیغاتی',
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
  FACILITATION: 'info',
  ADVERTISING: 'primary',
}

export const CONTRACT_STATUS_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['ACTIVE'],
  ACTIVE: ['SUSPENDED', 'TERMINATED', 'EXPIRED'],
  SUSPENDED: ['ACTIVE', 'TERMINATED'],
  EXPIRED: [],
  TERMINATED: [],
}

export const CONTRACT_TYPES = ['FACILITATION', 'ADVERTISING'] as const
export const CONTRACT_STATUSES = ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED', 'SUSPENDED'] as const
