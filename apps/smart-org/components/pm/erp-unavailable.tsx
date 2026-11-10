// components/pm/erp-unavailable.tsx — حالت «ERP پایین است» برای همه‌ی صفحه‌های PM.
//
// ریسک ۶ه ی PLAN: سایت ERPNext پس از بوت چند ده ثانیه ۵۰۲ می‌دهد. در آن بازه
// کاربر باید یک کارت آرام و یک دکمه‌ی «تلاش دوباره» ببیند، نه صفحه‌ی خراب یا
// error boundary ی پیش‌فرض Next.
//
// ⚠️ امضا قرارداد کارت ۶ است — کارت‌های ۷/۸ همین را import می‌کنند؛ عوض نشود.
'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, CardContent, KeenIcon } from '@atlas/ui'

export function ErpUnavailable({ message }: { message?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <KeenIcon icon="cloud-change" className="text-3xl text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">ERP در دسترس نیست</p>
        <p className="max-w-md text-xs text-muted-foreground">
          {message ?? 'ارتباط با سامانه‌ی ERP برقرار نشد. چند لحظه بعد دوباره تلاش کنید؛ داده‌ای از دست نرفته است.'}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => startTransition(() => router.refresh())}
        >
          <KeenIcon icon="arrows-circle" className="me-1.5" />
          {pending ? 'در حال تلاش…' : 'تلاش دوباره'}
        </Button>
      </CardContent>
    </Card>
  )
}
