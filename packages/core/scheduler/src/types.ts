// قرارداد یک وظیفه‌ی زمان‌بندی‌شده. هر اپ job های خودش را تعریف و از این نوع export می‌کند —
// این پکیج فقط runner/registry عمومی است، نه صف پیام یا worker جدا (رجوع به README.md همین پکیج).
export type ScheduledJob = {
  /** شناسه‌ی یکتا برای لاگ و گزارش — مثل «session-reminders» */
  name: string
  run: () => Promise<ScheduledJobRunSummary | void>
}

/** هر job می‌تواند اختیاری گزارش تعداد آیتم پردازش‌شده برگرداند — فقط برای لاگ/پاسخ HTTP */
export type ScheduledJobRunSummary = {
  processed?: number
  [key: string]: unknown
}

export type ScheduledJobResult = {
  name: string
  success: boolean
  durationMs: number
  summary?: ScheduledJobRunSummary
  error?: string
}
