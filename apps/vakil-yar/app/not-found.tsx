// ۴۰۴ سراسری — الگو و متن از صفحه‌ی خطای مترونیک، کامپوننت مشترک در @atlas/ui.
import type { Metadata } from 'next'
import { ErrorState } from '@atlas/ui'

export const metadata: Metadata = { title: 'صفحه پیدا نشد' }

export default function NotFound() {
  return (
    <ErrorState
      badge="خطای ۴۰۴"
      art="search"
      title="این صفحه را پیدا نکردیم"
      description="نشانی وارد‌شده وجود ندارد یا صفحه جابه‌جا شده است. نشانی را بررسی کنید یا به صفحه‌ی اصلی برگردید."
      actionLabel="بازگشت به خانه"
      actionHref="/"
    />
  )
}
