'use client'

// src/client/dictation-button.tsx — the mic button itself, built on
// `useMicRecorder`'s clip mode. Logic moved from smart-org's own
// chat/components/voice-input.tsx (card ۲۰): click → record → POST the
// clip to `transcribeUrl` → append the transcript via `onText` → idle.
// `onText` is called, the field is never submitted — that decision stays
// with the caller (smart-org's composer decides "append to draft").
//
// Button shape from vendor/metronic/…/chat-sheet.tsx:313-315
// (<Button size="sm" variant="ghost" mode="icon">).
import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, Square, LoaderCircle } from 'lucide-react'
import { Button } from '@atlas/ui'
import { useMicRecorder } from './use-mic-recorder'
import { defaultDictationStrings, type DictationStrings } from './strings'

export interface TranscribeConfigResponse {
  enabled: boolean
  maxBytes: number
  maxSeconds: number
  retentionDays: number
}

export interface DictationButtonProps {
  /** Called with the transcript text once a clip comes back transcribed.
   * Never called with an empty/whitespace-only string. */
  onText: (text: string) => void
  /** `GET` returns `TranscribeConfigResponse`; `POST` (multipart, field
   * `audio`, plus `clientDurationMs`) returns `{ text, message? }`. */
  transcribeUrl: string
  disabled?: boolean
  strings?: Partial<DictationStrings>
  className?: string
  /** Called on any error with a Persian message already resolved from the
   * server's `message` field (or the default string). Typical use: a toast. */
  onError?: (message: string) => void
}

export function DictationButton({
  onText,
  transcribeUrl,
  disabled,
  strings: stringsOverride,
  className,
  onError,
}: DictationButtonProps) {
  const strings: DictationStrings = { ...defaultDictationStrings, ...stringsOverride }
  const [config, setConfig] = useState<TranscribeConfigResponse | null>(null)
  const [transcribing, setTranscribing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(transcribeUrl)
      .then((r) => r.json())
      .then((data: TranscribeConfigResponse) => {
        if (!cancelled) setConfig(data)
      })
      .catch(() => {
        /* config fetch failure → component stays hidden (config null) */
      })
    return () => {
      cancelled = true
    }
  }, [transcribeUrl])

  const submitClip = useCallback(
    async (blob: Blob, durationMs: number) => {
      setTranscribing(true)
      try {
        const form = new FormData()
        form.append('audio', blob, 'recording')
        form.append('clientDurationMs', String(durationMs))
        const res = await fetch(transcribeUrl, { method: 'POST', body: form })
        const data = await res.json().catch(() => null)
        if (!res.ok) {
          onError?.(data?.message || strings.error)
          return
        }
        const text: string = data?.text ?? ''
        if (!text.trim()) {
          onError?.(strings.empty)
          return
        }
        onText(text)
      } catch {
        onError?.(strings.error)
      } finally {
        setTranscribing(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transcribeUrl, onText, onError, strings.error, strings.empty],
  )

  const recorder = useMicRecorder({
    mode: 'clip',
    maxSeconds: config?.maxSeconds ?? 90,
    onClip: submitClip,
    onError: (error) => {
      const denied =
        error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')
      onError?.(denied ? strings.permissionDenied : strings.error)
    },
  })

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      e.target.value = ''
      if (!file) return
      void submitClip(file, 0)
    },
    [submitClip],
  )

  // config null = still loading or fetch failed → show nothing
  if (!config) return null
  // enabled:false → show nothing (not a disabled button)
  if (!config.enabled) return null

  const isTranscribing = transcribing
  const isRecording = recorder.state === 'recording'
  const buttonDisabled = disabled || isTranscribing

  const retentionNote = strings.retentionNote.replace('{retentionDays}', String(config.retentionDays))

  if (!recorder.secure) {
    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          capture
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          size="sm"
          variant="ghost"
          mode="icon"
          disabled={buttonDisabled}
          title={strings.micTitle}
          onClick={() => fileInputRef.current?.click()}
          className={className ?? 'shrink-0'}
        >
          {isTranscribing ? <LoaderCircle className="size-4! animate-spin" /> : <Mic className="size-4!" />}
        </Button>
        <span className="sr-only text-xs text-muted-foreground">{strings.insecureHint}</span>
      </>
    )
  }

  return (
    <div className="relative flex items-center">
      {isRecording && (
        <span
          aria-live="polite"
          className="absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-background px-1.5 py-0.5 text-xs text-muted-foreground shadow-sm"
        >
          {retentionNote}
        </span>
      )}
      <Button
        size="sm"
        variant="ghost"
        mode="icon"
        disabled={buttonDisabled}
        title={strings.micTitle}
        onClick={() => (isRecording ? recorder.stop() : void recorder.start())}
        className={className ?? 'shrink-0'}
      >
        {isTranscribing ? (
          <LoaderCircle className="size-4! animate-spin" />
        ) : isRecording ? (
          <Square className="size-4! text-destructive" />
        ) : (
          <Mic className="size-4!" />
        )}
      </Button>
      {isRecording && (
        <span aria-live="polite" className="min-w-[2.5rem] text-xs tabular-nums text-muted-foreground">
          {String(Math.floor(recorder.elapsedSeconds / 60)).padStart(2, '0')}:
          {String(recorder.elapsedSeconds % 60).padStart(2, '0')}
        </span>
      )}
    </div>
  )
}
