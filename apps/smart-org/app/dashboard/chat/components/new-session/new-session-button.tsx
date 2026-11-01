'use client'

// new-session-button.tsx — card ۵۷. Self-contained: `rail.tsx` renders
// this with zero data of its own (no prop wiring needed from
// `chat-workspace.tsx`, a file this card does not own) — it fetches
// `GET /api/console/roles` itself just to decide whether it exists at
// all. Card's 🔴 rule: a ۴۰۴ (non-OWNER or an un-pinned device) means the
// button renders NOTHING — not greyed out, not with an explanation.
import { useEffect, useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import type { NewSessionResult } from './hooks'
import { NewSessionDialog } from './new-session-dialog'
import { newSessionStrings as t } from './strings'

export interface NewSessionButtonProps {
  /** Optional — forwarded straight to `NewSessionDialog`'s `onCreated`. */
  onCreated?: (result: NewSessionResult) => void
  /** کارت ۶۶: کلیدِ نمونه‌های در دامنه — از use-console-sessions. وقتی بیش از یک
   * نمونه هست، دیالوگ ابتدا نمونه‌انتخابگر نشان می‌دهد. */
  instances?: string[]
}

type Visibility = 'checking' | 'hidden' | 'visible'

export function NewSessionButton({ onCreated, instances }: NewSessionButtonProps) {
  const [visibility, setVisibility] = useState<Visibility>('checking')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/console/roles')
      .then((res) => {
        if (cancelled) return
        // ۴۰۴ (گیت کنسول رد کرد) یا هر خطای شبکه‌ای ⇒ پنهان؛ ۲۰۰ (حتی
        // `configured:false`/`success:false` روی خطای دیگر) ⇒ نمایش —
        // دیالوگ خودش دوباره می‌خواند و هر خطای واقعی را آن‌جا نشان می‌دهد.
        setVisibility(res.status === 404 ? 'hidden' : 'visible')
      })
      .catch(() => {
        if (!cancelled) setVisibility('hidden')
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (visibility !== 'visible') return null

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" />
        {t.buttonLabel}
      </Button>
      <NewSessionDialog open={open} onOpenChange={setOpen} onCreated={onCreated} instances={instances} />
    </>
  )
}
