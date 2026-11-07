'use client'

// attach-session-dialog.tsx — card ۵۰.
// Pattern: apps/smart-org/app/dashboard/console/_actions/message-dialog.tsx
// (Dialog + optional inner StepUpDialog; nonce-guarded write verb).
//
// Attaches (POST) or detaches (DELETE) a conversation from a console session.
// The caller passes `consoleSessions` from the rail so no second fetch is made.
//
// Security: attach/detach need a console nonce (same as every write verb under
// `api/console/actions/**`). No `console_unlock` cookie — the route itself does
// not call a session-console write verb (card ۴۹'s route comment). step-up is
// therefore never needed here.
import { useState } from 'react'
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
} from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { classifySession, SESSION_CLASS_BADGE } from '@/app/dashboard/console/components/session-classify'
import { stateLabelFa } from '@/app/dashboard/console/strings'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'
import { chatStrings } from '../strings'

// Not imported from '@/lib/console/auth' (server-only barrel) — kept equal to
// csrf.ts's CONSOLE_NONCE_HEADER.
const CONSOLE_NONCE_HEADER = 'x-console-nonce'

async function fetchNonce(): Promise<string> {
  const res = await fetch('/api/console/nonce', { method: 'GET' })
  if (!res.ok) throw new Error('نانس دریافت نشد')
  const data = (await res.json()) as { nonce: string }
  return data.nonce
}

export interface AttachSessionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversationId: string
  /** Sessions from the rail — no second fetch. */
  sessions: ConsoleSessionRow[]
  /** Called after a successful attach; parent reloads the conversation detail. */
  onAttached: () => void
  /** Called after a successful detach. */
  onDetached: () => void
  /** Current attached station, if any — used to offer the detach button. */
  attachedStation: string | null
  /** Current attached short id, if any. */
  attachedShort: string | null
}

export function AttachSessionDialog({
  open,
  onOpenChange,
  conversationId,
  sessions,
  onAttached,
  onDetached,
  attachedStation,
  attachedShort,
}: AttachSessionDialogProps) {
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setSearch('')
    setError(null)
    setBusy(false)
  }

  async function handleAttach(row: ConsoleSessionRow) {
    if (!row.id) return
    setBusy(true)
    setError(null)
    try {
      const nonce = await fetchNonce()
      // کارت ۶۶: instance اختیاری — سرور defaultInstanceKey() می‌گذارد اگر نباشد.
      const attachBody: { station: string; short: string; instance?: string } = {
        station: row.station,
        short: row.id,
      }
      if (row.instance) attachBody.instance = row.instance
      const res = await fetch(`/api/chat/${conversationId}/attach`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [CONSOLE_NONCE_HEADER]: nonce },
        body: JSON.stringify(attachBody),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        setError(data?.error ?? chatStrings.attachFailed)
        return
      }
      onOpenChange(false)
      onAttached()
    } catch {
      setError(chatStrings.attachFailed)
    } finally {
      setBusy(false)
    }
  }

  async function handleDetach() {
    setBusy(true)
    setError(null)
    try {
      const nonce = await fetchNonce()
      const res = await fetch(`/api/chat/${conversationId}/attach`, {
        method: 'DELETE',
        headers: { [CONSOLE_NONCE_HEADER]: nonce },
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        setError(data?.error ?? chatStrings.detachFailed)
        return
      }
      onOpenChange(false)
      onDetached()
    } catch {
      setError(chatStrings.detachFailed)
    } finally {
      setBusy(false)
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = sessions.filter((s) => {
    if (!q) return true
    return (
      (s.name ?? '').toLowerCase().includes(q) ||
      s.station.toLowerCase().includes(q) ||
      (s.id ?? '').toLowerCase().includes(q)
    )
  })

  const isAttached = (row: ConsoleSessionRow) =>
    row.station === attachedStation && row.id === attachedShort

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{chatStrings.attachDialogTitle}</DialogTitle>
          <DialogDescription dir="auto">{chatStrings.attachDialogDescription}</DialogDescription>
        </DialogHeader>

        <Input
          dir="auto"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={chatStrings.attachDialogSearch}
          className="h-8 text-sm"
        />

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="max-h-64 overflow-y-auto rounded-md border border-border">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">
              {chatStrings.attachDialogNoSessions}
            </p>
          ) : (
            filtered.map((row) => {
              const cls = classifySession(row)
              const variant = SESSION_CLASS_BADGE[cls]
              const attached = isAttached(row)
              return (
                <div
                  key={`${row.instance ?? ''}:${row.station}:${row.id}`}
                  className={cn(
                    'flex items-center justify-between gap-2 px-3 py-2.5',
                    'border-b border-border last:border-b-0',
                    attached && 'bg-primary/5',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="truncate text-sm font-medium text-foreground">
                      {row.name ?? row.id ?? '—'}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span dir="ltr" className="text-xs text-muted-foreground">
                        {row.station}
                      </span>
                      <Badge variant={variant} appearance="light" size="sm" className="font-normal">
                        {stateLabelFa(row.state)}
                      </Badge>
                      {attached && (
                        <Badge variant="primary" appearance="light" size="sm" className="font-normal">
                          <KeenIcon icon="geolocation" className="me-1 text-[0.6rem]" />
                          متصل
                        </Badge>
                      )}
                    </div>
                  </div>

                  {attached ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => void handleDetach()}
                      disabled={busy}
                    >
                      {busy ? chatStrings.attachDialogDetaching : chatStrings.detachSession}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => void handleAttach(row)}
                      disabled={busy || !row.id}
                    >
                      {busy ? chatStrings.attachDialogAttaching : chatStrings.attachDialogAttach}
                    </Button>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Standalone detach (when attached session is no longer in the list) */}
        {attachedStation && attachedShort && !filtered.some(isAttached) && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5">
            <p dir="auto" className="mb-2 text-xs text-muted-foreground">
              سشن متصل‌شده دیگر در فهرست نیست. می‌توانید جدایش کنید.
            </p>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => void handleDetach()}
              disabled={busy}
            >
              {busy ? chatStrings.attachDialogDetaching : chatStrings.detachSession}
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {chatStrings.attachDialogClose}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
