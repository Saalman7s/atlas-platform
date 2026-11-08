'use client'

// session-actions.tsx — کارت SMO-M31/11d.
//
// ردیف اقدام‌های سشن (Wake · ConnBadge · منوی «…» با Stop) به‌عنوان
// کامپوننت مستقل. سه حالت استفاده:
//   ۱. دسکتاپ/تبلت + side panel باز: variant='panel' داخل WorkspaceSidePanel
//   ۲. دسکتاپ/تبلت + side panel بسته: variant='full' بالای گفتگو در session-chat.tsx
//   ۳. موبایل: variant='compact' بالای گفتگو در session-chat.tsx (منوی «…»)
//
// تمام state دیالوگ‌ها (stop/wake) داخل این کامپوننت است.
//
// SMO-M36/B — full و compact دیگر ردیف جدا نمی‌گیرند: اگر جای اقدام‌ها
// (`useChatToolbarSlot` در `chat-toolbar.tsx`) سوار باشد، دکمه‌ها با portal
// به همان نوار عنوان (دسکتاپ) یا هدر Layout 4 (موبایل) می‌روند و یک ردیف
// ارتفاع آزاد می‌شود. نبودِ slot ⇒ همان ردیف قبلی. `panel` هیچ‌وقت portal
// نمی‌شود (داخل کارت ستون کناری است). دیالوگ‌ها بیرون از portal می‌مانند.
//
// SMO-M36/D2 (سعید ۰۸/۱۸): «جانشین» و «۲۰ پیام آخر گفتگو» حذف شدند (API ی
// کنسول دست نخورد). دکمه‌ی «توقف» جدا هم حذف شد — توقف کارِ جاری حالا در
// دکمه‌ی ارسال composer است (`/interrupt`). «توقف سشن» (StopDialog، پایان
// کل سشن — کاری متفاوت از interrupt) از دست نرفته: در منوی «…» ماند، همان
// منویی که موبایل از قبل داشت.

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
import { consoleActionStrings, moveDialogStrings } from '../../console/_actions/strings'
import { StopDialog } from '../../console/_actions/stop-dialog'
import { WakeDialog } from '../../console/_actions/wake-dialog'
import { MoveDialog } from '../../console/_actions/move-dialog'
import { shortenCwd } from '../../console/types'
import type { ConsoleSessionRow } from '../../console/types'
import { useChatToolbarSlot } from './chat-toolbar'

/** اتصال SSE به سشن — همان شکل ConnBadge در session-chat.tsx. */
export type ConnStatus = 'connecting' | 'live' | 'disconnected' | 'closed-done' | 'closed-stopped' | 'error'

// SMO-M36/F: a healthy or silently-reconnecting stream gets no badge — only a
// real outage (`disconnected` = several failed attempts in a row), an error,
// or a stopped session is worth the space.
function ConnBadge({ status }: { status: ConnStatus }) {
  switch (status) {
    case 'connecting':
    case 'live':
    case 'closed-done':
      return null
    case 'disconnected':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {consoleStrings.timelineDisconnected}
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
  /** آیا کاربر نقش OWNER دارد — در MoveDialog «همه‌ی ایستگاه‌ها» را می‌بیند. */
  isOwner?: boolean
}

export function SessionActions({
  row,
  onBack,
  onSessionMutated,
  connStatus,
  variant = 'full',
  showInfo = true,
  isOwner,
}: SessionActionsProps) {
  const [stopOpen, setStopOpen] = useState(false)
  const [wakeOpen, setWakeOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const slot = useChatToolbarSlot()

  const station = row.station
  // row.id اختیاری است در تایپ — در عمل همیشه موجود است وقتی SessionActions رندر می‌شود.
  const shortId = row.id ?? ''
  const instance = row.instance
  const isStopDisabled = row.state === 'stopped' || !row.id
  const sessionClass = classifySession(row)
  const canWake = sessionClass !== 'active' && !row.pid
  // «انتقال» دکمه: هر وقت row.id وجود دارد (سشن متوقف هم قابل انتقال است — card m8 must:)
  const canMove = !!row.id

  // ─── دیالوگ‌ها ─────────────────────────────────────────────────────────────
  const dialogs = (
    <>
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
      {canMove && (
        <MoveDialog
          open={moveOpen}
          onOpenChange={(next) => {
            setMoveOpen(next)
            if (!next) onSessionMutated?.()
          }}
          station={station}
          short={shortId}
          name={row.name ?? row.sessionId ?? shortId}
          instance={instance}
          onSessionMutated={onSessionMutated}
          isOwner={isOwner}
        />
      )}
    </>
  )

  // ─── منوی «…» — توقف سشن (+ بیدار کردن / انتقال در موبایل) ─────────────────
  const moreMenu = (withWake: boolean) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm" aria-label="اقدام‌ها">
          <MoreVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canMove && (
          <DropdownMenuItem onClick={() => setMoveOpen(true)}>
            {moveDialogStrings.actionMove}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          disabled={isStopDisabled}
          onClick={() => setStopOpen(true)}
        >
          {consoleStrings.actionStop}
        </DropdownMenuItem>
        {withWake && canWake && (
          <DropdownMenuItem onClick={() => setWakeOpen(true)}>
            {consoleActionStrings.actionWake}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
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
          {moreMenu(true)}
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
      // SMO-M36/F: در CardFooter ی کارت «محیط» — «توقف» دکمه‌ی خودش است، نه منو.
      <div className="flex w-full flex-wrap items-center gap-2" data-slot="session-actions-panel">
        {canWake && (
          <Button size="sm" variant="outline" onClick={() => setWakeOpen(true)}>
            {consoleActionStrings.actionWake}
          </Button>
        )}
        {canMove && (
          <Button size="sm" variant="outline" onClick={() => setMoveOpen(true)}>
            {moveDialogStrings.actionMove}
          </Button>
        )}
        {connStatus && <ConnBadge status={connStatus} />}
        <Button
          size="sm"
          variant="outline"
          className="ms-auto text-destructive"
          disabled={isStopDisabled}
          onClick={() => setStopOpen(true)}
        >
          {consoleStrings.actionStop}
        </Button>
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
      {canWake && (
        <Button size="sm" variant="outline" onClick={() => setWakeOpen(true)}>
          {consoleActionStrings.actionWake}
        </Button>
      )}
      {canMove && (
        <Button size="sm" variant="outline" onClick={() => setMoveOpen(true)}>
          {moveDialogStrings.actionMove}
        </Button>
      )}
      <div className={slot ? 'flex items-center gap-2' : 'ms-auto flex items-center gap-2'}>
        {showInfo && (
          <p dir="rtl" className="hidden sm:block text-xs text-muted-foreground">
            {row.station} · {stateLabelFa(row.state)} · {relativeTimeFa(row.startedAt)}
          </p>
        )}
        {connStatus && <ConnBadge status={connStatus} />}
        {moreMenu(false)}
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
