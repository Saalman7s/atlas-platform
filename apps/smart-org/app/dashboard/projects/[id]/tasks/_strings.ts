// رشته‌ها و گزینه‌های فارسی ی نمای تسک — همان قاعده‌ی `_strings.ts` ی هر بخش
// (نه `i18n/**`). برچسب وضعیت/اولویت این‌جا **تکرار نمی‌شود**: تنها جای تعریفشان
// `lib/pm/types.ts` ی کارت ۶ است و همین فایل فقط آن را دوباره صادر می‌کند.
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, type ErpTaskPriority, type ErpTaskStatus } from '@/lib/pm/types'
// قالب‌بندی عدد/ساعت/درصد کارت ۶ است و دوباره نوشته نمی‌شود.
export { formatCount, formatHours, formatPercent, toPersianDigits } from '../../_strings'
// سیزده واحد سازمانی تنها یک جا تعریف شده‌اند (`enum OrgUnit` ی schema) و
// برچسب فارسی‌شان در چارت سازمانی — کپی دوم ساخته نمی‌شود.
export { ORG_UNIT_LABELS } from '@/app/dashboard/org-chart/_strings'

export { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS }

/**
 * ستون‌های کانبان (کارت ۷ §کار ۵). `Overdue`، `Template` و `Cancelled` ستون
 * ندارند: دو تای اول را خود ERPNext ست می‌کند و سومی پایان مسیر است — کشیدن کارت
 * به آن‌ها معنا ندارد. تسکی با این وضعیت‌ها در نمای **فهرست** دیده می‌شود.
 */
export const BOARD_COLUMNS: readonly ErpTaskStatus[] = ['Open', 'Working', 'Pending Review', 'Completed']

/** فیلتر وضعیت در نمای فهرست — همه‌ی هفت مقدار ERPNext، نه فقط ستون‌های کانبان. */
export const STATUS_FILTER_OPTIONS: readonly ErpTaskStatus[] = [
  'Open',
  'Working',
  'Pending Review',
  'Overdue',
  'Completed',
  'Cancelled',
  'Template',
]

export const PRIORITY_OPTIONS: readonly ErpTaskPriority[] = ['Urgent', 'High', 'Medium', 'Low']

/** پیش‌فرض‌هایی که فرم باید **صریح** نشان دهد (سنجیده‌ی SMO-M42 روی پاسخ insert). */
export const DEFAULT_PRIORITY: ErpTaskPriority = 'Low'
export const DEFAULT_UNIT = 'MANAGEMENT'

export const DRAFT_HINT =
  'تسک بی مهلت، عدد هدف و خروجی مشخص «پیش‌نویس» می‌ماند و در گزارش هفتگی شمرده نمی‌شود.'
