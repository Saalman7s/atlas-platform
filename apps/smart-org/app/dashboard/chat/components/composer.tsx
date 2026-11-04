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
import { useEffect, useRef, useState } from 'react'
import { Button, KeenIcon, Textarea } from '@atlas/ui'
import { chatStrings } from '../strings'
import { VoiceInput } from './voice-input'
import { textDir } from '../text-dir'
import { composerKeyAction } from './composer-key'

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
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isTouchDevice = useIsTouchDevice()

  // Grow with the text, up to 45% of the viewport height, then scroll.
  // The cap is computed on each render to follow window resizes naturally.
  useEffect(() => {
    const node = textareaRef.current
    if (!node) return
    const maxH = Math.round(window.innerHeight * MAX_HEIGHT_VH)
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, maxH)}px`
  }, [value])

  const blocked = disabled || busy || uploadBusy
  const canSend = !blocked && (value.trim().length > 0 || attachments.length > 0)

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
    <div className="border-t border-border bg-accent/30 p-3">
      {disabledReason && (
        <p dir="auto" className="mb-2 text-xs leading-6 text-muted-foreground">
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
              <KeenIcon icon="document" className="shrink-0 text-[0.6875rem] text-muted-foreground" />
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
                <KeenIcon icon="cross" className="text-[0.6875rem]" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input row — icons pin to the bottom; textarea grows upward */}
      <div className="flex items-end gap-2">
        {/* Hidden file input — triggered by the paper-clip button */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          aria-hidden="true"
          onChange={handleFileChange}
        />

        {/* Card SMO-M29/4 — attachment button (paper-clip) */}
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
          <KeenIcon icon="paper-clip" />
        </Button>

        {/* Card ۲۰ — mic button */}
        <VoiceInput
          draft={value}
          onChange={onChange}
          textareaRef={textareaRef}
          disabled={blocked}
        />

        <Textarea
          ref={textareaRef}
          dir={value.trim() ? textDir(value) : 'rtl'}
          rows={1}
          value={value}
          disabled={blocked}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={chatStrings.composerPlaceholder}
          className="min-h-9 resize-none overflow-y-auto leading-7"
        />

        <Button variant="mono" size="md" disabled={!canSend} onClick={onSend} className="shrink-0">
          <KeenIcon icon="paper-plane" />
          {uploadBusy ? chatStrings.uploading : busy ? chatStrings.sending : chatStrings.send}
        </Button>
      </div>

      {/* Desktop-only keyboard hint — hidden on touch devices */}
      {!isTouchDevice && (
        <p className="mt-1.5 text-end text-[0.6875rem] text-muted-foreground/60 select-none" aria-hidden="true">
          {chatStrings.composerHintDesktop}
        </p>
      )}
    </div>
  )
}
