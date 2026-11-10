'use client'

// Card ۲۰ / SMO-M49 card 3 — mic button for the chat composer.
//
// Logic itself moved into `@atlas/voice/client`'s `<DictationButton>` so any
// panel input can reuse it (card SMO-M49 card 3); this file is now only the
// chat-specific wiring: `/api/chat/transcribe` as `transcribeUrl`, this
// app's own Persian strings (`chatStrings`, same wording as the package's
// own defaults), and the "append to draft, focus the textarea, never send"
// behaviour card ۲۰ specified — `onText`/`onError` decide that, not the
// package.
import { useCallback } from 'react'
import { toast } from 'sonner'
import { DictationButton } from '@atlas/voice/client'
import { chatStrings } from '../strings'

export interface VoiceInputProps {
  /** Appended (with a space separator if non-empty) to this when a transcript arrives. */
  draft: string
  onChange: (value: string) => void
  /** The textarea to focus after appending. */
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  /** Disables the button while a reply is streaming or the form is read-only. */
  disabled: boolean
}

export function VoiceInput({ draft, onChange, textareaRef, disabled }: VoiceInputProps) {
  const handleText = useCallback(
    (text: string) => {
      const next = draft.trim() ? `${draft} ${text}` : text
      onChange(next)
      setTimeout(() => textareaRef.current?.focus(), 0)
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
      transcribeUrl="/api/chat/transcribe"
      disabled={disabled}
      strings={{
        micTitle: chatStrings.voiceMicTitle,
        empty: chatStrings.voiceEmpty,
        error: chatStrings.voiceError,
        permissionDenied: chatStrings.voicePermissionDenied,
        retentionNote: chatStrings.voiceRetentionNote,
        insecureHint: chatStrings.voiceInsecureHint,
      }}
    />
  )
}
