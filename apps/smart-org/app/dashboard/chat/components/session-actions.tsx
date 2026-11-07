'use client'

// session-actions.tsx — کارت SMO-M31/11d.
//
// ردیف اقدام‌های سشن (Stop · Successor · Wake · Transcript · ConnBadge) به‌عنوان
// کامپوننت مستقل. سه حالت استفاده:
//   ۱. دسکتاپ/تبلت + side panel باز: variant='panel' داخل WorkspaceSidePanel
//   ۲. دسکتاپ/تبلت + side panel بسته: variant='full' بالای گفتگو در session-chat.tsx
//   ۳. موبایل: variant='compact' بالای گفتگو در session-chat.tsx (منوی «…»)
//
// تمام state دیالوگ‌ها (stop/successor/wake/transcript) داخل این کامپوننت است.
//
// SMO-M36/B — full و compact دیگر ردیف جدا نمی‌گیرند: اگر جای اقدام‌ها
// (`useChatToolbarSlot` در `chat-toolbar.tsx`) سوار باشد، دکمه‌ها با portal
// به همان نوار عنوان (دسکتاپ) یا هدر Layout 4 (موبایل) می‌روند و یک ردیف
// ارتفاع آزاد می‌شود. نبودِ slot ⇒ همان ردیف قبلی. `panel` هیچ‌وقت portal
// نمی‌شود (داخل کارت ستون کناری است). دیالوگ‌ها بیرون از portal می‌مانند.

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical } from 'lucide-react'
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui'
import { classifySession } from '../../console/components/session-classify'
import { consoleStrings, stateLabelFa, relativeTimeFa } from '../../console/strings'
import { consoleActionStrings } from '../../console/_actions/strings'
import { TranscriptDialog } from '../../console/components/transcript-dialog'
import { StopDialog } from '../../console/_actions/stop-dialog'
import { SuccessorDialog } from '../../console/_actions/successor-dialog'
import { WakeDialog } from '../../console/_actions/wake-dialog'
import { shortenCwd } from '../../console/types'
import type { ConsoleSessionRow } from '../../console/types'
import { useChatToolbarSlot } from './chat-toolbar'

/** اتصال SSE به سشن — همان شکل ConnBadge در session-chat.tsx. */
export type ConnStatus = 'connecting' | 'live' | 'disconnected' | 'closed-done' | 'closed-stopped' | 'error'

const TRANSCRIPT_TAIL = 20

function extractChainCode(name: string | undefined): string {
  if (!name) return ''
  const match = /\(([A-Z][A-Z0-9_-]*)-M\d+\)\s*$/.exec(name)
  return match?.[1] ?? ''
}

function ConnBadge({ status }: { status: ConnStatus }) {
  switch (status) {
    case 'connecting':
      return (
        <Badge variant="secondary" appearance="light" size="sm">
          {consoleStrings.timelineConnecting}
        </Badge>
      )
    case 'live':
      return (
        <Badge variant="success" appearance="light" size="sm">
          زنده
        </Badge>
      )
    case 'disconnected':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {consoleStrings.timelineDisconnected}
        </Badge>
      )
    case 'closed-done':
      return (
        <Badge variant="outline" appearance="light" size="sm">
          {consoleStrings.timelineClosedDone}
        </Badge>
      )
    case 'closed-stopped':
      return (
        <Badge variant="outline" appearance="light" size="sm">
          {consoleStrings.timelineClosedStopped}
        </Badge>
      )
    case 'error':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {consoleStrings.genericError}
        </Badge>
      )
    default:
      return null
  }
}

export interface SessionActionsProps {
  row: ConsoleSessionRow
  /** موبایل: دکمه‌ی برگشت به فهرست — اگر داده نشود نشان داده نمی‌شود. */
  onBack?: () => void
  /** بعد از موفقیت عملیات‌های write، والد را آگاه می‌کند (ریل را refresh می‌کند). */
  onSessionMutated?: () => void
  /** وضعیت اتصال SSE — برای نشان ConnBadge. */
  connStatus?: ConnStatus
  /**
   * full (پیش‌فرض): نوار افقی کامل با border-b؛ همه‌ی دکمه‌ها دیده می‌شوند.
   * compact: نوار موبایل — Back + ConnBadge + منوی «…».
   * panel: بدون border-b، برای جاسازی داخل Card در ستون کناری.
   */
  variant?: 'full' | 'compact' | 'panel'
  /**
   * full/compact variant فقط: آیا اطلاعات station·state·time نمایش داده شود.
   * پیش‌فرض true. در side-panel false پاس بده تا با کارت «محیط» تکرار نشود.
   */
  showInfo?: boolean
}

export function SessionActions({
  row,
  onBack,
  onSessionMutated,
  connStatus,
  variant = 'full',
  showInfo = true,
}: SessionActionsProps) {
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  const [stopOpen, setStopOpen] = useState(false)
  const [successorOpen, setSuccessorOpen] = useState(false)
  const [wakeOpen, setWakeOpen] = useState(false)
  const slot = useChatToolbarSlot()

  const station = row.station
  // row.id اختیاری است در تایپ — در عمل همیشه موجود است وقتی SessionActions رندر می‌شود.
  const shortId = row.id ?? ''
  const instance = row.instance
  const isStopDisabled = row.state === 'stopped' || !row.id
  const chainCode = extractChainCode(row.name)
  const sessionClass = classifySession(row)
  const canWake = sessionClass !== 'active' && !row.pid

  // ─── دیالوگ‌ها ─────────────────────────────────────────────────────────────
  const dialogs = (
    <>
      <TranscriptDialog
        open={transcriptOpen}
        onOpenChange={setTranscriptOpen}
        station={station}
        shortId={shortId}
        tail={TRANSCRIPT_TAIL}
        instance={instance}
      />
      <StopDialog
        open={stopOpen}
        onOpenChange={(next) => {
          setStopOpen(next)
          if (!next) onSessionMutated?.()
        }}
        station={station}
        short={shortId}
        name={row.name ?? row.sessionId ?? shortId}
        state={row.state ?? ''}
        instance={instance}
      />
      {chainCode && (
        <SuccessorDialog
          open={successorOpen}
          onOpenChange={(next) => {
            setSuccessorOpen(next)
            if (!next) onSessionMutated?.()
          }}
          defaultCode={chainCode}
          instance={instance}
        />
      )}
      {canWake && (
        <WakeDialog
          open={wakeOpen}
          onOpenChange={(next) => {
            setWakeOpen(next)
            if (!next) onSessionMutated?.()
          }}
          station={station}
          short={shortId}
          name={row.name ?? row.sessionId ?? shortId}
          state={stateLabelFa(row.state)}
          cwd={shortenCwd(row.cwd)}
          instance={instance}
        />
      )}
    </>
  )

  // ─── variant='compact' — موبایل ─────────────────────────────────────────────
  if (variant === 'compact') {
    const compactButtons = (
      <>
        {onBack && (
          <Button
            variant="ghost"
            mode="icon"
            size="sm"
            onClick={onBack}
            aria-label={consoleStrings.backToList}
          >
            <KeenIcon icon="arrow-right" />
          </Button>
        )}
        <div className={slot ? 'flex items-center gap-1' : 'ms-auto flex items-center gap-2'}>
          {connStatus && <ConnBadge status={connStatus} />}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" aria-label="اقدام‌ها">
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={isStopDisabled}
                onClick={() => setStopOpen(true)}
              >
                {consoleStrings.actionStop}
              </DropdownMenuItem>
              {chainCode && (
                <DropdownMenuItem onClick={() => setSuccessorOpen(true)}>
                  {consoleStrings.actionSuccessor}
                </DropdownMenuItem>
              )}
              {canWake && (
                <DropdownMenuItem onClick={() => setWakeOpen(true)}>
                  {consoleActionStrings.actionWake}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => setTranscriptOpen(true)}>
                {consoleStrings.transcriptButton(TRANSCRIPT_TAIL)}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </>
    )
    if (slot) {
      return (
        <>
          {createPortal(compactButtons, slot)}
          {dialogs}
        </>
      )
    }
    return (
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2">
        {compactButtons}
        {dialogs}
      </div>
    )
  }

  // ─── variant='panel' — داخل ستون کناری ─────────────────────────────────────
  // بدون border-b و padding بیرونی — کارت Card والد خودش padding دارد.
  if (variant === 'panel') {
    return (
      <div className="flex flex-wrap items-center gap-2" data-slot="session-actions-panel">
        <Button
          size="sm"
          variant="outline"
          disabled={isStopDisabled}
          onClick={() => setStopOpen(true)}
        >
          {consoleStrings.actionStop}
        </Button>
        {chainCode && (
          <Button size="sm" variant="outline" onClick={() => setSuccessorOpen(true)}>
            {consoleStrings.actionSuccessor}
          </Button>
        )}
        {canWake && (
          <Button size="sm" variant="outline" onClick={() => setWakeOpen(true)}>
            {consoleActionStrings.actionWake}
          </Button>
        )}
        <div className="ms-auto flex items-center gap-2">
          {connStatus && <ConnBadge status={connStatus} />}
          <Button size="sm" variant="outline" onClick={() => setTranscriptOpen(true)}>
            {consoleStrings.transcriptButton(TRANSCRIPT_TAIL)}
          </Button>
        </div>
        {dialogs}
      </div>
    )
  }

  // ─── variant='full' — نوار کامل در بالای گفتگو ──────────────────────────────
  const fullButtons = (
    <>
      {onBack && (
        <Button
          variant="ghost"
          mode="icon"
          size="sm"
          className="md:hidden"
          onClick={onBack}
          aria-label={consoleStrings.backToList}
        >
          <KeenIcon icon="arrow-right" />
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        disabled={isStopDisabled}
        onClick={() => setStopOpen(true)}
      >
        {consoleStrings.actionStop}
      </Button>
      {chainCode && (
        <Button size="sm" variant="outline" onClick={() => setSuccessorOpen(true)}>
          {consoleStrings.actionSuccessor}
        </Button>
      )}
      {canWake && (
        <Button size="sm" variant="outline" onClick={() => setWakeOpen(true)}>
          {consoleActionStrings.actionWake}
        </Button>
      )}
      <div className={slot ? 'flex items-center gap-2' : 'ms-auto flex items-center gap-2'}>
        {showInfo && (
          <p dir="rtl" className="hidden sm:block text-xs text-muted-foreground">
            {row.station} · {stateLabelFa(row.state)} · {relativeTimeFa(row.startedAt)}
          </p>
        )}
        {connStatus && <ConnBadge status={connStatus} />}
        <Button size="sm" variant="outline" onClick={() => setTranscriptOpen(true)}>
          {consoleStrings.transcriptButton(TRANSCRIPT_TAIL)}
        </Button>
      </div>
    </>
  )
  if (slot) {
    return (
      <>
        {createPortal(fullButtons, slot)}
        {dialogs}
      </>
    )
  }
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2">
      {fullButtons}
      {dialogs}
    </div>
  )
}
