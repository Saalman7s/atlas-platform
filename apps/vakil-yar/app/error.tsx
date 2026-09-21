'use client'

// مرز خطای سراسری اپ. پیش از این هیچ مرزی وجود نداشت، پس هر خطای Server Component
// به کاربر «A server error occurred» خام با یک digest نشان می‌داد — دقیقاً چیزی که
// روی تولید در /dashboard/cases دیده شد (digest 2055084123).
//
// ⚠️ `error.message` را نمایش نده: در production همیشه رشته‌ی عمومی نکست است، نه
// پیام واقعی. چیزی که واقعاً به پیگیری کمک می‌کند `digest` است، که به لاگ سرور
// وصل می‌شود.
import { useEffect } from 'react'
import { ErrorState } from '@atlas/ui'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <ErrorState
      badge="خطای ۵۰۰"
      tone="danger"
      art="serverError"
      title="مشکلی در بارگذاری این صفحه پیش آمد"
      description="خطا در سمت سرور رخ داده است. یک‌بار دیگر تلاش کنید؛ اگر تکرار شد، کد زیر را به پشتیبانی بدهید."
      actionLabel="تلاش مجدد"
      onAction={reset}
      secondaryLabel="بازگشت به خانه"
      secondaryHref="/"
      reference={error.digest}
      referenceLabel="کد خطا"
    />
  )
}
