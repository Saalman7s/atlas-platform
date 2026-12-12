import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ShieldAlert } from 'lucide-react'

export const metadata = { title: 'دسترسی ندارید' }

export default function HostingNoAccessPage() {
  return (
    <div className="mx-auto max-w-xl p-4 md:p-8" dir="rtl">
      <Card>
        <CardContent className="space-y-4 p-6 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="text-lg font-black">دسترسی ندارید</h1>
          <p className="text-sm leading-7 text-muted-foreground">
            حساب شما نقش یا مجموعهٔ فعالی برای این بخش از پنل میزبان ندارد.
            برای دریافت دسترسی با راهبر سامانه هماهنگ کنید یا به داشبورد برگردید.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            بازگشت به داشبورد
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
