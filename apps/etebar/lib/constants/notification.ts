export const notificationTypeLabels: Record<string, string> = {
  INSTALLMENT_DUE: 'سررسید قسط',
  INSTALLMENT_OVERDUE: 'قسط معوق',
  CREDIT_APPROVED: 'تأیید اعتبار',
  CREDIT_REJECTED: 'رد اعتبار',
  CONTRACT_EXPIRING: 'انقضای قرارداد',
  EXPENSE_APPROVED: 'تأیید هزینه',
  EXPENSE_REJECTED: 'رد هزینه',
  PROMOTION_COMPLETED: 'اتمام تبلیغ',
  BUDGET_WARNING: 'هشدار بودجه',
  SYSTEM: 'سامانه',
}

export const notificationPriorityLabels: Record<string, string> = {
  LOW: 'کم',
  NORMAL: 'معمولی',
  HIGH: 'مهم',
  URGENT: 'فوری',
}

export const notificationPriorityVariants: Record<string, 'secondary' | 'info' | 'warning' | 'destructive'> = {
  LOW: 'secondary',
  NORMAL: 'info',
  HIGH: 'warning',
  URGENT: 'destructive',
}

export const notificationPriorityDots: Record<string, string> = {
  LOW: 'bg-muted-foreground/50',
  NORMAL: 'bg-primary',
  HIGH: 'bg-warning',
  URGENT: 'bg-destructive',
}

export const notificationTypeIcons: Record<string, string> = {
  INSTALLMENT_DUE: 'calendar',
  INSTALLMENT_OVERDUE: 'notification-bing',
  CREDIT_APPROVED: 'check-circle',
  CREDIT_REJECTED: 'cross-circle',
  CONTRACT_EXPIRING: 'time',
  EXPENSE_APPROVED: 'check',
  EXPENSE_REJECTED: 'cross',
  PROMOTION_COMPLETED: 'abstract-14',
  BUDGET_WARNING: 'warning-2',
  SYSTEM: 'information',
}

export const NOTIFICATION_TYPES = [
  'INSTALLMENT_DUE',
  'INSTALLMENT_OVERDUE',
  'CREDIT_APPROVED',
  'CREDIT_REJECTED',
  'CONTRACT_EXPIRING',
  'EXPENSE_APPROVED',
  'EXPENSE_REJECTED',
  'PROMOTION_COMPLETED',
  'BUDGET_WARNING',
  'SYSTEM',
] as const

export const NOTIFICATION_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const
