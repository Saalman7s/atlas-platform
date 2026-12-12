'use client'

import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ShieldAlert } from 'lucide-react'

export default function HostingError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl p-4 md:p-8" dir="rtl">
      <Card>
        <CardContent className="space-y-4 p-6 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="text-lg font-black">دسترسی ندارید</h1>
          <p className="text-sm leading-7 text-muted-foreground">
            نقش یا مجموعهٔ فعال شما برای این صفحه کافی نیست، یا اطلاعات صفحه کامل نیست.
            دوباره تلاش کنید یا به داشبورد برگردید.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}>تلاش دوباره</Button>
            <Link href="/dashboard"><Button variant="outline">بازگشت به داشبورد</Button></Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
