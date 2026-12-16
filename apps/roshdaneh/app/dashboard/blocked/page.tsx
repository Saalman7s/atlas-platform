"use client"

import Link from 'next/link'
import { Button } from '@atlas/ui'
import { Ban, AlertTriangle, MessageCircle } from 'lucide-react'
import { EmptyState } from '@/components/common/empty-state'

export default function BlockedPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md space-y-4">
        <EmptyState
          icon={<Ban className="h-16 w-16 text-red-500" />}
          title="حساب شما محدود شده است"
          description="دسترسی شما به بخشی از امکانات به دلیل نقض قوانین یا گزارش‌های دریافتی محدود شده است. در صورت اعتراض، با پشتیبانی تماس بگیرید."
        />
        <div className="flex items-center justify-center gap-2 text-xs text-amber-600 bg-amber-500/10 rounded-lg p-3">
          <AlertTriangle className="h-4 w-4" />
          <span>شناسهٔ پشتیبانی: roshdaneh-support</span>
        </div>
        <div className="flex gap-2 justify-center">
          <Button variant="outline"><MessageCircle className="h-4 w-4 ml-1" /> تماس با پشتیبانی</Button>
          <Link href="/dashboard"><Button variant="ghost">بازگشت</Button></Link>
        </div>
      </div>
    </div>
  )
}