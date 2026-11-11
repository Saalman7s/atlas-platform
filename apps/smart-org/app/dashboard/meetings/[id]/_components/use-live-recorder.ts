'use client'

// The §۲.۲ loop, browser side — the one place that knows the order of
// operations for a live meeting, kept out of the view components so the
// cards and the transcript column stay dumb.
//
//   live/start  ⇒  useMicRecorder({ mode: 'streaming', chunkSeconds: 10 })
//     onChunk   ⇒  enqueue(seq++)  ⇒  sequential pump ⇒ POST live/chunk?seq=N
//     every 10s ⇒  GET live/suggestions?after=<iso>&afterSeq=<n>
//   live/stop   ⇒  flush tail chunk, drain queue, POST live/stop
//
// Four properties worth stating, because they are the difference between
// this and a naive `fetch` in `onChunk`:
//
// 1. **Sequential.** One upload in flight at a time (`pumpingRef`), so the
//    service's own `seq` ordering is never raced by two parallel POSTs.
// 2. **Bounded queue.** More than `MAX_PENDING` chunks waiting means the
//    uplink is slower than the microphone and waiting will never catch up
//    ⇒ drop everything but the newest and show a «جاافتاده» row for each
//    dropped `seq` (PLAN عیب ۲ ی `live.py`, applied client-side: the server
//    marks gaps for chunks it receives late, this marks the ones that never
//    left the browser).
// 3. **Small retry.** One retry after `RETRY_DELAY_MS` for a network-level
//    failure only. An HTTP answer is never retried — the server already
//    decided (409/413/503), and retrying a 409 just burns the uplink.
// 4. **Nothing unbounded.** No growing arrays, no timers left behind: the
//    cleanup effect clears the poll interval and releases the wake lock.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMicRecorder } from '@atlas/voice/client'
import { FALLBACK_ERRORS, readApiMessage } from '../../_strings'
import type { MeetingDetail, SegmentRow, SuggestionRow } from '../../_types'

/** §۲ «هر ۱۰s یک تکه». */
const CHUNK_SECONDS = 10
/** §۲.۲ «هر ۱۰s همراه تکه‌ی بعد». */
const POLL_MS = 10_000
const MAX_PENDING = 2
const RETRY_DELAY_MS = 1_200
const DRAIN_TIMEOUT_MS = 20_000

// ──────────────────────────────────────────────── archive (card 6, §۲/۲.۲)
//
// A SECOND, independent recording of the same source: `MediaRecorder`
// Opus webm, restarted every `ARCHIVE_PART_SECONDS` so each part is its
// own complete, independently-decodable container (a `timeslice` to
// `MediaRecorder.start()` would NOT give that — every chunk after the
// first lacks its own header, exactly the trap §۲'s own table calls out).
// This archive is for the second (`fa-large`) pass and for a human
// listening back later, never for the live column — a dropped/late part
// here must never slow or block that loop.
//
// 🔴 Deviation from §۲'s literal "two streams from one microphone": that
// implies ONE `getUserMedia`/`getDisplayMedia` call feeding both this
// archive and `@atlas/voice/client`'s own `useMicRecorder` AudioWorklet.
// That package (not owned by this card) does not expose its internal
// `MediaStream`, so this hook opens its OWN, independent capture instead.
// Cost: a second permission grant the very first time (browsers remember
// it after), and two live mic/tab tracks instead of one shared track —
// acceptable here, not worth a cross-card change to a shared package for
// this card alone. A future card can lift `useMicRecorder` to return its
// stream and collapse this back to one capture.
const ARCHIVE_PART_SECONDS = 60
const ARCHIVE_MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm']
const ARCHIVE_DB_NAME = 'smart-org-meeting-archive'
const ARCHIVE_DB_VERSION = 1
const ARCHIVE_STORE = 'pending-parts'
/** How often the drain loop retries whatever is still stuck in IndexedDB
 * while recording is active. Independent of `RETRY_DELAY_MS` (that one is
 * the live-chunk path's single immediate retry) — this one is a steady
 * background heartbeat for a queue that can hold entries for a long time. */
const ARCHIVE_DRAIN_MS = 15_000

interface ArchivePartEntry {
  id?: number
  meetingId: string
  index: number
  blob: Blob
}

function archiveDbSupported(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openArchiveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(ARCHIVE_DB_NAME, ARCHIVE_DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(ARCHIVE_STORE)) {
        db.createObjectStore(ARCHIVE_STORE, { keyPath: 'id', autoIncrement: true })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function queueArchivePart(meetingId: string, index: number, blob: Blob): Promise<void> {
  if (!archiveDbSupported()) return
  try {
    const db = await openArchiveDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ARCHIVE_STORE, 'readwrite')
      tx.objectStore(ARCHIVE_STORE).add({ meetingId, index, blob } satisfies ArchivePartEntry)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // No IndexedDB, quota exceeded, or a mid-upgrade transient failure —
    // this one part is lost. Best-effort, as documented above; the next
    // part 60s later is unaffected.
  }
}

async function listArchiveParts(meetingId: string): Promise<ArchivePartEntry[]> {
  if (!archiveDbSupported()) return []
  try {
    const db = await openArchiveDb()
    return await new Promise<ArchivePartEntry[]>((resolve, reject) => {
      const tx = db.transaction(ARCHIVE_STORE, 'readonly')
      const request = tx.objectStore(ARCHIVE_STORE).getAll()
      request.onsuccess = () => resolve((request.result as ArchivePartEntry[]).filter((e) => e.meetingId === meetingId))
      request.onerror = () => reject(request.error)
    })
  } catch {
    return []
  }
}

async function removeArchivePart(id: number | undefined): Promise<void> {
  if (!archiveDbSupported() || id === undefined) return
  try {
    const db = await openArchiveDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ARCHIVE_STORE, 'readwrite')
      tx.objectStore(ARCHIVE_STORE).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // Worst case this id is retried once more and the server just gets
    // the same part's bytes again (`PUT` to the same key is idempotent).
  }
}

function pickArchiveMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined
  return ARCHIVE_MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m))
}

export type LivePhase = 'idle' | 'starting' | 'recording' | 'stopping' | 'ended'

interface PendingChunk {
  seq: number
  pcm: Uint8Array
}

export interface UseLiveRecorderArgs {
  meeting: MeetingDetail
  initialSegments: SegmentRow[]
  initialSuggestions: SuggestionRow[]
}

export interface UseLiveRecorderResult {
  phase: LivePhase
  segments: SegmentRow[]
  suggestions: SuggestionRow[]
  /** ids the server already had at first paint — these must NOT be typed out. */
  prerenderedSegmentIds: Set<string>
  lagMs: number | null
  elapsedSeconds: number
  error: string | null
  clearError: () => void
  wakeLockSupported: boolean
  wakeLockActive: boolean
  pendingChunks: number
  /** Archive parts that failed their first upload and are waiting in
   * IndexedDB for the drain loop — a small, non-blocking signal only
   * (§۲.۲'s own rule: a failure here must never stop the live loop or
   * show as a hard error). Not yet wired into any view in this card. */
  archivePendingParts: number
  start: () => Promise<void>
  stop: () => Promise<void>
  /** Latest known position in the recording, for `atMs` on a new note. */
  currentMs: number
  setSuggestionState: (id: string, state: 'USED' | 'DISMISSED') => Promise<void>
  addMyNote: (text: string) => Promise<boolean>
}

function sortSegments(rows: SegmentRow[]): SegmentRow[] {
  return [...rows].sort((a, b) => (a.seq === b.seq ? a.startMs - b.startMs : a.seq - b.seq))
}

/** Merge by id — the chunk response and the poll's `afterSeq` backfill can
 * legitimately deliver the same row twice (an upload that answered after a
 * poll had already asked for that seq). */
function mergeSegments(prev: SegmentRow[], incoming: SegmentRow[]): SegmentRow[] {
  if (incoming.length === 0) return prev
  const byId = new Map(prev.map((s) => [s.id, s]))
  for (const row of incoming) byId.set(row.id, row)
  return sortSegments(Array.from(byId.values()))
}

function mergeSuggestions(prev: SuggestionRow[], incoming: SuggestionRow[]): SuggestionRow[] {
  if (incoming.length === 0) return prev
  const byId = new Map(prev.map((s) => [s.id, s]))
  for (const row of incoming) byId.set(row.id, row)
  return Array.from(byId.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function useLiveRecorder({
  meeting,
  initialSegments,
  initialSuggestions,
}: UseLiveRecorderArgs): UseLiveRecorderResult {
  const [phase, setPhase] = useState<LivePhase>(meeting.status === 'LIVE' ? 'idle' : 'ended')
  const [segments, setSegments] = useState<SegmentRow[]>(() => sortSegments(initialSegments))
  const [suggestions, setSuggestions] = useState<SuggestionRow[]>(() => mergeSuggestions([], initialSuggestions))
  const [lagMs, setLagMs] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [wakeLockActive, setWakeLockActive] = useState(false)
  const [pendingChunks, setPendingChunks] = useState(0)
  const [archivePendingParts, setArchivePendingParts] = useState(0)

  // ids present at first paint — everything else arrived live and gets the
  // typing effect (§۲ «متن برایم تایپ شود»).
  const prerenderedSegmentIds = useMemo(() => new Set(initialSegments.map((s) => s.id)), [initialSegments])

  const queueRef = useRef<PendingChunk[]>([])
  const pumpingRef = useRef(false)
  const nextSeqRef = useRef(initialSegments.reduce((max, s) => Math.max(max, s.seq + 1), 0))
  const lastSeqRef = useRef(initialSegments.reduce((max, s) => Math.max(max, s.seq), -1))
  const lastSuggestionAtRef = useRef<string | null>(
    initialSuggestions.length > 0 ? initialSuggestions[initialSuggestions.length - 1].createdAt : null,
  )
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const wakeLockRef = useRef<WakeLockSentinel | null>(null)
  const stoppingRef = useRef(false)
  const recordingRef = useRef(false)
  const mountedRef = useRef(true)

  // archive (card 6a): a second, independent capture — see the header
  // comment above `ARCHIVE_PART_SECONDS` for why it is not the same
  // `MediaStream` as `useMicRecorder`'s.
  const archiveMimeRef = useRef<string | undefined>(undefined)
  const archiveStreamRef = useRef<MediaStream | null>(null)
  const archiveRecorderRef = useRef<MediaRecorder | null>(null)
  const archiveNextIndexRef = useRef(0)
  const archiveRestartTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const archiveDrainTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  /** Set synchronously inside each part's `onstop` (below) to the in-flight
   * `sendArchivePart` promise — `stopArchive()` awaits exactly this one so
   * the LAST part is either uploaded or queued before it returns, which is
   * what lets `stop()` guarantee "flush before `finish`". */
  const archiveSendPromiseRef = useRef<Promise<void>>(Promise.resolve())

  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  const clearError = useCallback(() => setError(null), [])

  const applySegments = useCallback((incoming: SegmentRow[]) => {
    setSegments((prev) => mergeSegments(prev, incoming))
    for (const row of incoming) {
      if (!row.local && row.seq > lastSeqRef.current) lastSeqRef.current = row.seq
    }
  }, [])

  const applySuggestions = useCallback((incoming: SuggestionRow[]) => {
    if (incoming.length === 0) return
    setSuggestions((prev) => mergeSuggestions(prev, incoming))
    for (const row of incoming) {
      if (!lastSuggestionAtRef.current || row.createdAt > lastSuggestionAtRef.current) {
        lastSuggestionAtRef.current = row.createdAt
      }
    }
  }, [])

  /** A chunk this browser decided not to send — shown as a hole in the
   * timeline rather than silently losing the time. `startMs`/`endMs` are
   * unknown (the server never saw the audio), hence `local`. */
  const markLocalGap = useCallback((seq: number) => {
    applySegments([
      { id: `local-gap-${seq}`, seq, startMs: -1, endMs: -1, text: '', gap: true, local: true },
    ])
  }, [applySegments])

  // ---------------------------------------------------------------- upload

  const uploadChunk = useCallback(
    async (chunk: PendingChunk): Promise<void> => {
      // A fresh copy: the typed array comes from the worklet's own buffer.
      const body = new Blob([new Uint8Array(chunk.pcm)], { type: 'application/octet-stream' })
      let attempt = 0
      for (;;) {
        attempt += 1
        let res: Response
        try {
          res = await fetch(
            `/api/meetings/${meeting.id}/live/chunk?seq=${chunk.seq}`,
            { method: 'POST', body, headers: { 'Content-Type': 'application/octet-stream' } },
          )
        } catch {
          // Network-level failure only — one retry, then give the slot up so
          // the next chunk (newer audio) gets the uplink.
          if (attempt <= 1) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
            continue
          }
          markLocalGap(chunk.seq)
          setError(FALLBACK_ERRORS.chunk)
          return
        }

        if (res.ok) {
          const data = (await res.json()) as { segments?: SegmentRow[]; lagMs?: number | null; skipped?: boolean }
          applySegments(data.segments ?? [])
          setLagMs(typeof data.lagMs === 'number' ? data.lagMs : null)
          setError(null)
          return
        }

        const message = await readApiMessage(res, FALLBACK_ERRORS.chunk)
        if (res.status === 409) {
          // `not_live` — someone/something ended this meeting elsewhere.
          // Keep recording pointless: tear down and tell the user.
          setError(message)
          recordingRef.current = false
          return
        }
        // 400/413 (bad seq, oversized), 503 (memory/model), 500 — all
        // decided by the server; the chunk is lost, the loop continues with
        // the next (newer) one. A gap row keeps the timeline honest.
        markLocalGap(chunk.seq)
        setError(message)
        return
      }
    },
    [meeting.id, applySegments, markLocalGap],
  )

  const pump = useCallback(async () => {
    if (pumpingRef.current) return
    pumpingRef.current = true
    try {
      for (;;) {
        const next = queueRef.current.shift()
        setPendingChunks(queueRef.current.length)
        if (!next) break
        await uploadChunk(next)
      }
    } finally {
      pumpingRef.current = false
      setPendingChunks(queueRef.current.length)
    }
  }, [uploadChunk])

  const handleChunk = useCallback(
    (pcm: Uint8Array) => {
      const seq = nextSeqRef.current
      nextSeqRef.current += 1
      queueRef.current.push({ seq, pcm })
      // Bounded: keep only the newest `MAX_PENDING`, mark the rest as gaps.
      while (queueRef.current.length > MAX_PENDING) {
        const dropped = queueRef.current.shift()
        if (dropped) markLocalGap(dropped.seq)
      }
      setPendingChunks(queueRef.current.length)
      void pump()
    },
    [pump, markLocalGap],
  )

  // ------------------------------------------------------------- archive

  const refreshArchivePendingCount = useCallback(async () => {
    const parts = await listArchiveParts(meeting.id)
    if (mountedRef.current) setArchivePendingParts(parts.length)
  }, [meeting.id])

  /** One archive part: presign ⇒ `PUT`. Never throws and never touches
   * `error`/the live loop — a failure here only queues the bytes for the
   * drain loop and bumps the (non-blocking) counter, exactly the §۲.۲ rule
   * this card calls out twice. */
  const sendArchivePart = useCallback(
    async (index: number, blob: Blob): Promise<void> => {
      if (blob.size === 0) return
      try {
        const presignRes = await fetch(`/api/meetings/${meeting.id}/parts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ index }),
        })
        if (!presignRes.ok) throw new Error('archive presign failed')
        const { url } = (await presignRes.json()) as { key?: string; url?: string }
        if (!url) throw new Error('archive presign: no url')
        const putRes = await fetch(url, { method: 'PUT', body: blob })
        if (!putRes.ok) throw new Error('archive PUT failed')
      } catch {
        await queueArchivePart(meeting.id, index, blob)
        void refreshArchivePendingCount()
      }
    },
    [meeting.id, refreshArchivePendingCount],
  )

  /** Steady background heartbeat for whatever is stuck in IndexedDB — same
   * presign+PUT as `sendArchivePart`, but for parts that already failed
   * once. A part still rejected (stale retry past a closed meeting, see
   * `parts/route.ts`'s own `ACCEPTED_STATUSES`) just stays queued for the
   * next tick; it is never dropped silently. */
  const drainArchiveQueue = useCallback(async (): Promise<void> => {
    const parts = await listArchiveParts(meeting.id)
    for (const part of parts) {
      try {
        const presignRes = await fetch(`/api/meetings/${meeting.id}/parts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ index: part.index }),
        })
        if (!presignRes.ok) continue
        const { url } = (await presignRes.json()) as { key?: string; url?: string }
        if (!url) continue
        const putRes = await fetch(url, { method: 'PUT', body: part.blob })
        if (!putRes.ok) continue
        await removeArchivePart(part.id)
      } catch {
        // Stays queued, retried on the next `ARCHIVE_DRAIN_MS` tick / `online`.
      }
    }
    void refreshArchivePendingCount()
  }, [meeting.id, refreshArchivePendingCount])

  /** One `MediaRecorder` instance over the archive's own stream, covering
   * exactly one `ARCHIVE_PART_SECONDS` window. No `timeslice` is passed to
   * `start()`, so `ondataavailable` fires exactly once, on `stop()`, with
   * the whole part as a single self-contained container. */
  const createArchiveRecorder = useCallback(
    (index: number): MediaRecorder | null => {
      const stream = archiveStreamRef.current
      const mime = archiveMimeRef.current
      if (!stream || mime === undefined) return null
      let recorder: MediaRecorder
      try {
        recorder = new MediaRecorder(stream, { mimeType: mime })
      } catch {
        return null
      }
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime })
        archiveSendPromiseRef.current = sendArchivePart(index, blob)
      }
      recorder.start()
      return recorder
    },
    [sendArchivePart],
  )

  /** `ARCHIVE_PART_SECONDS` tick: stop the current instance and start the
   * next one immediately — NOT after awaiting the old one's `onstop`, or
   * the stream would sit unrecorded for a network round trip every
   * minute. Two independent `MediaRecorder`s over the same stream can
   * overlap for the instant this takes; the browser does not mind. */
  const rotateArchive = useCallback(() => {
    const old = archiveRecorderRef.current
    if (old && old.state !== 'inactive') old.stop()
    const index = archiveNextIndexRef.current
    archiveNextIndexRef.current += 1
    archiveRecorderRef.current = createArchiveRecorder(index)
  }, [createArchiveRecorder])

  /** Fire-and-forget from `start()` on purpose: a second permission grant
   * (own capture, see the header comment) must never delay the live loop
   * coming up. `pickArchiveMime() === undefined` (no `MediaRecorder`, or
   * neither candidate mime supported) ⇒ archive stays off, silently — the
   * live loop never knows this ran. */
  const startArchive = useCallback(async (): Promise<void> => {
    const mime = pickArchiveMime()
    archiveMimeRef.current = mime
    if (mime === undefined) return

    let stream: MediaStream
    try {
      if (meeting.audioSource === 'TAB') {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        if (stream.getAudioTracks().length === 0) {
          stream.getTracks().forEach((t) => t.stop())
          throw new Error('tab shared without audio')
        }
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      }
    } catch {
      // Denied, or tab shared without audio — archive off, live loop (its
      // own, already-granted capture) is completely unaffected.
      archiveMimeRef.current = undefined
      return
    }
    if (!recordingRef.current) {
      // `stop()` already ran by the time this (fire-and-forget) async
      // function got its stream — do not start recording into it.
      stream.getTracks().forEach((t) => t.stop())
      return
    }

    archiveStreamRef.current = stream
    archiveNextIndexRef.current = 0
    archiveRecorderRef.current = createArchiveRecorder(0)
    archiveNextIndexRef.current = 1
    archiveRestartTimerRef.current = setInterval(rotateArchive, ARCHIVE_PART_SECONDS * 1000)
    archiveDrainTimerRef.current = setInterval(() => void drainArchiveQueue(), ARCHIVE_DRAIN_MS)
    void refreshArchivePendingCount()
  }, [meeting.audioSource, createArchiveRecorder, rotateArchive, drainArchiveQueue, refreshArchivePendingCount])

  /** Mirror image of `startArchive()`, called from `stop()`. Stops the
   * restart/drain timers, stops the LAST archive `MediaRecorder` instance
   * and awaits its own `onstop` (which dispatches the final
   * `sendArchivePart`), only THEN stops the archive stream's tracks — once,
   * never per rotation — and finally awaits that last `sendArchivePart`
   * itself, so the caller (`stop()`) only returns once the tail part has
   * either landed or been queued. */
  const stopArchive = useCallback(async (): Promise<void> => {
    if (archiveRestartTimerRef.current) {
      clearInterval(archiveRestartTimerRef.current)
      archiveRestartTimerRef.current = null
    }
    if (archiveDrainTimerRef.current) {
      clearInterval(archiveDrainTimerRef.current)
      archiveDrainTimerRef.current = null
    }
    const recorder = archiveRecorderRef.current
    archiveRecorderRef.current = null
    if (recorder && recorder.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        recorder.addEventListener('stop', () => resolve(), { once: true })
        recorder.stop()
      })
    }
    archiveStreamRef.current?.getTracks().forEach((t) => t.stop())
    archiveStreamRef.current = null
    await archiveSendPromiseRef.current
    void refreshArchivePendingCount()
  }, [refreshArchivePendingCount])

  // §۲.۲ "هنگام online صف را خالی کن" — independent of the steady
  // `ARCHIVE_DRAIN_MS` heartbeat, for the common case of a part queued
  // while the browser was briefly offline.
  useEffect(() => {
    function onOnline() {
      void drainArchiveQueue()
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [drainArchiveQueue])

  // -------------------------------------------------------------- recorder

  const recorder = useMicRecorder({
    mode: 'streaming',
    chunkSeconds: CHUNK_SECONDS,
    source: meeting.audioSource === 'TAB' ? 'tab' : 'mic',
    onChunk: handleChunk,
    onError: (err) => {
      const denied =
        err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      if (meeting.audioSource === 'TAB') {
        setError(denied || err instanceof DOMException ? FALLBACK_ERRORS.tabDenied : FALLBACK_ERRORS.micFailed)
      } else {
        setError(denied ? FALLBACK_ERRORS.micDenied : FALLBACK_ERRORS.micFailed)
      }
      recordingRef.current = false
      setPhase('idle')
    },
    onSourceEnded: () => {
      setError(FALLBACK_ERRORS.sourceEnded)
    },
  })

  // ------------------------------------------------------------------ poll

  const poll = useCallback(async () => {
    const params = new URLSearchParams()
    if (lastSuggestionAtRef.current) params.set('after', lastSuggestionAtRef.current)
    params.set('afterSeq', String(lastSeqRef.current))
    try {
      const res = await fetch(`/api/meetings/${meeting.id}/live/suggestions?${params}`)
      if (!res.ok) return
      const data = (await res.json()) as { suggestions?: SuggestionRow[]; segments?: SegmentRow[] }
      applySuggestions(data.suggestions ?? [])
      applySegments(data.segments ?? [])
    } catch {
      // A failed poll is not worth a visible error — the next one is 10s away.
    }
  }, [meeting.id, applySuggestions, applySegments])

  // -------------------------------------------------------------- wake lock

  const acquireWakeLock = useCallback(async () => {
    if (!wakeLockSupported) return
    try {
      const sentinel = await navigator.wakeLock.request('screen')
      wakeLockRef.current = sentinel
      setWakeLockActive(true)
      sentinel.addEventListener('release', () => {
        wakeLockRef.current = null
        setWakeLockActive(false)
      })
    } catch {
      // Denied (background tab, battery saver) — the warning banner the
      // unsupported case shows covers this too.
      setWakeLockActive(false)
    }
  }, [wakeLockSupported])

  const releaseWakeLock = useCallback(() => {
    const sentinel = wakeLockRef.current
    wakeLockRef.current = null
    setWakeLockActive(false)
    void sentinel?.release().catch(() => {})
  }, [])

  // Chrome drops a screen wake lock whenever the page is hidden; re-take it
  // when the user comes back, otherwise a tab switch silently ends it.
  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === 'visible' && recordingRef.current && !wakeLockRef.current) {
        void acquireWakeLock()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [acquireWakeLock])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
      releaseWakeLock()
      // Archive: same "timers + recorder, cleared" rule as the live loop
      // above — best-effort only, no await (an unmount has no one left to
      // report a late flush to).
      if (archiveRestartTimerRef.current) clearInterval(archiveRestartTimerRef.current)
      archiveRestartTimerRef.current = null
      if (archiveDrainTimerRef.current) clearInterval(archiveDrainTimerRef.current)
      archiveDrainTimerRef.current = null
      const archiveRecorder = archiveRecorderRef.current
      archiveRecorderRef.current = null
      if (archiveRecorder && archiveRecorder.state !== 'inactive') archiveRecorder.stop()
      archiveStreamRef.current?.getTracks().forEach((t) => t.stop())
      archiveStreamRef.current = null
    }
  }, [releaseWakeLock])

  // ---------------------------------------------------------- start / stop

  const start = useCallback(async () => {
    setError(null)
    setPhase('starting')
    let res: Response
    try {
      res = await fetch(`/api/meetings/${meeting.id}/live/start`, { method: 'POST' })
    } catch {
      setError(FALLBACK_ERRORS.start)
      setPhase('idle')
      return
    }
    if (!res.ok) {
      // 409 busy / 503 memory-or-model / consent — Persian message from the API.
      setError(await readApiMessage(res, FALLBACK_ERRORS.start))
      setPhase('idle')
      return
    }

    recordingRef.current = true
    await recorder.start()
    // `recorder.start()` reports failure through `onError`, which resets
    // `recordingRef`/phase — so only continue if it actually came up.
    if (!recordingRef.current) return

    await acquireWakeLock()
    setPhase('recording')
    void poll()
    if (pollTimerRef.current) clearInterval(pollTimerRef.current)
    pollTimerRef.current = setInterval(() => void poll(), POLL_MS)
    // 🔴 Fire-and-forget: the archive's own (second) permission grant must
    // never delay the live loop above, which is already up by this point.
    void startArchive()
  }, [meeting.id, recorder, acquireWakeLock, poll, startArchive])

  const stop = useCallback(async () => {
    if (stoppingRef.current) return
    stoppingRef.current = true
    setPhase('stopping')
    recordingRef.current = false
    try {
      // Flushes the partial window as one last chunk (see `@atlas/voice`'s
      // `stop()`), which lands in the queue below.
      recorder.stop()
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
      releaseWakeLock()

      // Archive: stop the last part, flush/queue it — run concurrently
      // with the PCM drain below (independent uplinks), but awaited
      // (`await archiveFlush`) before this function returns, so the tail
      // part has landed-or-queued before the caller's `finish` POST.
      const archiveFlush = stopArchive()

      // Drain before `live/stop`: the meeting leaves `LIVE` there, and a
      // chunk arriving after that would get a 409 and lose real audio.
      const deadline = Date.now() + DRAIN_TIMEOUT_MS
      while ((queueRef.current.length > 0 || pumpingRef.current) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
      await archiveFlush

      try {
        const res = await fetch(`/api/meetings/${meeting.id}/live/stop`, { method: 'POST' })
        if (!res.ok) setError(await readApiMessage(res, FALLBACK_ERRORS.stop))
      } catch {
        setError(FALLBACK_ERRORS.stop)
      }
      await poll()
      setPhase('ended')
    } finally {
      stoppingRef.current = false
    }
  }, [meeting.id, recorder, releaseWakeLock, poll, stopArchive])

  // ------------------------------------------------------- side-card writes

  const setSuggestionState = useCallback(
    async (id: string, state: 'USED' | 'DISMISSED') => {
      // Optimistic: the card must react to the click during a meeting, not
      // after a round trip. Rolled back from the server's answer on failure.
      const previous = suggestions.find((s) => s.id === id)
      setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, state } : s)))
      try {
        const res = await fetch(`/api/meetings/${meeting.id}/suggestions/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state }),
        })
        if (!res.ok) {
          if (previous) setSuggestions((prev) => prev.map((s) => (s.id === id ? previous : s)))
          setError(await readApiMessage(res, FALLBACK_ERRORS.suggestion))
        }
      } catch {
        if (previous) setSuggestions((prev) => prev.map((s) => (s.id === id ? previous : s)))
        setError(FALLBACK_ERRORS.suggestion)
      }
    },
    [meeting.id, suggestions],
  )

  const currentMs = useMemo(() => {
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      if (!segments[i].local) return segments[i].endMs
    }
    return 0
  }, [segments])

  const addMyNote = useCallback(
    async (text: string): Promise<boolean> => {
      const trimmed = text.trim()
      if (!trimmed) return false
      try {
        const res = await fetch(`/api/meetings/${meeting.id}/suggestions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: trimmed, atMs: currentMs }),
        })
        if (!res.ok) {
          setError(await readApiMessage(res, FALLBACK_ERRORS.note))
          return false
        }
        const data = (await res.json()) as { suggestion?: SuggestionRow }
        if (data.suggestion) applySuggestions([data.suggestion])
        return true
      } catch {
        setError(FALLBACK_ERRORS.note)
        return false
      }
    },
    [meeting.id, currentMs, applySuggestions],
  )

  return {
    phase,
    segments,
    suggestions,
    prerenderedSegmentIds,
    lagMs,
    elapsedSeconds: recorder.elapsedSeconds,
    error,
    clearError,
    wakeLockSupported,
    wakeLockActive,
    pendingChunks,
    archivePendingParts,
    start,
    stop,
    currentMs,
    setSuggestionState,
    addMyNote,
  }
}
