'use client'

import { useEffect } from 'react'
import { Button } from '@atlas/ui'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[roshdaneh] route error', error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center" dir="rtl">
      <h1 className="text-2xl font-bold">مشکلی پیش آمد</h1>
      <p className="text-sm text-muted-foreground max-w-md">
        بارگذاری این صفحه با خطا مواجه شد. دوباره تلاش کنید یا به صفحهٔ اصلی برگردید.
      </p>
      <div className="flex gap-2">
        <Button onClick={() => reset()}>تلاش دوباره</Button>
        <Button variant="secondary" onClick={() => (window.location.href = '/dashboard')}>
          صفحهٔ اصلی
        </Button>
      </div>
    </div>
  )
}
