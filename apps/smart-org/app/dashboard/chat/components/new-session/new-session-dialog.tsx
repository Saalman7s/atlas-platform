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
  /** کارت ۶۶: کلیدِ نمونه‌های در دامنه. اگر بیش از یک عنصر دارد، ابتدا انتخابگر
   * نمونه نشان داده می‌شود و roles برای همان نمونه خوانده می‌شوند. */
  instances?: string[]
}

type RolesFetchState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; roles: ConsoleRoleRow[] }

export function NewSessionDialog({ open, onOpenChange, onCreated, instances = [] }: NewSessionDialogProps) {
  // کارت ۶۶: اگر بیش از یک نمونه وجود دارد، ابتدا نمونه انتخاب شود.
  const multiInstance = instances.length > 1
  const [selectedInstance, setSelectedInstance] = useState<string | null>(
    multiInstance ? null : (instances[0] ?? null)
  )
  const [rolesState, setRolesState] = useState<RolesFetchState>({ phase: 'loading' })
  const [search, setSearch] = useState('')
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  // A3: ایستگاهِ دلخواه — null یعنی «همان ایستگاه قبلی» (رفتار امروز).
  // فهرست از `GET /api/console/move-targets?instance=…` می‌آید که فقط
  // ایستگاه‌های مجازِ همان instance را برمی‌گرداند.
  const [stations, setStations] = useState<Array<{ id: string; label: string }>>([])
  const [selectedStation, setSelectedStation] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)
  const [result, setResult] = useState<NewSessionResult | null>(null)

  const mutation = useNewSessionAction()

  // یک fetch در هر بازشدن — نه یک‌بار در mount (نقش‌ها ممکن است بین دو
  // بازکردن عوض شده باشند، همان posture سرویس خودش: «هر بار تازه بخوان»).
  // کارت ۶۶: اگر چند نمونه هست، منتظر انتخاب نمونه باش.
  useEffect(() => {
    if (!open) return
    if (multiInstance && !selectedInstance) return // منتظر انتخاب نمونه
    let cancelled = false
    const instanceParam = selectedInstance ? `?instance=${encodeURIComponent(selectedInstance)}` : ''
    fetch(`/api/console/roles${instanceParam}`)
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
  }, [open, multiInstance, selectedInstance])

  // A3: فهرست ایستگاه‌های مجازِ نمونه‌ی انتخاب‌شده — همان route ای که
  // move-targets برای «انتقال» استفاده می‌کند؛ `allStations` فقط برای OWNER
  // می‌آید، `targets` همیشه فقط ایستگاه‌های مجازِ همان instance است.
  useEffect(() => {
    if (!open || !selectedInstance) return
    let cancelled = false
    fetch(`/api/console/move-targets?instance=${encodeURIComponent(selectedInstance)}&station=none&short=`)
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as
          | { success?: boolean; targets?: Array<{ id: string; label: string }> }
          | null
        if (cancelled) return
        if (!data?.success || !Array.isArray(data.targets)) {
          setStations([])
          return
        }
        // `targets` ایستگاهِ فعلی (`none`) را حذف کرده — چون `none` ایستگاه
        // واقعی نیست، همه‌ی ایستگاه‌های مجاز همین‌جا هستند.
        setStations(data.targets)
      })
      .catch(() => {
        if (!cancelled) setStations([])
      })
    return () => {
      cancelled = true
    }
  }, [open, selectedInstance])

  function reset() {
    setSearch('')
    setSelectedCode(null)
    setError(null)
    setStepUp(null)
    setResult(null)
    setRolesState({ phase: 'loading' })
    // A3: انتخاب ایستگاه هم با هر بازشدن تازه می‌شود.
    setStations([])
    setSelectedStation(null)
    // کارت ۶۶: reset انتخاب نمونه — اگر تک‌نمونه است، بازسازی می‌کنیم.
    setSelectedInstance(multiInstance ? null : (instances[0] ?? null))
  }

  function start(code: string) {
    setError(null)
    // کارت ۶۶: instance اختیاری — فقط وقتی چند نمونه هست.
    // A3: station اختیاری — فقط وقتی کاربر یکی انتخاب کرده.
    mutation.mutate(
      { code, instance: selectedInstance ?? undefined, station: selectedStation ?? undefined },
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

          {/* کارت ۶۶: انتخابگر نمونه — فقط وقتی بیش از یک نمونه هست */}
          {multiInstance && !selectedInstance && (
            <div className="flex flex-col gap-2">
              <p dir="auto" className="text-sm text-muted-foreground">{t.chooseInstance}</p>
              <div className="flex flex-wrap gap-2">
                {instances.map((inst) => (
                  <Button
                    key={inst}
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedInstance(inst)}
                  >
                    {inst}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {rolesState.phase === 'loading' && selectedInstance && (
            <p className="px-1 py-4 text-center text-sm text-muted-foreground">…</p>
          )}
          {/* نمایش spinner اولیه بدون انتخاب نمونه (تک‌نمونه‌ای) */}
          {rolesState.phase === 'loading' && !multiInstance && (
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

              {/* A3: انتخابگر ایستگاه — فقط وقتی فهرست ایستگاه‌های مجاز آمده
               * و نقش انتخاب شده؛ بی انتخاب = رفتار امروز (ایستگاه قبلی). */}
              {selectedCode && stations.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p dir="auto" className="text-sm text-muted-foreground">
                    {t.chooseStation}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={selectedStation === null ? 'secondary' : 'outline'}
                      disabled={busy}
                      onClick={() => setSelectedStation(null)}
                    >
                      {t.defaultStation}
                    </Button>
                    {stations.map((station) => (
                      <Button
                        key={station.id}
                        size="sm"
                        variant={selectedStation === station.id ? 'secondary' : 'outline'}
                        disabled={busy}
                        onClick={() => setSelectedStation(station.id)}
                      >
                        {station.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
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
