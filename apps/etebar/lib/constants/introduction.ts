export const introductionStatusLabels: Record<string, string> = {
  ACTIVE: 'فعال',
  USED: 'استفاده‌شده',
  EXPIRED: 'منقضی',
  CANCELLED: 'لغوشده',
}

export const introductionStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  ACTIVE: 'success',
  USED: 'info',
  EXPIRED: 'warning',
  CANCELLED: 'secondary',
}

export const INTRODUCTION_STATUS_TRANSITIONS: Record<string, string[]> = {
  ACTIVE: ['USED', 'EXPIRED', 'CANCELLED'],
  USED: [],
  EXPIRED: [],
  CANCELLED: [],
}

export const INTRODUCTION_STATUSES = ['ACTIVE', 'USED', 'EXPIRED', 'CANCELLED'] as const
