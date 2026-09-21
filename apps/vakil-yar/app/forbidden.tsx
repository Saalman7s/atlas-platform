// صفحه‌ی «دسترسی ندارید» — با فراخوانی `forbidden()` از next/navigation رندر می‌شود.
//
// چرا این‌جا و نه یک شرط در error.tsx: React در production پیام خطای Server Component
// را حذف می‌کند و فقط یک digest می‌دهد، پس `error.message === 'FORBIDDEN'` در تولید
// هرگز درست نمی‌شود و کاربر «A server error occurred» می‌گیرد. `forbidden()` یک
// مرز جداگانه دارد و به پیام وابسته نیست.
import type { Metadata } from 'next'
import { ErrorState } from '@atlas/ui'

export const metadata: Metadata = { title: 'دسترسی ندارید' }

export default function Forbidden() {
  return (
    <ErrorState
      badge="دسترسی محدود"
      art="lock"
      title="به این بخش دسترسی ندارید"
      description="این صفحه به قابلیتی نیاز دارد که در طرح یا نقش فعلی شما نیست. اگر باید به آن دسترسی داشته باشید، از سرپرست دفتر بخواهید دسترسی را برایتان فعال کند."
      actionLabel="بازگشت به داشبورد"
      actionHref="/dashboard"
    />
  )
}
