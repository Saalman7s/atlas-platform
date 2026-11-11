'use client'

// src/client/use-mic-recorder.ts — one hook, two modes.
//
// Clip mode is the exact MediaRecorder behaviour smart-org's chat composer
// shipped (card ۲۰): secure-context gate, `MediaRecorder` with a mime
// preference list, elapsed timer, auto-stop at `maxSeconds`, and a
// `<input type=file accept=audio/* capture>` fallback for insecure
// contexts (plain HTTP origins the panel is sometimes opened from on LAN).
//
// Streaming mode is new: an `AudioWorkletNode` (no deprecated
// `ScriptProcessorNode`) forwards raw Float32 frames to the main thread,
// which accumulates them until `chunkSeconds` of audio is buffered, then
// resamples to mono 16 kHz s16le via `floatToS16lePcm16k` and hands the
// bytes to `onChunk`. The worklet's processor is registered from an
// in-memory Blob URL — no separate static asset needs copying into every
// consuming app's `public/`.
import { useCallback, useEffect, useRef, useState } from 'react'
import { floatToS16lePcm16k } from './downsample'

// Only the recording mechanics live here — "transcribing" (the async
// upload the `onClip`/`onChunk` callback triggers) is the caller's own
// state, layered on top (see `<DictationButton>`), because only the
// caller knows when that network call finishes.
export type MicRecorderState = 'idle' | 'recording'

export interface ClipRecorderOptions {
  mode?: 'clip'
  /** Auto-stop after this many seconds. */
  maxSeconds: number
  /** Preference-ordered MIME types; first one `MediaRecorder.isTypeSupported` accepts wins. */
  mimeTypes?: string[]
  onClip: (blob: Blob, durationMs: number) => void
  onError?: (error: unknown) => void
}

export interface StreamingRecorderOptions {
  mode: 'streaming'
  /** Size of each delivered chunk, in seconds of audio. */
  chunkSeconds: number
  /**
   * Where the audio comes from (SMO-M49 card 5, PLAN §۱ "منبع صدا"):
   * - `'mic'` (default) — `getUserMedia`, the in-person case.
   * - `'tab'` — `getDisplayMedia` with audio, for an online meeting/class
   *   played in another browser tab. Desktop Chrome/Edge only; call
   *   `canCaptureTabAudio()` before offering it. The video track the
   *   picker insists on is kept (stopping it ends the share in Chrome) but
   *   never read — only the audio track reaches the worklet.
   */
  source?: 'mic' | 'tab'
  onChunk: (pcm: Uint8Array, meta: { sampleRate: number; durationMs: number }) => void
  onError?: (error: unknown) => void
  /**
   * Fired when the captured source disappears on its own — the user
   * pressing Chrome's own "Stop sharing", or the mic being unplugged. The
   * recorder is NOT torn down automatically (the caller may still want to
   * flush a last chunk and call `live/stop` itself); it is the caller's cue
   * to call `stop()`.
   */
  onSourceEnded?: () => void
  /**
   * Called once, immediately after the `MediaStream` is acquired (before
   * the AudioWorklet is created). Callers that want to open a second
   * `MediaRecorder` over the same stream — e.g. the archive leg in
   * `use-live-recorder` — receive the stream here so they never need to
   * call `getUserMedia`/`getDisplayMedia` a second time (§۲ "دو جریان از
   * یک میکروفون"). Optional: existing callers (`<DictationButton>`, chat
   * composer) are unaffected.
   */
  onStream?: (stream: MediaStream) => void
}

export type UseMicRecorderOptions = ClipRecorderOptions | StreamingRecorderOptions

export interface UseMicRecorderResult {
  state: MicRecorderState
  elapsedSeconds: number
  /** `false` on an insecure (non-HTTPS, non-localhost) origin — no
   * `getUserMedia`/`MediaRecorder`/AudioWorklet there. Render the
   * file-input fallback and call `handleFileSelected` instead of `start`. */
  secure: boolean
  start: () => Promise<void>
  stop: () => void
  /** Clip-mode fallback for insecure contexts: treat a picked file exactly
   * like a finished recording (duration unknown → `0`). */
  handleFileSelected: (file: File) => void
}

/** Same secure-context + API-presence check the chat composer used
 * (pattern from apps/bazaar/components/barcode-scan-dialog.tsx). */
export function canUseMicRecorder(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.isSecureContext &&
    navigator.mediaDevices?.getUserMedia != null &&
    typeof MediaRecorder !== 'undefined'
  )
}

/**
 * `true` only where tab/system audio capture can actually work: a secure
 * context with `getDisplayMedia`, and not a touch-primary device (iOS/
 * Android Chrome expose `getDisplayMedia` but reject an `audio: true`
 * request, so offering the option there would be a dead end). Used to
 * decide whether to SHOW a "tab audio" source choice at all.
 */
export function canCaptureTabAudio(): boolean {
  if (typeof window === 'undefined') return false
  if (!window.isSecureContext) return false
  if (typeof navigator.mediaDevices?.getDisplayMedia !== 'function') return false
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false
  return !coarsePointer
}

function pickMime(candidates: string[]): string {
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) return mime
  }
  return ''
}

const DEFAULT_CLIP_MIME_TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']

// Audio-worklet processor source, registered from a Blob URL at start()
// time — forwards every rendered block of Float32 samples to the main
// thread untouched; all resampling/encoding happens there (simpler
// processor = less that can go wrong inside the audio render thread).
const WORKLET_SOURCE = `
class VoiceForwarderProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0] && inputs[0][0]
    if (channel && channel.length > 0) {
      this.port.postMessage(channel.slice())
    }
    return true
  }
}
registerProcessor('voice-forwarder', VoiceForwarderProcessor)
`

export function useMicRecorder(options: UseMicRecorderOptions): UseMicRecorderResult {
  const mode = options.mode ?? 'clip'
  const [state, setState] = useState<MicRecorderState>('idle')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startedAtRef = useRef(0)

  // clip-mode refs
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // streaming-mode refs
  const audioContextRef = useRef<AudioContext | null>(null)
  const workletNodeRef = useRef<AudioWorkletNode | null>(null)
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const pendingSamplesRef = useRef<Float32Array[]>([])
  const pendingSampleCountRef = useRef(0)

  const optionsRef = useRef(options)
  optionsRef.current = options

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current)
      autoStopRef.current = null
    }
  }, [])

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const teardownStreaming = useCallback(() => {
    workletNodeRef.current?.disconnect()
    workletNodeRef.current = null
    sourceNodeRef.current?.disconnect()
    sourceNodeRef.current = null
    void audioContextRef.current?.close().catch(() => {})
    audioContextRef.current = null
    pendingSamplesRef.current = []
    pendingSampleCountRef.current = 0
  }, [])

  useEffect(() => {
    return () => {
      stopTracks()
      clearTimers()
      teardownStreaming()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flushStreamingChunk = useCallback((sampleRate: number) => {
    const opts = optionsRef.current
    if (opts.mode !== 'streaming') return
    const total = pendingSampleCountRef.current
    if (total === 0) return
    const merged = new Float32Array(total)
    let offset = 0
    for (const part of pendingSamplesRef.current) {
      merged.set(part, offset)
      offset += part.length
    }
    pendingSamplesRef.current = []
    pendingSampleCountRef.current = 0
    try {
      const pcm = floatToS16lePcm16k(merged, sampleRate)
      const durationMs = Math.round((total / sampleRate) * 1000)
      opts.onChunk(pcm, { sampleRate: 16000, durationMs })
    } catch (error) {
      opts.onError?.(error)
    }
  }, [])

  // Minimum tail worth sending when the caller stops mid-window: below a
  // second the transcriber has nothing useful to decode and the chunk only
  // costs a round trip.
  const MIN_TAIL_SECONDS = 1

  const stop = useCallback(() => {
    clearTimers()
    if (mode === 'streaming') {
      // Flush the partial window BEFORE teardown — otherwise the last up-to
      // `chunkSeconds` of audio (the final sentence of a meeting, typically)
      // would be dropped on the floor by `teardownStreaming`.
      const sampleRate = audioContextRef.current?.sampleRate
      if (sampleRate && pendingSampleCountRef.current >= sampleRate * MIN_TAIL_SECONDS) {
        flushStreamingChunk(sampleRate)
      }
      teardownStreaming()
      stopTracks()
      setState('idle')
      setElapsedSeconds(0)
      return
    }
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    } else {
      stopTracks()
      setState('idle')
      setElapsedSeconds(0)
    }
  }, [mode, clearTimers, stopTracks, teardownStreaming, flushStreamingChunk])

  const startClip = useCallback(async () => {
    const opts = optionsRef.current
    if (opts.mode === 'streaming') return
    chunksRef.current = []

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (error) {
      opts.onError?.(error)
      return
    }
    streamRef.current = stream

    const mime = pickMime(opts.mimeTypes ?? DEFAULT_CLIP_MIME_TYPES)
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
      setState('idle')
      setElapsedSeconds(0)
      const current = optionsRef.current
      if (current.mode !== 'streaming') current.onClip(blob, durationMs)
    }
    recorder.onerror = (event) => {
      stopTracks()
      clearTimers()
      recorderRef.current = null
      chunksRef.current = []
      setState('idle')
      setElapsedSeconds(0)
      opts.onError?.(event)
    }

    recorder.start()
    startedAtRef.current = Date.now()
    setState('recording')
    setElapsedSeconds(0)

    timerRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000)
    autoStopRef.current = setTimeout(() => stop(), opts.maxSeconds * 1000)
  }, [stop, stopTracks, clearTimers])

  const startStreaming = useCallback(async () => {
    const opts = optionsRef.current
    if (opts.mode !== 'streaming') return

    let stream: MediaStream
    try {
      if (opts.source === 'tab') {
        // Chrome requires `video` here — an audio-only getDisplayMedia call
        // is rejected. The track is kept alive (stopping it ends the share)
        // and simply never connected to anything.
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        if (stream.getAudioTracks().length === 0) {
          stream.getTracks().forEach((t) => t.stop())
          throw new DOMException('The selected tab/window was shared without audio.', 'NotFoundError')
        }
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      }
    } catch (error) {
      opts.onError?.(error)
      return
    }
    streamRef.current = stream

    // Notify the caller as soon as the stream is known — before the
    // AudioWorklet is created so it can open a MediaRecorder over the
    // same track without a second permission prompt (§۲, card 6d).
    opts.onStream?.(stream)

    // The user can revoke the source from outside this UI (Chrome's own
    // "Stop sharing" bar, unplugging the mic) — without this the loop would
    // keep posting silence until someone noticed.
    const audioTrack = stream.getAudioTracks()[0]
    if (audioTrack) {
      audioTrack.addEventListener('ended', () => {
        const current = optionsRef.current
        if (current.mode === 'streaming') current.onSourceEnded?.()
      })
    }

    try {
      const AudioContextCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioContextCtor) throw new Error('AudioContext is not available in this browser.')
      const audioContext = new AudioContextCtor()
      audioContextRef.current = audioContext

      const blobUrl = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: 'application/javascript' }))
      try {
        await audioContext.audioWorklet.addModule(blobUrl)
      } finally {
        URL.revokeObjectURL(blobUrl)
      }

      const sourceNode = audioContext.createMediaStreamSource(stream)
      sourceNodeRef.current = sourceNode
      const workletNode = new AudioWorkletNode(audioContext, 'voice-forwarder')
      workletNodeRef.current = workletNode

      const chunkSamples = Math.max(1, Math.round(opts.chunkSeconds * audioContext.sampleRate))
      workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
        pendingSamplesRef.current.push(event.data)
        pendingSampleCountRef.current += event.data.length
        if (pendingSampleCountRef.current >= chunkSamples) {
          flushStreamingChunk(audioContext.sampleRate)
        }
      }

      sourceNode.connect(workletNode)
      // Worklet output is not meant to be heard — connect to a muted
      // destination-free graph by simply not connecting onward; Chrome
      // still requires the node be part of a graph that's pulled, so we
      // connect to the context's destination through a zero-gain node.
      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      workletNode.connect(silentGain)
      silentGain.connect(audioContext.destination)

      startedAtRef.current = Date.now()
      setState('recording')
      setElapsedSeconds(0)
      timerRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000)
    } catch (error) {
      teardownStreaming()
      stopTracks()
      opts.onError?.(error)
    }
  }, [flushStreamingChunk, stopTracks, teardownStreaming])

  const start = useCallback(async () => {
    if (mode === 'streaming') {
      await startStreaming()
    } else {
      await startClip()
    }
  }, [mode, startStreaming, startClip])

  const handleFileSelected = useCallback((file: File) => {
    const opts = optionsRef.current
    if (opts.mode === 'streaming') return
    opts.onClip(file, 0)
  }, [])

  return {
    state,
    elapsedSeconds,
    secure: canUseMicRecorder(),
    start,
    stop,
    handleFileSelected,
  }
}
