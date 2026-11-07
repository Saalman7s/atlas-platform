'use client'

// Card ۲۰ — mic button for the chat composer.
//
// Secure-context gate pattern from:
//   apps/bazaar/components/barcode-scan-dialog.tsx:38-41, :73, :93-97
// Button shape from:
//   vendor/metronic/…/chat-sheet.tsx:313-315  (<Button size="sm" variant="ghost" mode="icon">)
//
// States: idle → recording → transcribing → idle
// 🔴 The transcript is APPENDED to the draft; onSend is NEVER called.
// 🔴 When not a secure context → <input type="file" accept="audio/*" capture> fallback.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, Square, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@atlas/ui'
import { chatStrings } from '../strings'

// ---------- API shape (card ۱۹ GET /api/chat/transcribe) ----------
interface TranscribeConfig {
  enabled: boolean
  maxBytes: number
  maxSeconds: number
  retentionDays: number
}

// ---------- secure-context check (same pattern as bazaar barcode-scan-dialog) ----------
function canUseMediaRecorder(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.isSecureContext &&
    navigator.mediaDevices?.getUserMedia != null &&
    typeof MediaRecorder !== 'undefined'
  )
}

// Preferred mime types, first supported wins.
function pickMime(): string {
  for (const mime of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']) {
    if (MediaRecorder.isTypeSupported(mime)) return mime
  }
  return ''
}

type RecordingState = 'idle' | 'recording' | 'transcribing'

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
  const [config, setConfig] = useState<TranscribeConfig | null>(null)
  const [state, setState] = useState<RecordingState>('idle')
  const [elapsed, setElapsed] = useState(0)

  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const startedAtRef = useRef<number>(0)

  // ---- fetch config on mount ----
  useEffect(() => {
    fetch('/api/chat/transcribe')
      .then((r) => r.json())
      .then((data: TranscribeConfig) => setConfig(data))
      .catch(() => {
        /* config fetch failure → component stays hidden (config null) */
      })
  }, [])

  // ---- cleanup on unmount ----
  useEffect(() => {
    return () => {
      stopTracks()
      clearTimers()
    }
  }, [])

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  function clearTimers() {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current)
      autoStopRef.current = null
    }
  }

  // ---- submit recorded blob ----
  const submitBlob = useCallback(
    async (blob: Blob, durationMs: number) => {
      setState('transcribing')
      const form = new FormData()
      form.append('audio', blob, 'recording')
      form.append('clientDurationMs', String(durationMs))
      try {
        const res = await fetch('/api/chat/transcribe', { method: 'POST', body: form })
        const data = await res.json()
        if (!res.ok) {
          toast.error(data?.message || chatStrings.voiceError)
        } else {
          const text: string = data?.text ?? ''
          if (!text.trim()) {
            toast.error(chatStrings.voiceEmpty)
          } else {
            const next = draft.trim() ? `${draft} ${text}` : text
            onChange(next)
            // Focus the textarea after appending
            setTimeout(() => textareaRef.current?.focus(), 0)
          }
        }
      } catch {
        toast.error(chatStrings.voiceError)
      } finally {
        setState('idle')
        setElapsed(0)
      }
    },
    [draft, onChange, textareaRef],
  )

  // ---- stop recording (shared by button, auto-stop and error) ----
  const stopRecording = useCallback(() => {
    clearTimers()
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    } else {
      // Nothing recorded yet — just reset
      stopTracks()
      setState('idle')
      setElapsed(0)
    }
  }, [])

  // ---- start recording ----
  const startRecording = useCallback(async () => {
    if (!config) return
    chunksRef.current = []

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (err) {
      const denied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      toast.error(denied ? chatStrings.voicePermissionDenied : chatStrings.voiceError)
      return
    }

    streamRef.current = stream
    const mime = pickMime()
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
    recorderRef.current = recorder

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }

    recorder.onstop = () => {
      stopTracks()
      const blob = new Blob(chunksRef.current, { type: mime || 'audio/webm' })
      const durationMs = Date.now() - startedAtRef.current
      chunksRef.current = []
      recorderRef.current = null
      submitBlob(blob, durationMs)
    }

    recorder.onerror = () => {
      stopTracks()
      clearTimers()
      recorderRef.current = null
      chunksRef.current = []
      setState('idle')
      setElapsed(0)
      toast.error(chatStrings.voiceError)
    }

    recorder.start()
    startedAtRef.current = Date.now()
    setState('recording')
    setElapsed(0)

    // Elapsed timer
    timerRef.current = setInterval(() => {
      setElapsed((s) => s + 1)
    }, 1000)

    // Auto-stop at maxSeconds
    autoStopRef.current = setTimeout(
      () => {
        stopRecording()
      },
      config.maxSeconds * 1000,
    )
  }, [config, stopRecording, submitBlob])

  // ---- file-input fallback (insecure context) ----
  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      // Reset so the same file can be picked again if needed
      e.target.value = ''
      setState('transcribing')
      const form = new FormData()
      form.append('audio', file)
      form.append('clientDurationMs', '0')
      try {
        const res = await fetch('/api/chat/transcribe', { method: 'POST', body: form })
        const data = await res.json()
        if (!res.ok) {
          toast.error(data?.message || chatStrings.voiceError)
        } else {
          const text: string = data?.text ?? ''
          if (!text.trim()) {
            toast.error(chatStrings.voiceEmpty)
          } else {
            const next = draft.trim() ? `${draft} ${text}` : text
            onChange(next)
            setTimeout(() => textareaRef.current?.focus(), 0)
          }
        }
      } catch {
        toast.error(chatStrings.voiceError)
      } finally {
        setState('idle')
      }
    },
    [draft, onChange, textareaRef],
  )

  // ---- render guards ----
  // config null = still loading or fetch failed → show nothing
  if (!config) return null
  // enabled:false → show nothing (not a disabled button)
  if (!config.enabled) return null

  const secure = canUseMediaRecorder()
  const isTranscribing = state === 'transcribing'
  const isRecording = state === 'recording'
  const buttonDisabled = disabled || isTranscribing

  const retentionNote = chatStrings.voiceRetentionNote.replace(
    '{retentionDays}',
    String(config.retentionDays),
  )

  if (!secure) {
    // Insecure-context fallback: a mic-icon button that opens a file picker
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
          title={chatStrings.voiceMicTitle}
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0"
        >
          {isTranscribing ? (
            <LoaderCircle className="size-4! animate-spin" />
          ) : (
            <Mic className="size-4!" />
          )}
        </Button>
        <span className="sr-only text-xs text-muted-foreground">{chatStrings.voiceInsecureHint}</span>
      </>
    )
  }

  return (
    <div className="relative flex items-center">
      {isRecording && (
        <span
          aria-live="polite"
          // Card SMO-M31/12b: the mic now lives inside the input box, so this
          // note floats over the textarea text — give it a solid chip
          // background so it stays readable.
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
        title={chatStrings.voiceMicTitle}
        onClick={isRecording ? stopRecording : startRecording}
        className="shrink-0"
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
          {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}
        </span>
      )}
    </div>
  )
}
