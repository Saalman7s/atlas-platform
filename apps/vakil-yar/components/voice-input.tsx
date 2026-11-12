'use client'

// Card VKL-M11/1 — mic button for the assistant composer and voice-note page.
//
// Follows the same pattern as smart-org's
// `app/dashboard/chat/components/voice-input.tsx` (card SMO-M49 card 3):
// thin wiring component on top of `<DictationButton>` from `@atlas/voice/client`.
//
// Why not moved to core: smart-org's VoiceInput imports `chatStrings` from a
// local string file (50+ unrelated keys), and the string values are identical
// to the package defaults anyway — so there is nothing to DRY into core.
// Every app also has a different `transcribeUrl` and different textarea wiring,
// so a core wrapper would have no reusable logic.
//
// Secure path:   getUserMedia → record → POST to transcribeUrl → append text.
// Insecure path: file picker fallback (kept by DictationButton automatically).
import { useCallback } from 'react'
import { toast } from 'sonner'
import { DictationButton } from '@atlas/voice/client'

export interface VoiceInputProps {
  /** Current composer/textarea value — appended to (space-separated) when a transcript arrives. */
  draft: string
  onChange: (value: string) => void
  /** Optional ref to the textarea; focused after each transcript is appended. */
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>
  /** Disables the button while the form is busy or read-only. */
  disabled?: boolean
  /** Override transcription endpoint; defaults to vakil-yar's own route. */
  transcribeUrl?: string
  /** کلاس دکمه (اندازه/گردی) — پیش‌فرض همان DictationButton */
  className?: string
}

export function VoiceInput({
  draft,
  onChange,
  textareaRef,
  disabled,
  transcribeUrl = '/api/voice/transcribe',
  className,
}: VoiceInputProps) {
  const handleText = useCallback(
    (text: string) => {
      const next = draft.trim() ? `${draft} ${text}` : text
      onChange(next)
      if (textareaRef) {
        setTimeout(() => textareaRef.current?.focus(), 0)
      }
    },
    [draft, onChange, textareaRef],
  )

  const handleError = useCallback((message: string) => {
    toast.error(message)
  }, [])

  return (
    <DictationButton
      onText={handleText}
      onError={handleError}
      transcribeUrl={transcribeUrl}
      disabled={disabled}
      className={className}
    />
  )
}
