'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx
// (`SheetFooter`'s input row). Differences: a `Textarea` that grows instead of
// a single-line `Input` (Saeed writes multi-line Persian prompts), Enter to
// send / Shift+Enter for a new line, and the upstream avatar + upload button
// are commented out rather than deleted — there is no attachment route yet.
import { useEffect, useRef } from 'react'
import { Button, KeenIcon, Textarea } from '@atlas/ui'
import { chatStrings } from '../strings'
import { VoiceInput } from './voice-input'

export interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  /** true while a reply is streaming — the composer is disabled until `done`. */
  busy: boolean
  disabled: boolean
  disabledReason?: string | null
}

const MAX_HEIGHT_PX = 160

export function Composer({ value, onChange, onSend, busy, disabled, disabledReason }: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Grow with the text, up to a cap, then scroll — Desktop-like, and it
  // keeps the thread visible on a 375 px screen.
  useEffect(() => {
    const node = textareaRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, MAX_HEIGHT_PX)}px`
  }, [value])

  const blocked = disabled || busy
  const canSend = !blocked && value.trim().length > 0

  return (
    <div className="border-t border-border bg-accent/30 p-3">
      {disabledReason && (
        <p dir="auto" className="mb-2 text-xs leading-6 text-muted-foreground">
          {disabledReason}
        </p>
      )}
      <div className="flex items-end gap-2">
        {/* TODO (Metronic): the sender's avatar and the upload button — no
            attachment route exists yet. */}
        {/* Card ۲۰ — mic button; the TODO above is the AVATAR + UPLOAD slot,
            this mic takes the "upload" icon's place in the Metronic row. */}
        <VoiceInput
          draft={value}
          onChange={onChange}
          textareaRef={textareaRef}
          disabled={blocked}
        />
        <Textarea
          ref={textareaRef}
          dir="auto"
          rows={1}
          value={value}
          disabled={blocked}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (canSend) onSend()
            }
          }}
          placeholder={chatStrings.composerPlaceholder}
          className="max-h-40 min-h-9 resize-none leading-7"
        />
        <Button variant="mono" size="md" disabled={!canSend} onClick={onSend} className="shrink-0">
          <KeenIcon icon="paper-plane" />
          {busy ? chatStrings.sending : chatStrings.send}
        </Button>
      </div>
    </div>
  )
}
