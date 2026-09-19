// نوع مشترک رویداد تقویم — عمداً هیچ‌چیزی از @/lib/db وارد نمی‌کند (نه type و نه value)
// چون این فایل هم از صفحه‌ی سرور (page.tsx) و هم از کامپوننت 'use client' (calendar-panel)
// وارد می‌شود؛ رجوع به تله‌ی مستندشده‌ی @/lib/db در sprint1-remaining.md بند ۲.
export type CalendarEventKind = 'session' | 'deadline' | 'task'

export type CalendarEvent = {
  id: string
  kind: CalendarEventKind
  title: string
  /** تاریخ میلادی ISO — نمایش جلالی‌اش در کلاینت با toJalaliDateTime ساخته می‌شود */
  date: string
  caseId: string | null
  caseNumber: string | null
  /** فقط برای kind === 'task' معنا دارد */
  done?: boolean
}
