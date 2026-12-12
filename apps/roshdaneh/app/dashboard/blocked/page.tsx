'use client'

import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Ban, AlertTriangle, MessageCircle } from 'lucide-react'

export default function BlockedPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4" dir="rtl">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 text-center space-y-4">
          <Ban className="h-16 w-16 text-red-500 mx-auto" />
          <h2 className="text-xl font-black">حساب شما محدود شده است</h2>
          <p className="text-sm text-muted-foreground">
            دسترسی شما به بخشی از امکانات به دلیل نقض قوانین یا گزارش‌های دریافتی محدود شده است.
            در صورت اعتراض، با پشتیبانی تماس بگیرید.
          </p>
          <div className="flex items-center justify-center gap-2 text-xs text-amber-600 bg-amber-500/10 rounded-lg p-3">
            <AlertTriangle className="h-4 w-4" />
            <span>شناسهٔ پشتیبانی: roshdaneh-support</span>
          </div>
          <div className="flex gap-2 justify-center">
            <Button variant="outline"><MessageCircle className="h-4 w-4 ml-1" /> تماس با پشتیبانی</Button>
            <Link href="/dashboard"><Button variant="ghost">بازگشت</Button></Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}