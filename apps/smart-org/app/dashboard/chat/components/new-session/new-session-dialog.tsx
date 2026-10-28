'use client'

// new-session-dialog.tsx — card ۵۷.
// Pattern: `app/dashboard/chat/components/attach-session-dialog.tsx` (card
// ۵۰ — searchable list dialog, read-only for its list), with the step-up
// wiring of `app/dashboard/console/_actions/wake-dialog.tsx` (card ۴۸ —
// `StepUpDialog` nested, same mutation retried after unlock).
//
// Fetches `GET /api/console/roles` itself (client-side; the panel never
// imports `lib/console/client.ts`'s server-only functions into a `'use
// client'` file) — same fetch the "جدید" button already needs to decide
// whether to render at all (card's 🔴 rule: a ۴۰۴ hides the button, this
// dialog never even opens in that case).
import { useEffect, useState } from 'react'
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
import { StepUpDialog } from '../../../console/_security/step-up-dialog'
import type { ConsoleVerbClass } from '../../../console/_security/hooks'
import type { ConsoleRoleRow } from '@/lib/console/types'
import { ConsoleStepUpRequiredError, useNewSessionAction, type NewSessionResult } from './hooks'
import { newSessionStrings as t } from './strings'

export interface NewSessionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called after a successful wake OR successor — optional, same posture
   * `rail.tsx`'s own `onSessionsChange`/`onConsoleAvailabilityChange`
   * props use (card ۴۶/۵۰): the dialog works with no listener at all. */
  onCreated?: (result: NewSessionResult) => void
}

type RolesFetchState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; roles: ConsoleRoleRow[] }

export function NewSessionDialog({ open, onOpenChange, onCreated }: NewSessionDialogProps) {
  const [rolesState, setRolesState] = useState<RolesFetchState>({ phase: 'loading' })
  const [search, setSearch] = useState('')
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)
  const [result, setResult] = useState<NewSessionResult | null>(null)

  const mutation = useNewSessionAction()

  // یک fetch در هر بازشدن — نه یک‌بار در mount (نقش‌ها ممکن است بین دو
  // بازکردن عوض شده باشند، همان posture سرویس خودش: «هر بار تازه بخوان»).
  useEffect(() => {
    if (!open) return
    let cancelled = false
    fetch('/api/console/roles')
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as
          | { success?: boolean; roles?: ConsoleRoleRow[]; error?: string }
          | null
        if (cancelled) return
        if (res.status === 404) {
          // دکمه نباید رندر شود اگر این پیش می‌آمد — دفاع دوم، نه مسیر اصلی.
          setRolesState({ phase: 'error', message: t.rolesUnavailable })
          return
        }
        if (!data?.success || !Array.isArray(data.roles)) {
          setRolesState({ phase: 'error', message: data?.error ?? t.rolesUnavailable })
          return
        }
        setRolesState({ phase: 'ready', roles: data.roles })
      })
      .catch(() => {
        if (!cancelled) setRolesState({ phase: 'error', message: t.rolesUnavailable })
      })
    return () => {
      cancelled = true
    }
  }, [open])

  function reset() {
    setSearch('')
    setSelectedCode(null)
    setError(null)
    setStepUp(null)
    setResult(null)
    setRolesState({ phase: 'loading' })
  }

  function start(code: string) {
    setError(null)
    mutation.mutate(
      { code },
      {
        onSuccess: (data) => {
          setResult(data)
          onCreated?.(data)
        },
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setStepUp(err.verbClass)
            return
          }
          setError(err instanceof Error ? err.message : t.genericError)
        },
      }
    )
  }

  const roles = rolesState.phase === 'ready' ? rolesState.roles : []
  const q = search.trim().toLowerCase()
  const filtered = roles.filter((r) => {
    if (!q) return true
    return r.code.toLowerCase().includes(q) || r.label.toLowerCase().includes(q)
  })

  // دکمه پس از اولین کلیک تا پاسخ غیرفعال است (card's 🔴 rule) — دوباره‌کلیک
  // روی همین mutation.isPending بند می‌آید، هیچ انتخاب دومی ممکن نیست.
  const busy = mutation.isPending

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next)
          if (!next) reset()
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.dialogTitle}</DialogTitle>
            <DialogDescription dir="auto">{t.dialogDescription}</DialogDescription>
          </DialogHeader>

          {rolesState.phase === 'loading' && (
            <p className="px-1 py-4 text-center text-sm text-muted-foreground">…</p>
          )}

          {rolesState.phase === 'error' && (
            <p dir="auto" className="text-sm text-destructive">
              {rolesState.message}
            </p>
          )}

          {rolesState.phase === 'ready' && !result && (
            <>
              <Input
                dir="auto"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-8 text-sm"
              />

              {error && <p className="text-sm text-destructive">{error}</p>}

              <div className="max-h-64 overflow-y-auto rounded-md border border-border">
                {filtered.length === 0 ? (
                  <p className="px-3 py-4 text-center text-sm text-muted-foreground">{t.noRoles}</p>
                ) : (
                  filtered.map((role) => {
                    const selected = selectedCode === role.code
                    return (
                      <button
                        key={role.code}
                        type="button"
                        disabled={busy || !role.verified}
                        title={role.verified ? undefined : t.unverifiedHint}
                        onClick={() => setSelectedCode(role.code)}
                        className={`flex w-full items-center justify-between gap-2 border-b border-border px-3 py-2.5 text-start last:border-b-0 disabled:cursor-not-allowed disabled:opacity-60 ${selected ? 'bg-primary/5' : ''}`}
                      >
                        <div className="min-w-0 flex-1">
                          <p dir="auto" className="truncate text-sm font-medium text-foreground">
                            {role.label}
                          </p>
                          <span dir="ltr" className="text-xs text-muted-foreground">
                            {role.code}
                          </span>
                        </div>
                        {!role.verified && (
                          <Badge variant="warning" appearance="light" size="sm" className="font-normal">
                            {t.unverifiedBadge}
                          </Badge>
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            </>
          )}

          {result && (
            <p dir="auto" className="text-sm text-emerald-600">
              {result.mode === 'wake'
                ? t.wokenResult(result.station)
                : t.spawnedResult(result.name ?? result.shortId ?? result.station ?? '')}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              {t.cancel}
            </Button>
            {!result && (
              <Button
                onClick={() => selectedCode && start(selectedCode)}
                disabled={busy || !selectedCode || rolesState.phase !== 'ready'}
              >
                {busy ? t.starting : t.startButton}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => !next && setStepUp(null)}
        verbClass={stepUp ?? 'spawn'}
        onUnlocked={() => {
          setStepUp(null)
          if (selectedCode) start(selectedCode)
        }}
      />
    </>
  )
}
