'use client'

// Source: apps/barname/app/dashboard/_components/offline/offline-indicator.tsx (card 17, BRB-M1)
// Card 30 (BRB-M3) — lifted to @atlas/ui as a prop-driven component so any app can consume it
// without pulling in @atlas/offline as a peer dependency of @atlas/ui.
//
// Rules: bg-card/text-foreground/border-border/destructive — no hex.
//        start-*/ps-*/me-* — no left-*/pl-*/mr-*.
//        No dir="rtl" on this element.
// معیار ۳-۳: failed items are always visible, never swallowed.

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { KeenIcon } from '../ui/keenicons'
// Re-use ui primitives already in this package — no @atlas/offline import here.
// The queue shape is provided by the consumer via the `queue` prop.

/** Minimal queue surface this component needs — consumers pass a concrete implementation. */
export interface OfflineQueue {
  pendingCount(): Promise<number>
  failedCount(): Promise<number>
  subscribe(cb: (counts: { pending: number; failed: number }) => void): () => void
  flushNow(): Promise<unknown>
}

export interface OfflineIndicatorLabels {
  /** Text shown inside the pill when the device is offline. Default: "Offline" */
  offline?: string
  /** Text shown next to the badge with the pending count. Default: "in queue" */
  queued?: string
  /** Text shown next to the badge with the failed count. Default: "failed" */
  failed?: string
  /** Label on the manual-send button. Default: "Send now" */
  send?: string
  /** Toast text when queue drains to zero. Default: "All queued items sent successfully" */
  drained?: string
}

export interface OfflineIndicatorProps {
  queue: OfflineQueue
  labels?: OfflineIndicatorLabels
}

const DEFAULT_LABELS: Required<OfflineIndicatorLabels> = {
  offline: 'Offline',
  queued: 'in queue',
  failed: 'failed',
  send: 'Send now',
  drained: 'All queued items sent successfully',
}

export function OfflineIndicator({ queue, labels }: OfflineIndicatorProps) {
  const l = { ...DEFAULT_LABELS, ...labels }
  const [isOnline, setIsOnline] = useState(true)
  const [counts, setCounts] = useState<{ pending: number; failed: number }>({ pending: 0, failed: 0 })

  useEffect(() => {
    // Online/offline state. Card 21 root cause: `sw.js`'s own `self.addEventListener('online', …)`
    // is believed dead (`ServiceWorkerGlobalScope` does not dispatch that event per spec — only
    // `Window` does), so nothing was actually auto-draining the queue on reconnect before this —
    // only `activate` (next deploy) or the manual «ارسال الان» button ever did. `window`'s own
    // `online` event is reliable, so this is now the real trigger for "پس از وصل‌شدن خودکار
    // ارسال می‌شود" (the toast every queued submission promises, `lib/offline/submit.ts`).
    const handleOnline = () => {
      setIsOnline(true)
      queue.flushNow()
    }
    const handleOffline = () => setIsOnline(false)
    setIsOnline(navigator.onLine)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Subscribe to queue counts
    let prevPending = 0
    const unsubscribe = queue.subscribe((next) => {
      // Toast when queue drains to zero (was non-zero before)
      if (prevPending > 0 && next.pending === 0 && next.failed === 0) {
        toast.success(l.drained)
      }
      prevPending = next.pending
      setCounts(next)
    })

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      unsubscribe()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue])

  const isVisible = !isOnline || counts.pending > 0 || counts.failed > 0
  if (!isVisible) return null

  return (
    <div className="fixed bottom-5 start-5 z-50 flex flex-col gap-2 max-w-xs">
      {/* Offline state pill */}
      {!isOnline && (
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 shadow-md text-sm text-foreground">
          <KeenIcon icon="wifi-slash" className="size-4 text-muted-foreground shrink-0" />
          <span>{l.offline}</span>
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
            {l.queued}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="ms-auto h-7 rounded-full text-xs px-2.5"
            onClick={() => queue.flushNow()}
          >
            {l.send}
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
            {l.failed}
          </span>
        </div>
      )}
    </div>
  )
}
