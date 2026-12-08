export const issueCategoryLabels: Record<string, string> = {
  FACILITY: 'تاسیسات',
  LOGISTICS: 'پشتیبانی',
  STAFF: 'نیروی انسانی',
  IT_INFRA: 'زیرساخت شبکه و تجهیزات',
  SOFTWARE: 'قابلیت سامانه',
  OTHER: 'سایر',
}

export const issueSeverityLabels: Record<string, string> = {
  LOW: 'کم',
  MEDIUM: 'متوسط',
  HIGH: 'زیاد',
}

export const issueSeverityVariants: Record<string, 'secondary' | 'warning' | 'destructive'> = {
  LOW: 'secondary',
  MEDIUM: 'warning',
  HIGH: 'destructive',
}

export const issueStatusLabels: Record<string, string> = {
  OPEN: 'باز',
  IN_PROGRESS: 'در حال پیگیری',
  RESOLVED: 'رفع‌شده',
}

export const issueStatusVariants: Record<string, 'info' | 'warning' | 'success'> = {
  OPEN: 'info',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
}
