'use client'

// Card 17 (BRB-M1) — fixed bottom-start pill, visible when offline or queue non-empty.
// Card 30 (BRB-M3) — thin wrapper: passes barname's queue instance and Persian labels to the
// generic OfflineIndicator in @atlas/ui. All logic lives there.
// معیار ۳-۳: failed items are always visible, never swallowed (enforced by core component).

import { OfflineIndicator as CoreOfflineIndicator } from '@atlas/ui'
import { failedCount, flushNow, pendingCount, subscribe } from '@/lib/offline/queue-client'

// Queue adapter: maps barname's standalone exports to the OfflineQueue interface
const queue = {
  pendingCount,
  failedCount,
  subscribe,
  flushNow,
}

const labels = {
  offline: 'آفلاین (قطع اتصال)',
  queued: 'ثبت در صف',
  failed: 'ثبت ناموفق',
  send: 'ارسال الان',
  drained: 'تمام ثبت‌های صف با موفقیت ارسال شدند',
}

export function OfflineIndicator() {
  return <CoreOfflineIndicator queue={queue} labels={labels} />
}
