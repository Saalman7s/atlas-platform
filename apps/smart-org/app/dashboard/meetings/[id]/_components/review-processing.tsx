'use client'

// کارت وضعیت «در حال پردازش» برای TRANSCRIBING/EXTRACTING — کارت ۸الف.
//
// صفحه را هر ۱۰ ثانیه با `router.refresh()` به‌روز می‌کند تا وقتی وضعیت
// به REVIEW/APPROVED/FAILED رسید به‌طور خودکار نمای بازبینی نشان داده شود.
// بارگذاری صفحه‌ی کامل نه — `router.refresh()` داده‌های سرور را بدون
// unmount کردن کامپوننت‌های client تازه می‌کند (همان الگوی `transcript-
// column.tsx`'s poll با `startTransition`).
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@atlas/ui'
import {
  FAILED_HINT,
  FAILED_TITLE,
  MEETING_STATUS_LABELS,
  PROCESSING_EXTRACTING,
  PROCESSING_REFRESH_HINT,
  PROCESSING_TITLE,
  PROCESSING_TRANSCRIBING,
} from '../_review-strings'

interface Props {
  status: 'TRANSCRIBING' | 'EXTRACTING' | 'FAILED'
}

const POLL_INTERVAL_MS = 10_000

export function ReviewProcessing({ status }: Props) {
  const router = useRouter()
  const isProcessing = status === 'TRANSCRIBING' || status === 'EXTRACTING'

  useEffect(() => {
    if (!isProcessing) return
    const id = setInterval(() => router.refresh(), POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [isProcessing, router])

  if (status === 'FAILED') {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="text-4xl">⚠️</span>
          <p className="font-semibold text-destructive">{FAILED_TITLE}</p>
          <p className="text-sm text-muted-foreground">{FAILED_HINT}</p>
          <p className="text-xs text-muted-foreground">
            وضعیت: {MEETING_STATUS_LABELS['FAILED']}
          </p>
        </CardContent>
      </Card>
    )
  }

  const hint = status === 'TRANSCRIBING' ? PROCESSING_TRANSCRIBING : PROCESSING_EXTRACTING

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="text-4xl animate-spin">⚙️</span>
        <p className="font-semibold">{PROCESSING_TITLE}</p>
        <p className="text-sm text-muted-foreground">{hint}</p>
        <p className="text-xs text-muted-foreground">{PROCESSING_REFRESH_HINT}</p>
        <p className="text-xs text-muted-foreground">
          وضعیت: {MEETING_STATUS_LABELS[status]}
        </p>
      </CardContent>
    </Card>
  )
}
