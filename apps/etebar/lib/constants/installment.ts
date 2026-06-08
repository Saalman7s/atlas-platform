export const installmentStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  ACTIVE: 'فعال',
  PAID: 'پرداخت شده',
  PARTIAL: 'ناقص',
  OVERDUE: 'معوق',
  CANCELLED: 'لغو',
}

export const installmentStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  PENDING: 'warning',
  ACTIVE: 'primary',
  PAID: 'success',
  PARTIAL: 'info',
  OVERDUE: 'destructive',
  CANCELLED: 'outline',
}
