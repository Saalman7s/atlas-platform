'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx
// (`SheetFooter`'s input row). Differences: a `Textarea` that grows instead of
// a single-line `Input` (Saeed writes multi-line Persian prompts).
//
// Card SMO-M29/4: attachment button (paper-clip) added; file chips appear
// above the textarea; onAttach / onRemoveAttachment wired to parent.
//
// Card SMO-M31/12: keyboard behaviour rewritten.
//   Desktop — Enter inserts a newline; Ctrl+Enter / Cmd+Enter sends.
//   Mobile/touch (detected via matchMedia pointer:coarse) — Enter always
//   inserts a newline; send is button-only.
//   IME composition (isComposing) blocks all send shortcuts.
//   Textarea auto-grows up to 45 vh of the viewport, then scrolls.
//   A dim desktop-only hint "Ctrl+Enter برای ارسال" is shown below the row.
//   Decision logic lives in composer-key.ts as a pure function (checkable).
//
// Card SMO-M31/12b: layout brought back to the upstream shape.
//   chat-sheet.tsx:299-320 puts the controls *inside* the input box
//   (`absolute` over a full-width `ps-12 pe-24 py-4` Input); layout-37's
//   zero-chat.tsx:183-205 wraps Input + Mic + Send in one bordered box.
//   Because our input is a multi-line Textarea that grows, `absolute`
//   overlays would collide with the text, so the controls sit in a bottom
//   row inside the same bordered box (the Claude composer shape):
//   "+" at the start, mic + send at the end, logical start/end for RTL.
//   The Textarea itself is borderless/transparent inside that box.
//
// Card SMO-M36/B: single row (Saeed 08/17 — the most height for the thread).
//   Source for the shape: vendor/metronic/metronic-tailwind-react-concepts/
//   app/ai/components/chat-starter-input.tsx (9.5.0 AI Chat): one rounded
//   bordered box, borderless `text-sm` input, attach (Paperclip) at the start,
//   primary/secondary send at the end. Upstream puts the controls on a second
//   row under a single-line Input; ours keeps them on the SAME row as the
//   Textarea (`items-end`, so they stay on the last line while the text
//   grows) — that second row is exactly the height this card is buying back.
//   The model dropdown of upstream has no counterpart here; its slot is taken
//   by the wait/urgent send-mode toggle (SMO-M35/B), as before.
//   The desktop keyboard hint no longer costs a line of its own: it moved into
//   the placeholder (and the send button's tooltip), so it shows exactly when
//   the box is empty — the only moment it is useful.
//   Growth cap: 45 % of the viewport, recomputed on window resize too (it was
//   only recomputed on typing, so rotating a phone left a stale cap).
//   Unchanged: composer-key.ts, attachments, VoiceInput, send mode, text
//   direction, disabled/busy/upload states.
//
// Card SMO-M36/D2: no top border (no separator between thread and composer);
// empty box + working session ⇒ the send button is a destructive stop
// (`onStop` = the session's `/interrupt`), replacing the separate stop button.
import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Plus, Square } from 'lucide-react'
import { Button, KeenIcon, Textarea } from '@atlas/ui'
import { chatStrings } from '../strings'
import { VoiceInput } from './voice-input'
import { textDir } from '../text-dir'
import { composerKeyAction } from './composer-key'
import { useSendMode, queuedMessageStrings } from '../queued-message'

/** A File that has been selected but not yet uploaded. */
export interface PendingAttachment {
  /** Stable key for React reconciliation. */
  key: string
  file: File
}

export interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  /** true while a reply is streaming — the composer is disabled until `done`. */
  busy: boolean
  disabled: boolean
  disabledReason?: string | null
  /** Pending files chosen by the user, shown as chips above the input. */
  attachments?: PendingAttachment[]
  /** Called when the user picks one or more files from the file picker. */
  onAttach?: (files: File[]) => void
  /** Called when the user clicks × on a chip (by its key). */
  onRemoveAttachment?: (key: string) => void
  /** true while files are being uploaded (disables send + prevents new picks). */
  uploadBusy?: boolean
  /**
   * Override the default placeholder text. Used by session-chat to surface
   * the session's current status (e.g. "منتظر پیام شما…") when the session
   * is in a waiting/blocked state, without a separate banner.
   */
  placeholder?: string
  /**
   * SMO-M36/D2: the session is working, so an empty composer's send button
   * becomes a red stop button (Claude's composer) that calls `onStop`.
   */
  canStop?: boolean
  onStop?: () => void
  /** true while the stop (interrupt) request is in flight. */
  stopBusy?: boolean
}

/** Fraction of the viewport height used as the textarea's growth cap. */
const MAX_HEIGHT_VH = 0.45

function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Returns true when the primary pointing device is coarse (touch screen).
 * Initialises to false on the server and updates after the first render so
 * hydration is always consistent.
 */
function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    setIsTouch(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsTouch(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return isTouch
}

export function Composer({
  value,
  onChange,
  onSend,
  busy,
  disabled,
  disabledReason,
  attachments = [],
  onAttach,
  onRemoveAttachment,
  uploadBusy = false,
  placeholder,
  canStop = false,
  onStop,
  stopBusy = false,
}: ComposerProps) {
  const [sendMode, setSendMode] = useSendMode()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isTouchDevice = useIsTouchDevice()

  // Grow with the text, up to 45% of the viewport height, then scroll.
  // The cap is computed on each render to follow window resizes naturally.
  useEffect(() => {
    const node = textareaRef.current
    if (!node) return
    const fit = () => {
      const maxH = Math.round(window.innerHeight * MAX_HEIGHT_VH)
      node.style.height = 'auto'
      node.style.height = `${Math.min(node.scrollHeight, maxH)}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [value])

  const blocked = disabled || busy || uploadBusy
  const hasContent = value.trim().length > 0 || attachments.length > 0
  const canSend = !blocked && hasContent
  // Stop replaces send only when there is nothing to send — typing turns the
  // button back into send (the message is queued per the send mode).
  const showStop = canStop && !!onStop && !disabled && !hasContent

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (files.length > 0) onAttach?.(files)
    // Reset so the same file can be re-selected after removal.
    event.target.value = ''
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const action = composerKeyAction(event.key, {
      ctrl: event.ctrlKey,
      meta: event.metaKey,
      isComposing: event.nativeEvent.isComposing,
      isTouchDevice,
    })
    if (action === 'send') {
      event.preventDefault()
      if (canSend) onSend()
    }
    // 'none' → let the browser handle the key (Enter inserts a newline).
  }

  return (
    <div className="bg-accent/30 p-2">
      {disabledReason && (
        <p dir="auto" className="mb-2 text-sm leading-6 text-muted-foreground">
          {disabledReason}
        </p>
      )}

      {/* File chips — shown above the input when files are pending */}
      {attachments.length > 0 && (
        <div
          className="mb-2 flex flex-wrap gap-1.5"
          aria-label={chatStrings.attachedFilesLabel}
        >
          {attachments.map((att) => (
            <div
              key={att.key}
              className="flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs"
            >
              <KeenIcon icon="document" className="shrink-0 text-xs text-muted-foreground" />
              <span className="max-w-[12rem] truncate" title={att.file.name}>{att.file.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {formatAttachmentSize(att.file.size)}
              </span>
              <button
                type="button"
                onClick={() => onRemoveAttachment?.(att.key)}
                aria-label={`${chatStrings.removeAttachment} ${att.file.name}`}
                className="ms-0.5 shrink-0 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
              >
                <KeenIcon icon="cross" className="text-xs" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input box — one bordered row (chat-starter-input.tsx: `rounded-2xl
          border` box). Order in RTL reading: attach · text · mode · mic · send. */}
      <div className="flex items-end gap-1 rounded-2xl border border-input bg-background p-1.5 shadow-xs shadow-black/5 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30 has-[textarea:disabled]:opacity-70">
        {/* Hidden file input — triggered by the attach button */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          aria-hidden="true"
          onChange={handleFileChange}
        />

        {/* Card SMO-M29/4 — attachment button; card 12b: "+" instead of a paper-clip */}
        <div className="flex h-8 shrink-0 items-center">
          <Button
            type="button"
            variant="ghost"
            mode="icon"
            size="sm"
            disabled={blocked}
            onClick={() => fileInputRef.current?.click()}
            aria-label={chatStrings.attachFiles}
            title={chatStrings.attachFiles}
            className="shrink-0"
          >
            <Plus className="size-4!" />
          </Button>
        </div>

        <Textarea
          ref={textareaRef}
          dir={value.trim() ? textDir(value) : 'rtl'}
          rows={1}
          value={value}
          disabled={blocked}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isTouchDevice
              ? (placeholder ?? chatStrings.composerPlaceholder)
              : `${placeholder ?? chatStrings.composerPlaceholder}  (${chatStrings.composerHintDesktop})`
          }
          className="min-h-8 min-w-0 flex-1 resize-none overflow-y-auto rounded-none border-0 bg-transparent px-1 py-1 text-sm leading-6 shadow-none focus-visible:border-0 focus-visible:ring-0 disabled:opacity-100"
        />

        <div className="flex h-8 shrink-0 items-center gap-1">
          {/* SMO-M35/B: Send mode toggle — 'wait' (default) or 'urgent'.
              Stored in localStorage so the choice persists across sessions.
              Idiom: chat-starter-input.tsx model-selector toggle. */}
          <button
            type="button"
            onClick={() => setSendMode(sendMode === 'wait' ? 'urgent' : 'wait')}
            title={sendMode === 'wait' ? queuedMessageStrings.sendModeWaitTitle : queuedMessageStrings.sendModeUrgentTitle}
            aria-label={sendMode === 'wait' ? queuedMessageStrings.sendModeWaitTitle : queuedMessageStrings.sendModeUrgentTitle}
            className={[
              'shrink-0 rounded-lg px-2 py-1 text-xs font-medium transition-colors select-none',
              sendMode === 'urgent'
                ? 'bg-warning/15 text-warning'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
            ].join(' ')}
          >
            {sendMode === 'urgent' ? queuedMessageStrings.sendModeUrgent : queuedMessageStrings.sendModeWait}
          </button>

          {/* Card ۲۰ — mic button */}
          <VoiceInput
            draft={value}
            onChange={onChange}
            textareaRef={textareaRef}
            disabled={blocked}
          />

          {/* chat-starter-input.tsx: primary when there is something to send,
              secondary otherwise; SMO-M36/D2: destructive stop while the
              session works and the box is empty. */}
          {showStop ? (
            <Button
              type="button"
              variant="destructive"
              mode="icon"
              size="sm"
              disabled={stopBusy}
              onClick={onStop}
              aria-label={stopBusy ? chatStrings.stoppingWork : chatStrings.stopWork}
              title={stopBusy ? chatStrings.stoppingWork : chatStrings.stopWork}
              className="size-8 shrink-0 rounded-xl"
            >
              {stopBusy ? (
                <LoaderCircle className="size-4! animate-spin" />
              ) : (
                <Square className="size-3.5! fill-current" />
              )}
            </Button>
          ) : (
          <Button
            type="button"
            variant={canSend ? 'primary' : 'secondary'}
            mode="icon"
            size="sm"
            disabled={!canSend}
            onClick={onSend}
            aria-label={
              uploadBusy ? chatStrings.uploading : busy ? chatStrings.sending : chatStrings.send
            }
            title={
              uploadBusy
                ? chatStrings.uploading
                : busy
                  ? chatStrings.sending
                  : isTouchDevice
                    ? chatStrings.send
                    : `${chatStrings.send} (${chatStrings.composerHintDesktop})`
            }
            className="size-8 shrink-0 rounded-xl"
          >
            {busy || uploadBusy ? (
              <LoaderCircle className="size-4! animate-spin" />
            ) : (
              <KeenIcon icon="paper-plane" />
            )}
          </Button>
          )}
        </div>
      </div>
    </div>
  )
}
