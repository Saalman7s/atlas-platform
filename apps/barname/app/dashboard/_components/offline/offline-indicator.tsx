'use client'

// Card 17 (BRB-M1) — fixed bottom-start pill, visible when offline or queue non-empty.
// Reads card 16's client API only: pendingCount, failedCount, subscribe, flushNow.
// Rules: bg-card/text-foreground/border-border/destructive — no hex.
//        start-*/ps-*/me-* — no left-*/pl-*/mr-*.
//        No dir="rtl" on this element.
// معیار ۳-۳: failed items are always visible, never swallowed.

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Badge, Button, KeenIcon } from '@atlas/ui'
import { flushNow, subscribe, type QueueCounts } from '@/lib/offline/queue-client'

export function OfflineIndicator() {
  const [online, setOnline] = useState(true)
  const [counts, setCounts] = useState<QueueCounts>({ pending: 0, failed: 0 })

  useEffect(() => {
    // Online/offline state. Card 21 root cause: `sw.js`'s own `self.addEventListener('online', …)`
    // is believed dead (`ServiceWorkerGlobalScope` does not dispatch that event per spec — only
    // `Window` does), so nothing was actually auto-draining the queue on reconnect before this —
    // only `activate` (next deploy) or the manual «ارسال الان» button ever did. `window`'s own
    // `online` event is reliable, so this is now the real trigger for "پس از وصل‌شدن خودکار
    // ارسال می‌شود" (the toast every queued submission promises, `lib/offline/submit.ts`).
    const handleOnline = () => {
      setOnline(true)
      flushNow()
    }
    const handleOffline = () => setOnline(false)
    setOnline(navigator.onLine)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Subscribe to queue counts via card 16's API
    let prevPending = 0
    const unsubscribe = subscribe((next) => {
      // Toast when queue drains to zero (was non-zero before)
      if (prevPending > 0 && next.pending === 0 && next.failed === 0) {
        toast.success('تمام ثبت‌های صف با موفقیت ارسال شدند')
      }
      prevPending = next.pending
      setCounts(next)
    })

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      unsubscribe()
    }
  }, [])

  const isVisible = !online || counts.pending > 0 || counts.failed > 0
  if (!isVisible) return null

  return (
    <div className="fixed bottom-5 start-5 z-50 flex flex-col gap-2 max-w-xs">
      {/* Offline state pill */}
      {!online && (
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 shadow-md text-sm text-foreground">
          <KeenIcon icon="wifi-slash" className="size-4 text-muted-foreground shrink-0" />
          <span>آفلاین (قطع اتصال)</span>
        </div>
      )}

      {/* Pending queue pill */}
      {counts.pending > 0 && (
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 shadow-md text-sm text-foreground">
          <KeenIcon icon="time" className="size-4 text-muted-foreground shrink-0" />
          <span>
            <Badge variant="primary" size="sm" appearance="light" className="me-1.5">
              {counts.pending}
            </Badge>
            ثبت در صف
          </span>
          <Button
            size="sm"
            variant="outline"
            className="ms-auto h-7 rounded-full text-xs px-2.5"
            onClick={() => flushNow()}
          >
            ارسال الان
          </Button>
        </div>
      )}

      {/* Failed queue pill — معیار ۳-۳: always visible */}
      {counts.failed > 0 && (
        <div className="flex items-center gap-2 rounded-full border border-destructive/40 bg-card px-4 py-2 shadow-md text-sm text-foreground">
          <KeenIcon icon="cross-circle" className="size-4 text-destructive shrink-0" />
          <span>
            <Badge variant="destructive" size="sm" appearance="light" className="me-1.5">
              {counts.failed}
            </Badge>
            ثبت ناموفق
          </span>
        </div>
      )}
    </div>
  )
}
