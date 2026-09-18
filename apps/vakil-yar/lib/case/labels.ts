// برچسب‌های فارسی enum های Case/Client — یک‌جا برای فرم/لیست/جزئیات
import { CaseStatus, CaseType, Gender } from '@/lib/db'

export const genderLabels: Record<Gender, string> = {
  MALE: 'مرد',
  FEMALE: 'زن',
}

export const caseTypeLabels: Record<CaseType, string> = {
  CIVIL: 'حقوقی',
  CRIMINAL: 'کیفری',
  FAMILY: 'خانواده',
  COMMERCIAL: 'تجاری',
  ADMINISTRATIVE: 'اداری',
  LABOR: 'کار',
  OTHER: 'سایر',
}

export const caseStatusLabels: Record<CaseStatus, string> = {
  OPEN: 'در جریان بررسی',
  IN_PROGRESS: 'در حال پیگیری',
  IN_COURT: 'در دادگاه',
  ON_HOLD: 'متوقف',
  CLOSED_WON: 'مختومه به نفع موکل',
  CLOSED_LOST: 'مختومه به ضرر موکل',
  CLOSED_SETTLED: 'مختومه با سازش',
  ARCHIVED: 'بایگانی',
}

export const caseStatusBadgeVariant: Record<CaseStatus, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline'> = {
  OPEN: 'primary',
  IN_PROGRESS: 'primary',
  IN_COURT: 'warning',
  ON_HOLD: 'secondary',
  CLOSED_WON: 'success',
  CLOSED_LOST: 'destructive',
  CLOSED_SETTLED: 'success',
  ARCHIVED: 'outline',
}
