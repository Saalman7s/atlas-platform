'use client'

// «انتقال به ایستگاه …» dialog — card m8 (SMO-M37).
// Cloned from stop-dialog.tsx; pattern: same gate/StepUp/error split.
//
// Behaviour:
// 1. On open, `useMoveTargets` fetches today's list (react-query, enabled only
//    while open).
// 2. Limited targets shown disabled with «سقف خورده».
// 3. OWNER additionally sees «همه‌ی ایستگاه‌ها» below a Separator.
// 4. Busy session: shows reason in Persian + a «صبر کن تا بیکار شود»
//    checkbox ⇒ resend with wait:true; 202 ⇒ toast «در صف انتقال».
// 5. Success ⇒ toast «منتقل شد به …»; idle:true ⇒ add «ادامه بده» hint
//    (pack O2 result); then onSessionMutated() for rail refresh.

import { useState } from 'react'
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Separator,
} from '@atlas/ui'
import { toast } from 'sonner'
import { StepUpDialog } from '../_security/step-up-dialog'
import type { ConsoleVerbClass } from '../_security/hooks'
import { moveDialogStrings as t } from './strings'
import {
  useMoveTargets,
  useMoveConsoleSessionAction,
  ConsoleStepUpRequiredError,
  ConsoleBusyError,
  type MoveTarget,
} from './hooks'

export interface MoveDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  station: string
  short: string
  name: string
  instance?: string
  onSessionMutated?: () => void
  /** true for workspace OWNER — shows «همه‌ی ایستگاه‌ها» section */
  isOwner?: boolean
}

export function MoveDialog({
  open,
  onOpenChange,
  station,
  short,
  name,
  instance,
  onSessionMutated,
  isOwner,
}: MoveDialogProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const [waitForIdle, setWaitForIdle] = useState(false)
  const [busyReason, setBusyReason] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)

  const { data: targetsData, isLoading: targetsLoading } = useMoveTargets(
    { instance: instance ?? '', station, short },
    open,
  )
  const mutation = useMoveConsoleSessionAction()

  function reset() {
    setSelected(null)
    setWaitForIdle(false)
    setBusyReason(null)
    setError(null)
    setStepUp(null)
  }

  function move(overrideWait?: boolean) {
    if (!selected) return
    setError(null)
    const wait = overrideWait ?? waitForIdle
    // Build the full merged list once so the toast can look up the label
    const todayTargets: MoveTarget[] = targetsData?.targets ?? []
    const allExtras: MoveTarget[] = (() => {
      if (!isOwner || !targetsData?.allStations) return []
      const todayIds = new Set(todayTargets.map((t) => t.id))
      return targetsData.allStations
        .filter((s) => s.id !== station && !todayIds.has(s.id))
        .map((s): MoveTarget => ({ id: s.id, label: s.label, limited: false }))
    })()
    const allTargets = [...todayTargets, ...allExtras]

    mutation.mutate(
      { station, short, to: selected, wait, instance },
      {
        onSuccess: (result) => {
          if (result.queued) {
            toast.info(t.queued)
            onOpenChange(false)
            onSessionMutated?.()
            return
          }
          // moved: true
          const toLabel = allTargets.find((tgt) => tgt.id === selected)?.label ?? selected
          let msg = t.movedTo(toLabel)
          if (result.idle) msg += ' ' + t.idleHint
          toast.success(msg)
          onOpenChange(false)
          onSessionMutated?.()
        },
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setStepUp(err.verbClass)
            return
          }
          if (err instanceof ConsoleBusyError) {
            setBusyReason(t.busyReason(err.reason))
            return
          }
          setError(err instanceof Error ? err.message : t.genericError)
        },
      },
    )
  }

  const todayTargets: MoveTarget[] = targetsData?.targets ?? []
  const ownerExtras: MoveTarget[] = (() => {
    if (!isOwner || !targetsData?.allStations) return []
    const todayIds = new Set(todayTargets.map((tgt) => tgt.id))
    return targetsData.allStations
      .filter((s) => s.id !== station && !todayIds.has(s.id))
      .map((s): MoveTarget => ({ id: s.id, label: s.label, limited: false }))
  })()

  const noTargets = !targetsLoading && todayTargets.length === 0

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next)
          if (!next) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.moveTitle}</DialogTitle>
            <DialogDescription dir="auto">{t.moveDescription(name)}</DialogDescription>
          </DialogHeader>

          {targetsLoading && <p className="text-sm text-muted-foreground">{t.loading}</p>}

          {noTargets && <p className="text-sm text-muted-foreground">{t.noTargets}</p>}

          {/* امروز */}
          {todayTargets.length > 0 && (
            <div className="flex flex-col gap-1">
              {todayTargets.map((tgt) => (
                <TargetRow
                  key={tgt.id}
                  target={tgt}
                  selected={selected === tgt.id}
                  onSelect={() => !tgt.limited && setSelected(tgt.id)}
                />
              ))}
            </div>
          )}

          {/* همه‌ی ایستگاه‌ها — فقط OWNER */}
          {isOwner && ownerExtras.length > 0 && (
            <>
              <Separator />
              <p className="text-xs text-muted-foreground">{t.allStationsLabel}</p>
              <div className="flex flex-col gap-1">
                {ownerExtras.map((tgt) => (
                  <TargetRow
                    key={tgt.id}
                    target={tgt}
                    selected={selected === tgt.id}
                    onSelect={() => setSelected(tgt.id)}
                  />
                ))}
              </div>
            </>
          )}

          {/* سشن مشغول */}
          {busyReason && (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-amber-600">{busyReason}</p>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="wait-for-idle"
                  checked={waitForIdle}
                  onCheckedChange={(v) => setWaitForIdle(v === true)}
                />
                <Label htmlFor="wait-for-idle" dir="auto">
                  {t.waitForIdleLabel}
                </Label>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button
              onClick={() => move()}
              disabled={
                !selected ||
                mutation.isPending ||
                (busyReason !== null && !waitForIdle)
              }
            >
              {mutation.isPending ? t.moving : t.moveButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => !next && setStepUp(null)}
        verbClass={stepUp ?? 'destructive'}
        onUnlocked={() => {
          setStepUp(null)
          move()
        }}
      />
    </>
  )
}

// ─── TargetRow ───────────────────────────────────────────────────────────────

interface TargetRowProps {
  target: MoveTarget
  selected: boolean
  onSelect: () => void
}

function TargetRow({ target, selected, onSelect }: TargetRowProps) {
  const disabled = target.limited
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={[
        'flex items-center justify-between rounded px-3 py-2 text-sm transition-colors text-start',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-accent',
        selected && !disabled ? 'bg-accent font-medium' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      dir="auto"
    >
      <span>{target.label}</span>
      {disabled && (
        <span className="ms-2 text-xs text-muted-foreground">
          {t.limitedBadge}
        </span>
      )}
      {selected && !disabled && (
        <span className="ms-2 text-xs text-primary">✓</span>
      )}
    </button>
  )
}
