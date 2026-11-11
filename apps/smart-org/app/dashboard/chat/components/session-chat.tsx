'use client'

// Session view for /dashboard/chat — Metronic 9.5.0 AI Chat (SMO-M36/A).
// Page shape: vendor/metronic/metronic-tailwind-react-concepts/app/ai/chat/page.tsx
//   (Toolbar → thread `flex-1 overflow-y-auto px-6 py-4` → composer).
// Bubbles: ./message-bubble.tsx `ChatMessageFrame`, copied from that package's
//   app/ai/components/chat-message.tsx — every bubble below goes through it.
// Toolbar: ./chat-toolbar.tsx (layout-38's copy; the concepts package lacks it).
// SSE pattern: ../../console/components/session-detail.tsx (copied, not imported — different visual goal)
// Send action: ../../console/_actions/hooks.ts → useSendConsoleMessageAction
//
// Differences from the AI Chat page upstream:
//  · timeline lines (ConsoleTimelineLine) and assistant transcript turns are
//    assistant bubbles; user-sent messages are user bubbles (optimistic local
//    state, with delivery ticks next to the time)
//  · state-only lines (no text/detail) are compact pill separators; system
//    events/tags are cards, not bubbles
//  · no fabricated avatars — icon fallbacks only
//  · Composer replaces the upstream's ChatStarter (composer.tsx — not this card)
//  · ShareDialog in the toolbar: TODO, no sharing model
//  · ChatStarter's empty state (`messages.length === 0`): not used — an empty
//    session shows `timelineEmpty` and the composer stays at the bottom

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Badge, Button, KeenIcon, Textarea, useIsMobile } from '@atlas/ui'
import { parseConsoleSse } from '@/lib/console/sse'
import { SILENT_RECONNECT_FAILURES, isDefinitiveTimelineReply, reconnectDelayMs } from '@/lib/console/use-console-timeline'
import {
  consoleStrings,
  stateLabelFa,
  toPersianDigits,
} from '../../console/strings'
import { type ConsoleSessionRow, type ConsoleTimelineLine, type ConsoleTranscriptMessage, type ConsoleTranscriptFile, type ConsoleTranscriptEvent } from '../../console/types'
import type { ConsoleQuestion, ConsoleQuestionResult } from '@/lib/console/types'
import { StepUpDialog } from '../../console/_security/step-up-dialog'
import type { ConsoleVerbClass } from '../../console/_security/hooks'
import {
  ConsoleStepUpRequiredError,
  useSendConsoleMessageAction,
  useInterruptConsoleSessionAction,
} from '../../console/_actions/hooks'
import { useConsoleTasks } from '@/lib/console/use-console-tasks'
import { Composer, type PendingAttachment } from './composer'
import { FileAttachments, formatFileSize } from './file-attachments'
import { chatStrings, questionAnswerErrorFor } from '../strings'
import { statusPlaceholder } from '../status-placeholder'
import { outcomeToTickStatus, type TickStatus } from '../delivery-tick'
import {
  pinQueuedMessage,
  effectiveTick,
  sentMessageSortAt,
  compareChatOrder,
  getCurrentSendMode,
  queuedMessageStrings,
} from '../queued-message'
import { activityStatus, type ActivityStatus } from '../activity-status'
import { renderableLine, bubbleBodyText, secondaryDetail } from '../timeline-line'
import { textDir, splitParagraphs } from '../text-dir'
import { isWorkingStatusLine, isStatusOnlyLine, mergeTranscriptMessages, formatElapsedTimeFa, isCoveredBySseLines, transcriptMessageKey } from '../working-status'
import { nextOlderTail, hasMoreOlder, olderHistoryStrings, OLDER_HISTORY_INITIAL_TAIL, OLDER_HISTORY_MAX_TAIL } from '../older-history'
import { resolveIsMulti, isShapeUnknown, snapshotUnchanged, isQuestionAnswered, clampStep } from '../question-card'
import { formatMessageTimeFa } from '../message-time'
import { ChatMessageActions, ChatMessageFrame } from './message-bubble'
import { ChatToolbar, ChatToolbarActions, ChatToolbarHeading } from './chat-toolbar'
import { SystemTagsView } from './system-tag-card'
import { SystemEventCard } from './system-event-card'
import { dedupeEventsAgainstMessages } from '../system-event'
import { containsSystemTags } from '../system-tags'
import { TaskListCard } from './task-list-card'
import { SessionActions, type ConnStatus } from './session-actions'
import { draftKey, usePersistentDraft, readQuestionDraft, writeQuestionDraft, writeDraft } from '../draft-storage'
import { useSidePanelOpen } from './side-panel'
import { FadeInMessage, TypedMessage, prefersReducedMotionNow } from './message-reveal'
import { newTranscriptTracker, trackTranscript } from '../fresh-messages'

// Not imported from '@/lib/console/auth' — that barrel pulls node crypto into
// the client bundle. Keep in sync with csrf.ts's CONSOLE_NONCE_HEADER.
const CONSOLE_NONCE_HEADER = 'x-console-nonce'

async function fetchNonce(): Promise<string> {
  const res = await fetch('/api/console/nonce', { method: 'GET' })
  if (!res.ok) throw new Error('نانس دریافت نشد')
  const data = (await res.json()) as { nonce: string }
  return data.nonce
}

/** Upload one `File` to the session-console archive via the panel proxy.
 * Returns `{ path, name, size }` on success, throws a user-facing Persian
 * error string on failure. */
async function uploadFile(
  station: string,
  short: string,
  instance: string | undefined,
  file: File,
): Promise<{ path: string; name: string; size: number }> {
  const nonce = await fetchNonce()
  const instanceParam = instance ? `?instance=${encodeURIComponent(instance)}` : ''
  const res = await fetch(
    `/api/console/sessions/${station}/${short}/upload${instanceParam}`,
    {
      method: 'POST',
      headers: {
        [CONSOLE_NONCE_HEADER]: nonce,
        'x-file-name': encodeURIComponent(file.name),
        'content-type': file.type || 'application/octet-stream',
        'content-length': String(file.size),
      },
      body: file,
    },
  )
  const data = (await res.json().catch(() => null)) as {
    success?: boolean
    path?: string
    name?: string
    size?: number
    error?: string
  } | null
  if (!res.ok || !data?.success) {
    if (res.status === 413) throw new Error(chatStrings.uploadFileTooLarge)
    throw new Error(data?.error ?? chatStrings.uploadError)
  }
  return { path: data.path!, name: data.name!, size: data.size ?? file.size }
}

const TRANSCRIPT_TAIL = OLDER_HISTORY_INITIAL_TAIL
/** Transcript poll interval while the chat is open.
 * Chosen to stay comfortably within the session-console read rate-limit
 * (60/min per token): SSE stream ~20/min + this poll 10/min + question
 * poll up to 20/min = 50/min worst-case with no additional sends. */
const TRANSCRIPT_POLL_MS = 6_000
// States where the composer must be locked (sending has no effect or would be
// rejected by the CLI). `done` is NOT here — a background session in `done`
// is between turns and is actively waiting for a new message.
// `failed` stays locked: the CLI may reject it and we cannot safely verify.
const INPUT_LOCKED_STATES = new Set(['stopped', 'failed'])
/** `pendingText` marker: the step-up was raised by the stop-in-send button. */
const INTERRUPT_PENDING = '__interrupt__'

// ── AskUserQuestion helpers (SMO-M29/6B) ─────────────────────────────────────

/** Fetch the pending question for a blocked session. Returns `null` on 204
 * (no question), or the parsed `{questions, snapshot}` on 200. */
async function fetchQuestion(
  station: string,
  short: string,
  instance: string | undefined,
): Promise<ConsoleQuestionResult | null> {
  const instanceParam = instance ? `?instance=${encodeURIComponent(instance)}` : ''
  const res = await fetch(
    `/api/console/sessions/${station}/${short}/question${instanceParam}`,
    { cache: 'no-store' },
  )
  if (res.status === 204) return null
  if (!res.ok) throw new Error(chatStrings.questionCardError)
  const data = (await res.json().catch(() => null)) as {
    questions?: ConsoleQuestion[]
    snapshot?: string
  } | null
  if (!Array.isArray(data?.questions) || typeof data?.snapshot !== 'string') {
    throw new Error(chatStrings.questionCardError)
  }
  return { questions: data.questions, snapshot: data.snapshot }
}

/** Submit selected answers (or cancel) for a question card.
 * Returns `'ok'`, `'changed'` (409 — caller should re-poll), or throws a
 * user-facing Persian error string. */
async function submitAnswer(
  station: string,
  short: string,
  instance: string | undefined,
  body:
    | { answers: number[][]; freeTexts?: (string | null)[]; snapshot: string }
    | { cancel: true; snapshot: string },
): Promise<'ok' | { code: string }> {
  const nonce = await fetchNonce()
  const instanceParam = instance ? `?instance=${encodeURIComponent(instance)}` : ''
  const res = await fetch(
    `/api/console/sessions/${station}/${short}/answer${instanceParam}`,
    {
      method: 'POST',
      headers: {
        [CONSOLE_NONCE_HEADER]: nonce,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  )
  if (res.status === 409) {
    // SMO-M33/8 item 2: parse the error code from the route response so the
    // panel can show a distinct Persian message per reason (question_changed /
    // question_shape_unknown / answer_in_progress / …).
    const body409 = (await res.json().catch(() => null)) as { code?: string } | null
    const code =
      typeof body409?.code === 'string' && body409.code !== ''
        ? body409.code
        : 'question_changed'
    return { code }
  }
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean
    reason?: string
    success?: boolean
    error?: string
    requiresUnlock?: boolean
  } | null
  if (res.status === 401 && data?.requiresUnlock) {
    const err = new Error(chatStrings.questionCardUnlockRequired) as Error & { requiresUnlock: true }
    ;(err as unknown as { requiresUnlock: boolean }).requiresUnlock = true
    throw err
  }
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.reason ?? data?.error ?? chatStrings.questionCardError)
  }
  return 'ok'
}

function lineKey(line: ConsoleTimelineLine, index: number): string {
  return `${line.at}-${index}`
}

/**
 * SMO-M34/C — tiny inline indicator rendered after the timestamp on sent
 * ("out") bubbles, showing delivery confirmation state.
 *
 *  sending   — small animated clock (message in-flight)
 *  sent      — single grey check (HTTP accepted)
 *  delivered — double primary-coloured checks (message_matched or transcript)
 *  queued    — single grey check + "در صف" tooltip
 *  error     — red × icon + tooltip
 */
function DeliveryTick({ tick }: { tick: TickStatus }) {
  if (tick === 'sending') {
    return (
      <span title={chatStrings.tickSending} className="inline-flex items-center">
        <KeenIcon icon="time" className="text-[0.65rem] opacity-60 animate-pulse" />
      </span>
    )
  }
  if (tick === 'delivered') {
    // Double check: two overlapping ki-check icons, primary colour.
    return (
      <span className="inline-flex items-center text-primary" aria-label="تحویل داده شد">
        <KeenIcon icon="check" className="text-[0.65rem]" />
        <KeenIcon icon="check" className="-ms-1 text-[0.65rem]" />
      </span>
    )
  }
  if (tick === 'queued') {
    return (
      <span title={chatStrings.tickQueuedTooltip} className="inline-flex items-center gap-0.5 text-muted-foreground">
        <KeenIcon icon="check" className="text-[0.65rem]" />
        <span className="text-[0.6rem]">{chatStrings.tickQueued}</span>
      </span>
    )
  }
  if (tick === 'error') {
    return (
      <span title={chatStrings.tickErrorTooltip} className="inline-flex items-center text-destructive">
        <KeenIcon icon="cross-circle" className="text-[0.65rem]" />
      </span>
    )
  }
  // tick === 'sent': single muted check
  return (
    <span className="inline-flex items-center text-muted-foreground" aria-label="ارسال شد">
      <KeenIcon icon="check" className="text-[0.65rem]" />
    </span>
  )
}

/** Local record of a message the user sent — shown as an "out" bubble.
 * `files` holds the display-only info for the attachment chips (the actual
 * paths were appended to `text` before the message was sent).
 * `tick` tracks delivery confirmation (SMO-M34/C). */
interface SentMessage {
  id: string
  text: string
  at: string
  files?: { name: string; size: number }[]
  /** Delivery tick status — drives the indicator below the bubble. */
  tick: TickStatus
}

/**
 * SMO-M36/A — the body of a user bubble the panel sent (timeline and pinned
 * alike; the two used to carry identical hand-kept copies). Plain text with a
 * per-paragraph direction (SMO-M30), then the attachment chips.
 */
function SentMessageBody({ msg }: { msg: SentMessage }) {
  return (
    <>
      {msg.text && (
        splitParagraphs(msg.text).length > 1 ? (
          <div className="space-y-2">
            {splitParagraphs(msg.text).map((para, pIdx) => (
              <p key={pIdx} dir={textDir(para)} className="whitespace-pre-wrap">{para}</p>
            ))}
          </div>
        ) : (
          <p dir={textDir(msg.text)} className="whitespace-pre-wrap">{msg.text}</p>
        )
      )}
      {Array.isArray(msg.files) && msg.files.length > 0 && (
        <div className={`flex flex-wrap gap-1.5${msg.text ? ' mt-2' : ''}`}>
          {msg.files.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="flex items-center gap-1.5 rounded border border-primary-foreground/30 bg-primary-foreground/10 px-2 py-1"
              title={f.name}
            >
              <KeenIcon icon="document" className="shrink-0 text-xs" />
              <span className="max-w-[12rem] truncate text-xs">{f.name}</span>
              {f.size > 0 && (
                <span className="shrink-0 text-[0.6875rem] opacity-70">
                  {formatFileSize(f.size)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/** One entry in the merged, time-sorted chat list. */
type MergedItem =
  | { kind: 'line'; line: ConsoleTimelineLine; index: number }
  | { kind: 'sent'; msg: SentMessage }
  /** An assistant turn from transcript polling (SMO-M29) — may carry attached
   * files from `SendUserFile`. Kept separate from `'line'` so we can render
   * the `files` array without widening `ConsoleTimelineLine`. */
  | { kind: 'transcript'; msg: ConsoleTranscriptMessage; index: number }
  /** A system event from `transcriptEvents` (SMO-M35/I) — hook warnings,
   * qa, agent spawns, slash commands, summaries, interrupts. */
  | { kind: 'event'; ev: ConsoleTranscriptEvent }

/** An extended display item — working-status-only lines are filtered out before
 * this list is built; the animated indicator is rendered separately after the
 * list, always at the bottom. */
type DisplayItem = MergedItem

export interface SessionChatProps {
  row: ConsoleSessionRow | null
  onBack?: () => void
  /** Called after a write-verb action succeeded so the parent can re-poll. */
  onSessionMutated?: () => void
}

export function SessionChat({ row, onBack, onSessionMutated }: SessionChatProps) {
  const [lines, setLines] = useState<ConsoleTimelineLine[]>([])
  const [status, setStatus] = useState<ConnStatus>('connecting')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([])
  const [sendError, setSendError] = useState<string | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)
  const [pendingText, setPendingText] = useState<string | null>(null)
  // SMO-M29/4: file attachment state
  const [attachedFiles, setAttachedFiles] = useState<PendingAttachment[]>([])
  const [uploadBusy, setUploadBusy] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  // SMO-M29/6B: AskUserQuestion poll state
  const [questionResult, setQuestionResult] = useState<ConsoleQuestionResult | null>(null)
  const [questionStep, setQuestionStep] = useState(0)
  /** selections[questionIndex] = Set of chosen option indices */
  const [questionSelections, setQuestionSelections] = useState<Map<number, Set<number>>>(new Map())
  // SMO-M31/10c: "دیگر" free-text option. `questionOtherSelected` holds the
  // question indices where "دیگر" itself is chosen (kept separate from
  // `questionSelections`'s real option indices — the CLI's synthetic "Type
  // something." entry is never reported in `options`, see `lib/answer.js`'s
  // docstring); `questionFreeTexts[qi]` is the typed text, meaningful only
  // while `questionOtherSelected` has `qi`.
  const [questionOtherSelected, setQuestionOtherSelected] = useState<Set<number>>(new Set())
  const [questionFreeTexts, setQuestionFreeTexts] = useState<Map<number, string>>(new Map())
  const [questionBusy, setQuestionBusy] = useState(false)
  const [questionError, setQuestionError] = useState<string | null>(null)
  const questionPollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // SMO-M29: messages from transcript polling — surfaces assistant replies that
  // arrived via SendMessage (not in timeline.jsonl), and attached files from
  // SendUserFile.  Stored as ConsoleTranscriptMessage so the files field survives.
  const [transcriptMessages, setTranscriptMessages] = useState<ConsoleTranscriptMessage[]>([])
  // SMO-M35/J: system events (hook warnings, qa, agent spawns, …) from the
  // transcript's `events[]` array. Card I is the only reader; this card only
  // wires and merges.
  const [transcriptEvents, setTranscriptEvents] = useState<ConsoleTranscriptEvent[]>([])
  // SMO-M35/J: how many messages to fetch when "پیام‌های قبلی" is clicked.
  // Starts at TRANSCRIPT_TAIL; each click adds OLDER_HISTORY_STEP (40), capped
  // at OLDER_HISTORY_MAX_TAIL (200). The continuous poll also uses this value
  // so a "load older" does not get reversed by the next background poll.
  const [olderTail, setOlderTail] = useState(TRANSCRIPT_TAIL)
  // Busy/error state for the "load older" button.
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [loadOlderError, setLoadOlderError] = useState<string | null>(null)
  // Tracks the returned count from the last "load older" fetch so hasMoreOlder
  // knows whether the server ran out of history.
  const [lastOlderCount, setLastOlderCount] = useState<number | null>(null)
  // Ref to save scrollHeight before loading older messages so we can restore
  // the scroll position after the new content renders (prevents scroll jump).
  const savedScrollHeightRef = useRef<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  /** Ref for the "دیگر" free-text textarea — used for auto-grow. */
  const otherTextareaRef = useRef<HTMLTextAreaElement>(null)
  const atBottomRef = useRef(true)
  /** Set to true after the first SSE `offset` event — marks transition to live edge. */
  const initialLoadDoneRef = useRef(false)
  /** Keys of timeline lines that arrived after the initial load (animate on render).
   * Stored as state (not a ref) so the render reads a stable snapshot; refs
   * must not be read during render (react-hooks/refs). */
  const [newLineIds, setNewLineIds] = useState(() => new Set<string>())
  // SMO-M36/G: transcript messages that arrived live while the reader was at
  // the bottom (fade + typing). Keys are `transcriptMessageKey`. The tracker
  // (a ref — only touched in fetch handlers) knows every key seen so far, so
  // the first load and «پیام‌های قبلی» are never fresh (`fresh-messages.ts`).
  const [freshTranscriptKeys, setFreshTranscriptKeys] = useState(() => new Set<string>())
  const transcriptTrackerRef = useRef(newTranscriptTracker())
  /** Fresh items to scroll to the START of after the next commit (`data-fresh-key`). */
  const pendingScrollKeysRef = useRef<string[]>([])
  // SMO-M36/G: record a transcript response; live arrivals at the bottom of
  // the thread become fresh. Handlers only — reads refs.
  const trackTranscriptResponse = useCallback(
    (incoming: readonly ConsoleTranscriptMessage[], live: boolean) => {
      const fresh = trackTranscript(transcriptTrackerRef.current, incoming, live)
      if (fresh.length === 0 || !atBottomRef.current || savedScrollHeightRef.current !== null) return
      pendingScrollKeysRef.current.push(...fresh.map((k) => `transcript:${k}`))
      setFreshTranscriptKeys((prev) => new Set([...prev, ...fresh]))
    },
    [],
  )
  // ISO timestamp of the last successful send; transcript polling only surfaces
  // assistant messages that appeared at or after this minute (string prefix
  // compare works for ISO-8601, transcript.js truncates to 16 chars).
  const lastSendAtRef = useRef<string | null>(null)
  // Active poll timers — cleared on unmount or when a new session is selected.
  const pollTimersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const mutation = useSendConsoleMessageAction()
  const interruptMutation = useInterruptConsoleSessionAction()
  // Per-bubble interrupt state: tracks busy + error per message id.
  const [interruptBusy, setInterruptBusy] = useState<string | null>(null)
  const [interruptError, setInterruptError] = useState<Record<string, string>>({})

  const station = row?.station
  const shortId = row?.id
  const instance = row?.instance
  // SMO-M36/D2 item 1: the composer draft lives in localStorage per session.
  const [draft, setDraft] = usePersistentDraft(draftKey('composer', station, shortId, instance))
  const questionDraftKey = draftKey('question', station, shortId, instance)

  // SMO-M31/11d: نمایش اقدام‌ها — در موبایل در همین ستون (compact)؛ در دسکتاپ فقط
  // وقتی side panel بسته است (وگرنه اقدام‌ها در ستون کناری هستند).
  const isMobile = useIsMobile(768)
  const [sidePanelOpen] = useSidePanelOpen()
  // وقتی دسکتاپ/تبلت و side panel باز: اقدام‌ها در ستون کناری هستند، اینجا نیست.
  const showActionsInChat = isMobile || !sidePanelOpen

  // SMO-M31/11d: فهرست تسک‌ها برای موبایل — فقط در موبایل poll می‌کند.
  const sessionActive = !!(row && row.state !== 'done' && row.state !== 'stopped')
  const { tasks: mobileTasks } = useConsoleTasks(
    station,
    shortId,
    instance,
    sessionActive && isMobile,
  )

  // SMO-M34/C, extended by SMO-M53 fixes card 1: text → server `at` for every
  // user-type turn seen in the transcript. Used to (a) upgrade 'sent'/'queued'
  // ticks to 'delivered' and unpin the bubble at render time — avoids a
  // setState-in-effect while keeping the upgrade reactive to transcript polls
  // — and (b) re-sort that bubble by the server's own timestamp instead of
  // the browser's optimistic one (see `mergedItems` below).
  const transcriptConfirmedAt = useMemo(() => {
    // Value is `undefined` when the transcript confirmed the text but did not
    // carry a usable `at` (older source) — `.has()` still answers (a), while
    // (b) correctly falls back to the bubble's own optimistic `at` via `??`.
    const m = new Map<string, string | undefined>()
    for (const msg of transcriptMessages) {
      if (msg.type === 'user' && msg.text && !m.has(msg.text)) m.set(msg.text, msg.at)
    }
    return m
  }, [transcriptMessages])

  // Merge timeline lines, transcript messages, and sent messages into a
  // single time-sorted list.  Dedupe: a sent bubble whose text already
  // appears verbatim in a timeline line is dropped.  Transcript messages
  // that duplicate a timeline line are also dropped — confirmedTexts covers both.
  const mergedItems = useMemo<MergedItem[]>(() => {
    // Collect SSE line texts in two forms for robust deduplication:
    //  confirmedExact   — exact match (original behaviour)
    //  confirmedTrimmed — trimmed match; also used by layer 4 (contiguous
    //                     paragraph-run check) in isCoveredBySseLines — no extra
    //                     set needed, the function iterates it directly.
    // sseLineAts collects full ISO timestamps from SSE lines; when a transcript
    // message carries the same `at`, they are definitively the same event.
    const confirmedExact = new Set<string>()
    const confirmedTrimmed = new Set<string>()
    const sseLineAts = new Set<string>()
    for (const line of lines) {
      const t = line.text ?? line.detail ?? ''
      if (t) {
        confirmedExact.add(t)
        const trimmed = t.trim()
        if (trimmed) confirmedTrimmed.add(trimmed)
      }
      if (line.at) sseLineAts.add(line.at)
    }
    // Keep confirmedTexts as an alias so other references below are unchanged.
    const confirmedTexts = confirmedExact

    const result: MergedItem[] = []
    for (let i = 0; i < lines.length; i++) {
      result.push({ kind: 'line', line: lines[i], index: i })
    }
    // SMO-M33/4 (#1): a transcript turn can be `type:'user'` — the panel's
    // own message, echoed back by the CLI's transcript — not just
    // `type:'assistant'`. Dedupe those against the optimistic 'sent' bubble
    // so the same message Saeed just typed doesn't render twice.
    const sentTexts = new Set(sentMessages.map((m) => m.text))

    // SMO-M29: messages from transcript polling (SendMessage replies + files).
    // Kept as 'transcript' kind so the files array is accessible in the render.
    for (let i = 0; i < transcriptMessages.length; i++) {
      const m = transcriptMessages[i]
      // Include if it has text that isn't already a confirmed timeline line,
      // OR if it has files (even a silent tool_use turn without text that
      // only produced a file attachment still deserves a card). A user-type
      // turn whose text is already shown as a 'sent' optimistic bubble is
      // not new — it is the CLI's own echo of what we already rendered.
      const isDuplicateOfSent = m.type === 'user' && !!m.text && sentTexts.has(m.text)
      // isCoveredBySseLines uses four layers: exact text, trimmed text,
      // ISO timestamp, and contiguous paragraph-run match — to suppress
      // transcript entries already shown by the SSE timeline, even when texts
      // differ in whitespace or when the timeline joined multiple blocks with \n\n.
      const hasNewText = !!m.text
        && !isCoveredBySseLines(m.text, confirmedExact, confirmedTrimmed, sseLineAts, m.at)
        && !isDuplicateOfSent
      const hasFiles = Array.isArray(m.files) && m.files.length > 0
      if (hasNewText || hasFiles) {
        result.push({ kind: 'transcript', msg: m, index: i })
      }
    }
    for (const msg of sentMessages) {
      if (!confirmedTexts.has(msg.text)) {
        result.push({ kind: 'sent', msg })
      }
    }

    // SMO-M35/I: inject transcript system events, deduped against messages
    // already in `result` so a command that appears as both a system tag and
    // an event does not render twice.
    const displayedMessages = transcriptMessages.map((m) => ({ uuid: m.uuid, text: m.text }))
    const dedupedEvents = dedupeEventsAgainstMessages(transcriptEvents, displayedMessages)
    for (const ev of dedupedEvents) {
      result.push({ kind: 'event', ev })
    }

    function isUserItem(item: MergedItem): boolean {
      return item.kind === 'sent' || (item.kind === 'transcript' && item.msg.type === 'user')
    }

    // Sort ascending by ISO timestamp (string comparison is correct for ISO-8601);
    // ties are broken by compareChatOrder so a user message never renders
    // after a reply stamped with the identical timestamp.
    result.sort((a, b) => {
      let ta: string
      let tb: string
      if (a.kind === 'line') ta = a.line.at
      else if (a.kind === 'transcript') {
        // Use full timestamp from `at` if available; otherwise fall back to
        // truncated `timestamp` with appended seconds for backward compatibility.
        if (a.msg.at) ta = a.msg.at
        else ta = a.msg.timestamp.length >= 16 ? a.msg.timestamp + ':00.000Z' : a.msg.timestamp
      } else if (a.kind === 'event') ta = a.ev.at
      else ta = sentMessageSortAt(a.msg.at, transcriptConfirmedAt.get(a.msg.text))
      if (b.kind === 'line') tb = b.line.at
      else if (b.kind === 'transcript') {
        if (b.msg.at) tb = b.msg.at
        else tb = b.msg.timestamp.length >= 16 ? b.msg.timestamp + ':00.000Z' : b.msg.timestamp
      } else if (b.kind === 'event') tb = b.ev.at
      else tb = sentMessageSortAt(b.msg.at, transcriptConfirmedAt.get(b.msg.text))
      return compareChatOrder({ at: ta, isUser: isUserItem(a) }, { at: tb, isUser: isUserItem(b) })
    })

    return result
  }, [lines, sentMessages, transcriptMessages, transcriptEvents, transcriptConfirmedAt])

  // Filter out state-only heartbeat lines (working/blocked/done with no text).
  // These are session-console state transitions, not user-facing messages.
  // A single indicator at the bottom shows the current state label instead.
  // Lines with actual text content (even state='working') are always kept.
  const displayItems = useMemo<DisplayItem[]>(() => {
    return mergedItems.filter(
      (item) => !(item.kind === 'line' && isStatusOnlyLine(item.line)),
    )
  }, [mergedItems])

  // Derive whether the session is currently producing working-state heartbeats.
  // Used for the elapsed-time calculation only (keeps `workingRunStartedAt` logic clean).
  const isCurrentlyWorking = useMemo(() => {
    if (!lines.length) return false
    const last = lines[lines.length - 1]!
    return isWorkingStatusLine(last)
  }, [lines])

  // Derive the current status state from the last line, if it is a status-only
  // line (working / blocked / done with no text). `null` means no status indicator.
  // This drives the bottom indicator label for all three states.
  const currentStatusState = useMemo((): string | null => {
    if (!lines.length) return null
    const last = lines[lines.length - 1]!
    return isStatusOnlyLine(last) ? (last.state ?? null) : null
  }, [lines])

  // SMO-M35/C: derive the user-facing activity label from the last status line.
  // Uses activityStatus() so raw tool detail is never shown; Persian notes are.
  const currentActivity = useMemo((): ActivityStatus | null => {
    if (!lines.length) return null
    const last = lines[lines.length - 1]!
    if (!isStatusOnlyLine(last)) return null
    return activityStatus(last, {
      tools: chatStrings.activityTools,
      thinking: chatStrings.activityThinking,
      blocked: stateLabelFa('blocked'),
      done: stateLabelFa('done'),
    })
  }, [lines])

  // Find the timestamp of the FIRST line in the current working run so we can
  // show an accurate elapsed time (how long this turn has been running).
  const workingRunStartedAt = useMemo((): string | null => {
    if (!isCurrentlyWorking) return null
    // Walk backwards to find where the working run begins.
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i]!
      if (!isWorkingStatusLine(line)) {
        // lines[i+1] is the first working line in this run.
        return i + 1 < lines.length ? lines[i + 1]!.at : null
      }
    }
    // All lines are working-only.
    return lines[0]?.at ?? null
  }, [isCurrentlyWorking, lines])

  // Live elapsed-time counter — ticks every second while the session is working.
  // `setElapsedSeconds(0)` is called only in the cleanup function (not in the
  // effect body) to satisfy react-hooks/set-state-in-effect. All other calls
  // are inside async setTimeout/setInterval callbacks, never synchronously.
  // `Date.now()` is never called during render (react-hooks/purity rule).
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  useEffect(() => {
    if (!workingRunStartedAt) return
    const startMs = new Date(workingRunStartedAt).getTime()
    const computeElapsed = () => Math.max(0, Math.floor((Date.now() - startMs) / 1000))
    // Initial value: schedule via setTimeout so setState is in a callback,
    // never in the synchronous effect body (a 0ms delay is imperceptible).
    const initTimer = setTimeout(() => { setElapsedSeconds(computeElapsed()) }, 0)
    const intervalId = setInterval(() => { setElapsedSeconds(computeElapsed()) }, 1000)
    return () => {
      clearTimeout(initTimer)
      clearInterval(intervalId)
      setElapsedSeconds(0)
    }
  }, [workingRunStartedAt])

  // ---- SSE connection — same logic as session-detail.tsx ----
  // SMO-M36/F item 6: same silent-reconnect policy as `useConsoleTimeline`
  // (its header comment has the cause) — planned stream ends reconnect
  // without a badge; only SILENT_RECONNECT_FAILURES failed attempts in a row
  // show `disconnected`; only a reply a retry cannot fix is `error`.
  useEffect(() => {
    if (!station || !shortId) return
    let cancelled = false
    let offset = 0
    let failures = 0
    let controller: AbortController | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null

    function scheduleReconnect(failed: boolean) {
      if (cancelled) return
      if (failed) {
        failures += 1
        if (failures >= SILENT_RECONNECT_FAILURES) setStatus('disconnected')
      }
      reconnectTimer = setTimeout(() => void connectOnce(), reconnectDelayMs(failed ? failures : 0))
    }

    async function connectOnce() {
      controller = new AbortController()
      let res: Response
      try {
        const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
        res = await fetch(
          `/api/console/sessions/${station}/${shortId}/timeline?offset=${offset}${instanceParam}`,
          { signal: controller.signal, cache: 'no-store' },
        )
      } catch {
        scheduleReconnect(true)
        return
      }
      if (cancelled) return
      const contentType = res.headers.get('content-type') ?? ''
      if (!contentType.includes('text/event-stream') || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        if (cancelled) return
        if (isDefinitiveTimelineReply(res.status) && data?.error) {
          setStatus('error')
          setErrorMessage(data.error)
          return
        }
        scheduleReconnect(true)
        return
      }
      if (failures < SILENT_RECONNECT_FAILURES) setStatus('live')
      const openedAt = Date.now()
      let received = false
      try {
        for await (const event of parseConsoleSse(res.body, controller.signal)) {
          if (cancelled) return
          if (!received && event.type !== 'retry' && event.type !== 'error') {
            received = true
            failures = 0
            setStatus('live')
          }
          if (event.type === 'line') {
            // SMO-M36/G: live line + reader at the bottom ⇒ "new" (fade +
            // typing + scroll to its start). Scrolled up ⇒ no animation, no scroll.
            if (initialLoadDoneRef.current && atBottomRef.current && savedScrollHeightRef.current === null) {
              const lineId = `${event.line.at}:${event.line.text ?? event.line.detail ?? event.line.state ?? ''}`
              pendingScrollKeysRef.current.push(`line:${lineId}`)
              setNewLineIds((prev) => new Set([...prev, lineId]))
            }
            setLines((prev) => [...prev, event.line])
          } else if (event.type === 'offset') {
            offset = event.offset
            initialLoadDoneRef.current = true
          } else if (event.type === 'closed') {
            if (event.reason === 'stopped') {
              // Session was truly terminated — do not reconnect.
              setStatus('closed-stopped')
              return
            }
            // reason is 'done' or 'max-duration': the session is between
            // turns (or the stream hit its time cap). The process is still
            // alive and waiting for a new message, so reconnect (silently)
            // to pick up any lines that arrive during the next turn.
            scheduleReconnect(false)
            return
          } else if (event.type === 'error') {
            scheduleReconnect(true)
            return
          }
          // 'retry' — the server retries upstream inside the stream; silent.
        }
        if (cancelled) return
        // Ended without `closed` — the proxy's idle cut (silent), unless it
        // died at once and empty.
        const healthy = received || Date.now() - openedAt >= 5_000
        if (healthy) {
          failures = 0
          setStatus('live')
        }
        scheduleReconnect(!healthy)
      } catch {
        if (!cancelled) scheduleReconnect(true)
      }
    }

    void connectOnce()

    return () => {
      cancelled = true
      controller?.abort()
      if (reconnectTimer) clearTimeout(reconnectTimer)
      // Reset to initial state so the next session (or remount) starts clean.
      // Placed in cleanup — not in the effect body — to satisfy the
      // react-hooks/set-state-in-effect rule (synchronous setState in an
      // effect body can cause cascading renders).
      setLines([])
      setErrorMessage(null)
      setStatus('connecting')
      setNewLineIds(new Set())
      initialLoadDoneRef.current = false
    }
  }, [station, shortId, instance])

  // Clear transcript messages, events, olderTail, and pending poll timers
  // when the session changes.
  useEffect(() => {
    return () => {
      for (const t of pollTimersRef.current) clearTimeout(t)
      pollTimersRef.current = []
      setTranscriptMessages([])
      setTranscriptEvents([])
      setOlderTail(TRANSCRIPT_TAIL)
      setLoadingOlder(false)
      setLoadOlderError(null)
      setLastOlderCount(null)
      savedScrollHeightRef.current = null
      lastSendAtRef.current = null
      transcriptTrackerRef.current = newTranscriptTracker()
      pendingScrollKeysRef.current = []
      setFreshTranscriptKeys(new Set())
    }
  }, [station, shortId, instance])

  // SMO-M29: fetch the initial transcript when a session is selected so that
  // files (and SendMessage replies) from before this page load are visible
  // without the user having to send a message first.
  // SMO-M35/J: also wires transcriptEvents from the events[] array.
  useEffect(() => {
    if (!station || !shortId) return
    let cancelled = false
    const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
    void fetch(
      `/api/console/sessions/${station}/${shortId}/transcript?tail=${TRANSCRIPT_TAIL}${instanceParam}`,
      { cache: 'no-store' },
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: ConsoleTranscriptMessage[]; events?: ConsoleTranscriptEvent[] } | null) => {
        if (cancelled) return
        if (Array.isArray(data?.messages)) {
          // SMO-M36/G: the history — known, never fresh.
          trackTranscript(transcriptTrackerRef.current, data!.messages, false)
          setTranscriptMessages(data!.messages)
        }
        if (Array.isArray(data?.events)) setTranscriptEvents(data!.events)
      })
      .catch(() => {
        // Network error on initial load — silent; existing session experience unchanged.
      })
    return () => { cancelled = true }
  }, [station, shortId, instance])

  // Continuous transcript poll — runs every TRANSCRIPT_POLL_MS while the chat is open.
  // Merges new messages into existing state; backs off on consecutive failures (429, etc.)
  // following the same pattern as `use-console-sessions.ts`. Independent of the
  // send-triggered polls below, which still fire at 2/5/12/25 s after a send for fast pickup.
  // SMO-M35/J: uses `olderTail` instead of TRANSCRIPT_TAIL so that a "load older"
  // click does not get reversed by the next background poll. Events are also merged.
  useEffect(() => {
    if (!station || !shortId) return
    let cancelled = false
    let consecutiveFailures = 0
    let timerId: ReturnType<typeof setTimeout> | null = null

    const poll = async () => {
      if (cancelled) return
      const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
      try {
        const res = await fetch(
          `/api/console/sessions/${station}/${shortId}/transcript?tail=${olderTail}${instanceParam}`,
          { cache: 'no-store' },
        )
        if (!cancelled) {
          if (res.status === 429) {
            consecutiveFailures += 1
          } else if (!res.ok) {
            consecutiveFailures += 1
          } else {
            const data = (await res.json().catch(() => null)) as { messages?: ConsoleTranscriptMessage[]; events?: ConsoleTranscriptEvent[] } | null
            if (!cancelled) {
              consecutiveFailures = 0
              const messages = data?.messages
              if (Array.isArray(messages) && messages.length > 0) {
                trackTranscriptResponse(messages, true)
                setTranscriptMessages((prev) => mergeTranscriptMessages(prev, messages))
              }
              const events = data?.events
              if (Array.isArray(events) && events.length > 0) {
                setTranscriptEvents(events)
              }
            }
          }
        }
      } catch {
        if (!cancelled) consecutiveFailures += 1
      }
      if (!cancelled) {
        // Exponential backoff on failure, capped at 30 s.
        const delayMs = consecutiveFailures > 0
          ? Math.min(30_000, TRANSCRIPT_POLL_MS * (1 << Math.min(consecutiveFailures, 4)))
          : TRANSCRIPT_POLL_MS
        timerId = setTimeout(() => { void poll() }, delayMs)
      }
    }

    // Start after a short delay so the SSE connection and initial transcript
    // load can complete first without competing for rate-limit budget.
    timerId = setTimeout(() => { void poll() }, 1_500)

    return () => {
      cancelled = true
      if (timerId) clearTimeout(timerId)
    }
  }, [station, shortId, instance, olderTail, trackTranscriptResponse])

  // SMO-M29: poll the transcript endpoint once and update transcriptMessages with
  // any new assistant messages (and their attached files) that arrived after
  // lastSendAt.  Used by doSend below on a staggered schedule (2 s, 5 s, 12 s,
  // 25 s) for fast pickup of replies that arrive soon after a send.
  const pollTranscriptOnce = useCallback(async () => {
    if (!station || !shortId || !lastSendAtRef.current) return
    const sinceMin = lastSendAtRef.current.slice(0, 16) // "2026-11-04T10:30"
    const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
    try {
      const res = await fetch(
        `/api/console/sessions/${station}/${shortId}/transcript?tail=10${instanceParam}`,
        { cache: 'no-store' },
      )
      if (!res.ok) return
      const data = (await res.json().catch(() => null)) as { messages?: ConsoleTranscriptMessage[]; events?: ConsoleTranscriptEvent[] } | null
      const messages = data?.messages
      if (!Array.isArray(messages)) return
      // Surface assistant turns that have text or files and appeared at or
      // after the last send minute.
      const newMessages = messages.filter(
        (m) =>
          m.type === 'assistant' &&
          m.timestamp >= sinceMin &&
          (m.text || (Array.isArray(m.files) && m.files.length > 0)),
      )
      // Merge instead of replace so messages already shown are not erased.
      if (newMessages.length > 0) {
        trackTranscriptResponse(newMessages, true)
        setTranscriptMessages((prev) => mergeTranscriptMessages(prev, newMessages))
      }
      const events = data?.events
      if (Array.isArray(events) && events.length > 0) {
        setTranscriptEvents(events)
      }
    } catch {
      // Network error — silent; the user can open the transcript dialog.
    }
  }, [station, shortId, instance, trackTranscriptResponse])

  // SMO-M29/6B: poll for a pending question every 3 s while the session is
  // blocked. Stops as soon as the session is no longer blocked OR the upstream
  // returns 204 (no question). Re-starts if the session becomes blocked again.
  // SMO-M29/7 fix: AskUserQuestion sets state='working' + status='waiting',
  // NOT state='blocked'. Both shapes must start the question poll.
  const isBlocked = row?.state === 'blocked' || row?.status === 'waiting'
  useEffect(() => {
    // When not blocked (or no session selected) the cleanup below resets all
    // question state. No synchronous setState in the body — that pattern
    // triggers the react-hooks/set-state-in-effect rule.
    if (!station || !shortId || !isBlocked) return

    let cancelled = false

    async function poll() {
      if (cancelled || !station || !shortId) return
      try {
        const result = await fetchQuestion(station, shortId, instance)
        if (cancelled) return
        if (result === null) {
          // No question pending — keep polling; the blocked state may surface
          // a question on the next tick (the session is still blocked).
          setQuestionResult(null)
        } else {
          // New question arrived. If the snapshot is the same, leave the user's
          // existing selection intact (and clamp the step defensively); otherwise
          // reset to step 0 with a fresh selection.
          setQuestionResult((prev) => {
            if (prev?.snapshot !== result.snapshot) {
              // SMO-M36/D2 item 1: a question seen before (another manager was
              // open, or the browser was closed) gets its stored answer back.
              const saved = readQuestionDraft(questionDraftKey, result.snapshot)
              setQuestionStep(saved ? clampStep(saved.step, result.questions.length) : 0)
              setQuestionSelections(saved?.selections ?? new Map())
              setQuestionOtherSelected(saved?.otherSelected ?? new Set())
              setQuestionFreeTexts(saved?.freeTexts ?? new Map())
              setQuestionError(null)
            } else {
              // Snapshot unchanged: keep step, but clamp in case count changed.
              setQuestionStep((s) => clampStep(s, result.questions.length))
            }
            return result
          })
        }
      } catch {
        // Network/upstream error — silent; don't clear an existing question.
      }
    }

    void poll() // immediate first tick
    questionPollRef.current = setInterval(() => { void poll() }, 3_000)

    return () => {
      cancelled = true
      if (questionPollRef.current) {
        clearInterval(questionPollRef.current)
        questionPollRef.current = null
      }
      // Reset question state when no longer blocked or when the session changes.
      // Runs in cleanup (not effect body) to avoid react-hooks/set-state-in-effect.
      setQuestionResult(null)
      setQuestionStep(0)
      setQuestionSelections(new Map())
      setQuestionOtherSelected(new Set())
      setQuestionFreeTexts(new Map())
      setQuestionError(null)
    }
  }, [station, shortId, instance, isBlocked, questionDraftKey])

  // SMO-M36/D2 item 1: persist the open question card's answer. Only while a
  // question is shown — the poll's cleanup resets the state when the session
  // briefly leaves `blocked`, and that must not wipe the stored draft.
  useEffect(() => {
    if (!questionResult) return
    writeQuestionDraft(questionDraftKey, {
      snapshot: questionResult.snapshot,
      step: questionStep,
      selections: questionSelections,
      otherSelected: questionOtherSelected,
      freeTexts: questionFreeTexts,
    })
  }, [questionDraftKey, questionResult, questionStep, questionSelections, questionOtherSelected, questionFreeTexts])

  // SMO-M35/J: "پیام‌های قبلی" — load one step of older transcript history.
  // Saves scrollHeight before the fetch so the layout effect can restore the
  // scroll position after the new messages render.
  const loadOlderMessages = useCallback(async () => {
    if (!station || !shortId || loadingOlder) return
    const nextTail = nextOlderTail(olderTail)
    if (nextTail === olderTail) return // already at max
    const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
    // Save scroll position BEFORE the fetch so the layout effect can restore it.
    const node = scrollRef.current
    if (node) savedScrollHeightRef.current = node.scrollHeight
    // The user is scrolled to some point above the bottom; keep it that way.
    atBottomRef.current = false
    setLoadingOlder(true)
    setLoadOlderError(null)
    try {
      const res = await fetch(
        `/api/console/sessions/${station}/${shortId}/transcript?tail=${nextTail}${instanceParam}`,
        { cache: 'no-store' },
      )
      if (!res.ok) throw new Error('server error')
      const data = (await res.json().catch(() => null)) as { messages?: ConsoleTranscriptMessage[]; events?: ConsoleTranscriptEvent[] } | null
      const messages = data?.messages ?? []
      // SMO-M36/G: older history — known, never fresh.
      trackTranscript(transcriptTrackerRef.current, messages, false)
      setTranscriptMessages((prev) => mergeTranscriptMessages(prev, messages))
      if (Array.isArray(data?.events) && data!.events.length > 0) {
        setTranscriptEvents(data!.events)
      }
      setLastOlderCount(messages.length)
      setOlderTail(nextTail)
    } catch {
      // If the fetch failed, discard the saved height so the layout effect
      // does not misfire on the next render.
      savedScrollHeightRef.current = null
      setLoadOlderError(olderHistoryStrings.loadOlderError)
    } finally {
      setLoadingOlder(false)
    }
  }, [station, shortId, instance, olderTail, loadingOlder])

  // Auto-scroll: keep the viewport at the bottom while new content arrives,
  // but let the user scroll up without being yanked back (atBottomRef).
  const onScroll = useCallback(() => {
    const node = scrollRef.current
    if (!node) return
    const distance = node.scrollHeight - node.scrollTop - node.clientHeight
    atBottomRef.current = distance <= 56
  }, [])

  useLayoutEffect(() => {
    const node = scrollRef.current
    if (!node) return
    // SMO-M35/J: when older messages were just loaded, restore the viewport to
    // the same visual position (the message the user was reading stays visible).
    // `savedScrollHeightRef` is set by the "load older" handler BEFORE the fetch
    // resolves, so the ref is non-null exactly when older content was prepended.
    if (savedScrollHeightRef.current !== null) {
      const delta = node.scrollHeight - savedScrollHeightRef.current
      node.scrollTop += delta
      savedScrollHeightRef.current = null
      pendingScrollKeysRef.current = []
      return
    }
    // SMO-M36/G: a fresh message arrived while the reader was at the bottom ⇒
    // smooth-scroll to its START (not its end), so a long reply is read from
    // the top while it types. Its final height is reserved (`TypedMessage`),
    // so the target is exact. A pending key whose item is not rendered (e.g.
    // a transcript turn deduped against the timeline) is simply skipped.
    const pending = pendingScrollKeysRef.current
    if (pending.length > 0) {
      pendingScrollKeysRef.current = []
      const wanted = new Set(pending)
      const target = Array.from(node.querySelectorAll<HTMLElement>('[data-fresh-key]')).find((el) =>
        wanted.has(el.dataset.freshKey ?? ''),
      )
      if (target && atBottomRef.current) {
        const top = node.scrollTop + target.getBoundingClientRect().top - node.getBoundingClientRect().top - 16
        const maxTop = node.scrollHeight - node.clientHeight
        const clamped = Math.max(0, Math.min(top, maxTop))
        // Decide "at bottom" from where the scroll will END — a later effect
        // in the same smooth scroll must not yank the view to the end.
        atBottomRef.current = maxTop - clamped <= 56
        node.scrollTo({ top: clamped, behavior: prefersReducedMotionNow() ? 'auto' : 'smooth' })
        return
      }
    }
    if (atBottomRef.current) {
      node.scrollTop = node.scrollHeight
    }
  // currentStatusState drives the indicator that is part of the scrollable
  // content; scroll when it appears or disappears so the user sees it.
  }, [displayItems.length, currentStatusState, transcriptMessages.length])

  // ---- Send ----
  /**
   * Core send: fires the mutation and manages optimistic bubble + error state.
   * `files` is display-only chip data — the actual paths were already embedded
   * in `text` before this is called, so the StepUp retry path can just call
   * `doSend(pendingText)` without any re-upload.
   */
  const doSend = useCallback(
    (
      text: string,
      files?: { name: string; size: number }[],
      overrideMode?: 'wait' | 'urgent',
      /** SMO-M36/D2: called when the send failed for good (not on step-up). */
      onFailed?: () => void,
    ) => {
      if (!station || !shortId || !text.trim()) return
      const id = `sent-${Date.now()}`
      setSentMessages((prev) => [
        ...prev,
        { id, text, at: new Date().toISOString(), files: files?.length ? files : undefined, tick: 'sending' },
      ])
      setSendError(null)
      // SMO-M35/B: read the current send mode at call time (not render time)
      // so the callback closure does not need to depend on the localStorage store.
      const mode = overrideMode ?? getCurrentSendMode()
      mutation.mutate(
        { station, short: shortId, text, instance, mode },
        {
          onSuccess: (result) => {
            // SMO-M34/C: update tick from delivery outcome.
            const tick = outcomeToTickStatus(result)
            setSentMessages((prev) =>
              prev.map((m) => m.id === id ? { ...m, tick } : m),
            )
            // Record send time and schedule transcript polls for fast pickup of
            // any SendMessage reply that is invisible in the SSE timeline.
            // Do NOT reset transcriptMessages — the merge helper deduplicates,
            // so pre-existing messages stay visible and new ones are added.
            lastSendAtRef.current = new Date().toISOString()
            for (const t of pollTimersRef.current) clearTimeout(t)
            pollTimersRef.current = [2_000, 5_000, 12_000, 25_000].map((delay) =>
              setTimeout(() => { void pollTranscriptOnce() }, delay),
            )
          },
          onError: (err) => {
            if (err instanceof ConsoleStepUpRequiredError) {
              // Remove the optimistic bubble we added above: once the
              // step-up dialog is confirmed, doSend is called again and
              // adds a fresh bubble. Without this removal the bubble
              // would appear twice (once now, once after unlock).
              setSentMessages((prev) => prev.filter((m) => m.id !== id))
              // Store pending text with paths already embedded so the
              // retry does NOT re-upload the files.
              setPendingText(text)
              setStepUp(err.verbClass)
              return
            }
            // SMO-M34/C: mark bubble as error rather than removing it, so the
            // user can see which message failed to send.
            setSentMessages((prev) =>
              prev.map((m) => m.id === id ? { ...m, tick: 'error' as TickStatus } : m),
            )
            setSendError(err instanceof Error ? err.message : consoleStrings.genericError)
            onFailed?.()
          },
        },
      )
    },
    [station, shortId, instance, mutation, pollTranscriptOnce],
  )

  // ---- AskUserQuestion submit (SMO-M29/6B) ----
  /**
   * Submit the user's selected answers for the current question step (or all
   * questions). `cancel` = true means the user dismissed the question card.
   * On a 409 (question changed) the question card is re-fetched immediately.
   * On a requiresUnlock error the StepUp dialog opens.
   */
  const doAnswerQuestion = useCallback(
    async (cancel: boolean) => {
      if (!station || !shortId || !questionResult) return
      setQuestionBusy(true)
      setQuestionError(null)

      // Build answers array: one entry per question, each entry is the
      // sorted list of selected option indices. SMO-M31/10c: when "دیگر" is
      // chosen for a question, `freeTexts[qi]` carries its trimmed text;
      // `answers[qi]` still carries any REAL options ticked alongside it
      // (checkbox questions may combine both) — convention the service's
      // own `computeAnswerKeys` expects, see `lib/answer.js`.
      const answers = questionResult.questions.map((_, qi) => {
        const sel = questionSelections.get(qi)
        return sel ? Array.from(sel).sort((a, b) => a - b) : []
      })
      const anyOther = questionOtherSelected.size > 0
      const freeTexts = anyOther
        ? questionResult.questions.map((_, qi) =>
            questionOtherSelected.has(qi) ? (questionFreeTexts.get(qi) ?? '').trim() : null,
          )
        : undefined

      const body = cancel
        ? ({ cancel: true, snapshot: questionResult.snapshot } as const)
        : ({ answers, freeTexts, snapshot: questionResult.snapshot } as const)

      try {
        const outcome = await submitAnswer(station, shortId, instance, body)
        setQuestionBusy(false)
        if (typeof outcome === 'object' && 'code' in outcome) {
          // SMO-M33/8 item 2: show a distinct Persian message per upstream
          // 409 reason rather than one generic "پرسش تغییر کرد".
          setQuestionError(questionAnswerErrorFor(outcome.code))
          try {
            const fresh = await fetchQuestion(station, shortId, instance)
            if (fresh) {
              setQuestionResult(fresh)
              // SMO-M33/8 item 3: keep selections when the question itself
              // has not changed (same snapshot). This happens for
              // `question_shape_unknown` and `answer_in_progress` — the
              // question text and options are identical, so the user's
              // choices remain valid. Only reset when the snapshot really
              // changed (a new question was posted or the options changed).
              if (!snapshotUnchanged(questionResult.snapshot, fresh.snapshot)) {
                setQuestionStep(0)
                setQuestionSelections(new Map())
                setQuestionOtherSelected(new Set())
                setQuestionFreeTexts(new Map())
              } else {
                // SMO-M33/11: snapshot unchanged — stay on the last step the
                // user was on (they just tried to submit from there). Clamp
                // defensively in case question count shifted.
                setQuestionStep((s) => clampStep(s, fresh.questions.length))
              }
              // Selections preserved as-is when snapshot unchanged.
            } else {
              // 204 — question cleared while we were waiting; treat as done.
              setQuestionResult(null)
              setQuestionStep(0)
              setQuestionSelections(new Map())
              setQuestionOtherSelected(new Set())
              setQuestionFreeTexts(new Map())
              setQuestionError(null)
            }
          } catch {
            // silent; next scheduled poll will pick it up
          }
          return
        }
        // Success (or cancel accepted) — clear the question card and its draft.
        writeDraft(questionDraftKey, null)
        setQuestionResult(null)
        setQuestionStep(0)
        setQuestionSelections(new Map())
        setQuestionOtherSelected(new Set())
        setQuestionFreeTexts(new Map())
        setQuestionError(null)
      } catch (err) {
        setQuestionBusy(false)
        const errAny = err as Error & { requiresUnlock?: boolean }
        if (errAny.requiresUnlock) {
          setPendingText('__question_answer__')
          setStepUp('write')
          return
        }
        setQuestionError(errAny instanceof Error ? errAny.message : chatStrings.questionCardError)
      }
    },
    [station, shortId, instance, questionResult, questionSelections, questionOtherSelected, questionFreeTexts, questionDraftKey],
  )

  /**
   * Upload all pending attachments sequentially, build the final message text
   * (appending `پیوست‌ها:\n- <path>` lines), then call `doSend`.
   * Clears the attachment chips on success; sets `uploadError` on failure.
   * This is the outer entry-point from the Composer's send button.
   */
  const send = useCallback(async () => {
    const text = draft.trim()
    const files = attachedFiles
    // SMO-M36/D2 item 1: the draft is cleared as the message leaves; if the
    // send then fails, the typed text comes back (unless something new was typed).
    const typed = draft
    const restoreDraft = () => setDraft((cur) => (cur.trim() ? cur : typed))
    if (!text && files.length === 0) return
    if (!station || !shortId) return

    if (files.length > 0) {
      setUploadBusy(true)
      setUploadError(null)
      const uploaded: { path: string; name: string; size: number }[] = []
      try {
        for (const att of files) {
          const result = await uploadFile(station, shortId, instance, att.file)
          uploaded.push(result)
        }
      } catch (err) {
        setUploadBusy(false)
        setUploadError(err instanceof Error ? err.message : chatStrings.uploadError)
        return
      }
      setUploadBusy(false)
      setAttachedFiles([])

      const pathLines = uploaded.map((u) => `- ${u.path}`).join('\n')
      const finalText = text
        ? `${text}\n\nپیوست‌ها:\n${pathLines}`
        : `پیوست‌ها:\n${pathLines}`
      setDraft('')
      doSend(finalText, uploaded.map((u) => ({ name: u.name, size: u.size })), undefined, restoreDraft)
      return
    }

    setDraft('')
    doSend(text, undefined, undefined, restoreDraft)
  }, [draft, setDraft, attachedFiles, station, shortId, instance, doSend, setUploadBusy, setUploadError, setAttachedFiles])

  // SMO-M35/B: "توقف کار و ارسال پیام" — interrupt the session, then re-send.
  // `msgId` identifies the bubble so we can track its busy/error state without
  // a shared flag (multiple queued messages can each have their own button).
  const doInterruptAndSend = useCallback(
    (msgId: string, text: string) => {
      if (!station || !shortId || interruptBusy) return
      setInterruptBusy(msgId)
      setInterruptError((prev) => { const n = { ...prev }; delete n[msgId]; return n })
      interruptMutation.mutate(
        { station, short: shortId, instance },
        {
          onSuccess: () => {
            setInterruptBusy(null)
            // Re-send the same text with mode:'urgent' so it goes through
            // even if the session is briefly busy after the interrupt.
            doSend(text, undefined, 'urgent')
          },
          onError: (err) => {
            setInterruptBusy(null)
            setInterruptError((prev) => ({ ...prev, [msgId]: err instanceof Error ? err.message : queuedMessageStrings.interruptError }))
          },
        },
      )
    },
    [station, shortId, instance, interruptBusy, interruptMutation, doSend],
  )

  // SMO-M36/D2 item 2: the composer's send button turns into «توقف» while the
  // session works and the box is empty — the same `/interrupt` verb the queued
  // bubble's «توقف کار و ارسال پیام» uses, without the re-send. A step-up 403
  // goes through the same StepUpDialog as a send and retries after unlock.
  const doInterrupt = useCallback(() => {
    if (!station || !shortId || interruptMutation.isPending) return
    setSendError(null)
    interruptMutation.mutate(
      { station, short: shortId, instance },
      {
        onSuccess: () => onSessionMutated?.(),
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setPendingText(INTERRUPT_PENDING)
            setStepUp(err.verbClass)
            return
          }
          setSendError(err instanceof Error ? err.message : queuedMessageStrings.interruptError)
        },
      },
    )
  }, [station, shortId, instance, interruptMutation, onSessionMutated])

  // Auto-grow for the "دیگر" free-text textarea in the question card.
  // `questionFreeTexts` is a new Map reference on every change (see the
  // `setQuestionFreeTexts` usages), so this effect re-runs correctly.
  useEffect(() => {
    const node = otherTextareaRef.current
    if (!node) return
    // Cap at 25% of viewport — smaller than the composer's 45% because the
    // question card itself takes significant vertical space.
    const maxH = Math.round(window.innerHeight * 0.25)
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, maxH)}px`
  }, [questionFreeTexts, questionStep])

  if (!row || !station || !shortId) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {consoleStrings.selectAny}
      </div>
    )
  }

  const isInputLocked = INPUT_LOCKED_STATES.has(row.state ?? '')
  // `hasOpenQuestion` is the ACTUAL "is there a question to answer" signal:
  // `status === 'waiting'` (the CLI's own AskUserQuestion-pending flag, true
  // even before the poll below has resolved) OR the real `GET .../question`
  // result this component polls for while blocked (`questionResult` — the
  // strongest evidence, the very same `state.block` the backend's
  // `question_open` 409 reads). When true the question card occupies the
  // bottom slot and the Composer is hidden.
  const hasOpenQuestion = row?.status === 'waiting' || Boolean(questionResult && questionResult.questions.length > 0)
  // Same fallback chain session-actions.tsx uses for its dialogs.
  const sessionTitle = row.name ?? row.sessionId ?? shortId

  return (
    <div className="flex h-full min-w-0 flex-col">

      {/* ---- SMO-M36/A: سرصفحه‌ی گفتگو — the AI Chat page's `<Toolbar>`
           (ToolbarHeading `text-lg font-semibold` + ToolbarActions). Not on
           mobile: there the header breadcrumb already carries the name and the
           compact action bar below is the only row the thread can spare. */}
      {!isMobile && (
        <ChatToolbar className="shrink-0 px-6">
          <div className="flex min-w-0 items-center gap-3">
            <ChatToolbarHeading>
              <div dir={textDir(sessionTitle)} className="truncate text-lg font-semibold">
                {sessionTitle}
              </div>
            </ChatToolbarHeading>
          </div>

          <ChatToolbarActions>
            {/* TODO (Metronic): <ShareDialog /> — no model for sharing a
                session with someone outside the panel. */}
          </ChatToolbarActions>
        </ChatToolbar>
      )}

      {/* ---- SMO-M31/11d: نوار اقدام‌ها — در موبایل compact (منوی …)، در دسکتاپ با
           side panel بسته full، با side panel باز نمایش نمی‌شود (در ستون کناری است). */}
      {showActionsInChat && (
        <SessionActions
          row={row}
          onBack={onBack}
          onSessionMutated={onSessionMutated}
          connStatus={status}
          variant={isMobile ? 'compact' : 'full'}
        />
      )}

      {/* ---- Timeline: AI Chat thread ---- */}
      {/* app/ai/chat/page.tsx: `<ChatMessages className="flex-1 overflow-y-auto px-6 py-4">`,
          whose own root is `flex flex-col h-full overflow-y-auto space-y-3.5`. */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="kt-scrollable-y-auto min-h-0 grow overflow-x-hidden overflow-y-auto px-6 py-4"
      >
        <div className="space-y-3.5">
          {/* SMO-M35/J: "پیام‌های قبلی" — appears at the very top of the list.
               When more history might be available: a ghost button (+ optional
               error line). When we have reached the beginning: a small centred
               label "ابتدای گفتگو". Only shown once a session is selected. */}
          {station && shortId && (() => {
            const atBeginning =
              lastOlderCount !== null &&
              !hasMoreOlder(olderTail, olderTail, lastOlderCount)
            const canLoadMore =
              olderTail < OLDER_HISTORY_MAX_TAIL && !atBeginning
            if (atBeginning) {
              return (
                <p className="py-2 text-center text-xs text-muted-foreground">
                  {olderHistoryStrings.beginningOfConversation}
                </p>
              )
            }
            if (canLoadMore || loadingOlder) {
              return (
                <div className="flex flex-col items-center gap-1 pb-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={loadingOlder}
                    onClick={() => { void loadOlderMessages() }}
                    className="text-xs text-muted-foreground"
                  >
                    <KeenIcon icon="arrow-up" className="me-1 h-3 w-3" />
                    {loadingOlder ? '…' : olderHistoryStrings.loadOlderButton}
                  </Button>
                  {loadOlderError && (
                    <p className="text-xs text-destructive">{loadOlderError}</p>
                  )}
                </div>
              )
            }
            return null
          })()}

          {lines.length === 0 && status !== 'error' && status !== 'connecting' && (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {consoleStrings.timelineEmpty}
            </p>
          )}
          {status === 'error' && errorMessage && (
            <p className="py-8 text-center text-xs text-destructive">{errorMessage}</p>
          )}

          {/* Time-sorted merge of timeline lines ("in") and sent messages ("out").
               Working-status-only heartbeats are filtered out before this map;
               the single animated indicator is rendered after the list.
               SMO-M35/B: pinned sent messages (tick 'sending'/'sent'/'queued')
               are skipped here and rendered after the list (before Status). */}
          {displayItems.map((item) => {
            if (item.kind === 'sent') {
              const { msg } = item
              // SMO-M35/B, fixed by SMO-M53 fixes card 1: skip pinned bubbles —
              // they are rendered after the list — but a transcript-confirmed
              // message is never pinned, even if its own tick poll never
              // settled to 'delivered'.
              const confirmed = transcriptConfirmedAt.has(msg.text)
              if (pinQueuedMessage(msg, confirmed)) return null
              return (
                <ChatMessageFrame
                  key={msg.id}
                  side="user"
                  meta={
                    <>
                      {formatMessageTimeFa(msg.at)}
                      {/* SMO-M34/C: transcript confirmation upgrades tick to 'delivered' */}
                      <DeliveryTick tick={effectiveTick(msg.tick, confirmed)} />
                    </>
                  }
                >
                  <SentMessageBody msg={msg} />
                </ChatMessageFrame>
              )
            }

            // SMO-M35/I: system event from transcriptEvents — hook warnings,
            // qa, agent spawns, slash commands, summaries, interrupts.
            if (item.kind === 'event') {
              return (
                <SystemEventCard key={`event-${item.ev.uuid ?? item.ev.at}-${item.ev.kind}`} ev={item.ev} />
              )
            }

            // SMO-M29: transcript message — may carry files from SendUserFile.
            // SMO-M33/4 (#1): a transcript turn can be `type:'user'` (the
            // panel's own message, echoed back from the CLI's transcript —
            // see `stripPastedContent` in transcript.js) — render that as an
            // "out" bubble, same visual language as `kind:'sent'`.
            //
            // SMO-M33/12 (#2): `type:'user'` turns can also carry CLI-injected
            // system tags (task-notification, system-reminder,
            // cross-session-message, …) rather than user-typed text. These are
            // NOT user messages — showing them in a right-aligned user bubble
            // exposes raw XML to the user. When the content is (or contains) a
            // recognised system tag, route it through SystemTagsView like an
            // assistant turn. Only genuine user text becomes a user bubble.
            if (item.kind === 'transcript') {
              const { msg, index: tIdx } = item
              const at = msg.at ?? (msg.timestamp.length >= 16 ? msg.timestamp + ':00.000Z' : msg.timestamp)
              const timeStr = formatMessageTimeFa(at)
              const isUserTurn = msg.type === 'user'
              // A `type:'user'` turn that is actually CLI-injected XML should
              // be rendered as an assistant-style bubble, not a user bubble.
              // Prefer the server-computed `systemInjected` flag (SMO-M34/E):
              // the server decides BEFORE stripping paste wrappers, so it has
              // the correct raw data.  Fall back to the client-side
              // `containsSystemTags` only when talking to an older server that
              // did not set the field.
              const renderAsUser = isUserTurn && (msg.systemInjected !== undefined ? !msg.systemInjected : !containsSystemTags(msg.text))
              // SMO-M36/A: the copy bar belongs to genuine assistant text only —
              // not to the user's echo, not to a CLI-injected system-tag turn.
              const showActions = !isUserTurn && msg.text.trim().length > 0
              // SMO-M36/G: arrived live at the bottom ⇒ fade in; plain assistant
              // text (no CLI system tags) also types in, then is plain Markdown.
              const tKey = transcriptMessageKey(msg)
              const isFresh = freshTranscriptKeys.has(tKey)
              return (
                <FadeInMessage key={`transcript-${tIdx}`} animate={isFresh} freshKey={`transcript:${tKey}`}>
                <ChatMessageFrame
                  side={renderAsUser ? 'user' : 'assistant'}
                  actions={showActions ? <ChatMessageActions text={msg.text} /> : undefined}
                  meta={
                    <>
                      {timeStr}
                      {/* SMO-M34/D: tick only on genuine user bubbles (renderAsUser),
                           not on task-notification / system-tag turns that are
                           type:'user' but rendered as assistant-style cards. */}
                      {renderAsUser && <DeliveryTick tick="delivered" />}
                    </>
                  }
                >
                      {msg.text && (
                        renderAsUser ? (
                          // Genuine user text, echoed back from the CLI's
                          // transcript — plain text, no system-tag parsing.
                          // SMO-M34/A: containsSystemTags ignores tags inside
                          // <pasted_content>, so a paste with a task-notification
                          // stays in the user (blue) bubble.
                          <p dir={textDir(msg.text)} className="whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          // SMO-M30/5 / SMO-M33/12: assistant turns AND
                          // system-tag user turns go through SystemTagsView,
                          // which renders recognised tags as compact Persian
                          // cards and falls through to <Markdown> for plain text.
                          <TypedMessage
                            text={msg.text}
                            animate={isFresh && !containsSystemTags(msg.text)}
                            final={<SystemTagsView text={msg.text} />}
                          />
                        )
                      )}
                      {Array.isArray(msg.files) && msg.files.length > 0 && (
                        <FileAttachments
                          files={msg.files}
                          station={station}
                          shortId={shortId}
                          instance={instance}
                        />
                      )}
                </ChatMessageFrame>
                </FadeInMessage>
              )
            }

            const { line, index } = item
            const timeStr = formatMessageTimeFa(line.at)
            const lineId = `${line.at}:${line.text ?? line.detail ?? line.state ?? ''}`
            const isNewLine = newLineIds.has(lineId)

            // SMO-M35/K: use renderableLine() — eliminates empty-state bubbles
            // and English tool-output bubbles (card C surfaces those in the
            // bottom status line instead).
            const renderMode = renderableLine(line)

            if (renderMode === 'hidden') return null

            if (renderMode === 'pill') {
              // Compact centred state pill for stopped/failed with no text.
              return (
                <div key={lineKey(line, index)} className="flex justify-center">
                  <span className="rounded-full bg-muted/50 px-3 py-0.5 text-[0.6875rem] text-muted-foreground">
                    {stateLabelFa(line.state ?? '')}
                  </span>
                </div>
              )
            }

            // 'bubble' — full assistant bubble.
            const bodyText = bubbleBodyText(line)
            const secondary = secondaryDetail(line)

            // Assistant bubble — AI Chat chat-message.tsx's `!isUser` branch.
            return (
              <FadeInMessage key={lineKey(line, index)} animate={isNewLine} freshKey={`line:${lineId}`}>
                <ChatMessageFrame
                  side="assistant"
                  actions={bodyText.trim().length > 0 ? <ChatMessageActions text={bodyText} /> : undefined}
                  meta={timeStr}
                >
                      {line.state && (
                        <p className="mb-0.5 text-[0.6875rem] text-muted-foreground">
                          {stateLabelFa(line.state)}
                        </p>
                      )}
                      {/* SMO-M30/3b: session console lines can contain markdown.
                          New lines (arrived after initial load) get the typing effect.
                          SMO-M35/K: body is line.text only; detail is secondary text. */}
                      <TypedMessage text={bodyText} animate={isNewLine} />
                      {secondary && (
                        <p
                          dir={textDir(secondary.display)}
                          title={secondary.full}
                          className="mt-1 break-words text-[0.6875rem] text-muted-foreground"
                        >
                          {secondary.display}
                        </p>
                      )}
                </ChatMessageFrame>
              </FadeInMessage>
            )
          })}

          {/* ── SMO-M35/B: Pinned sent messages — rendered after all timeline items,
               always at the bottom. These are messages in transit (tick
               'sending'/'sent'/'queued') that have not yet reached a terminal
               state. The interrupt button appears on 'sent'/'queued' bubbles
               when the session is working, allowing the user to stop the
               current tool call and re-send urgently.
               The bubble shape follows the same markup as the sent bubbles
               above — only the toolbar row is added (Metronic chat-message.tsx
               pattern: `flex items-center gap-1 mt-3 pt-3 border-t`). */}
          {sentMessages
            .filter((msg) => pinQueuedMessage(msg, transcriptConfirmedAt.has(msg.text)))
            .map((msg) => {
            const tick = effectiveTick(msg.tick, transcriptConfirmedAt.has(msg.text))
            const canInterrupt = (tick === 'sent' || tick === 'queued') && row?.state === 'working'
            const isBusy = interruptBusy === msg.id
            const errText = interruptError[msg.id]
            return (
              <ChatMessageFrame
                key={msg.id}
                side="user"
                meta={
                  <>
                    {formatMessageTimeFa(msg.at)}
                    <DeliveryTick tick={tick} />
                  </>
                }
                actions={
                  // Interrupt toolbar — Metronic chat-message.tsx bubble toolbar pattern.
                  // Only shown when the interrupt action is available.
                  canInterrupt ? (
                      <div className="mt-3 flex items-center gap-1 border-t border-primary-foreground/20 pt-3">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy || !!interruptBusy}
                          onClick={() => doInterruptAndSend(msg.id, msg.text)}
                          title={errText ?? queuedMessageStrings.interruptAndSend}
                          aria-label={errText ?? queuedMessageStrings.interruptAndSend}
                          className="h-6 gap-1 px-2 text-[0.65rem] text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground disabled:opacity-50"
                        >
                          {isBusy ? (
                            <>
                              <KeenIcon icon="time" className="animate-pulse text-[0.65rem]" />
                              {queuedMessageStrings.interrupting}
                            </>
                          ) : (
                            <>
                              <KeenIcon icon="stop" className="text-[0.65rem]" />
                              {queuedMessageStrings.interruptAndSend}
                            </>
                          )}
                        </Button>
                        {errText && (
                          <span className="text-[0.6rem] text-warning/90">{errText}</span>
                        )}
                      </div>
                  ) : undefined
                }
              >
                <SentMessageBody msg={msg} />
              </ChatMessageFrame>
            )
          })}

          {/* ── Status indicator — always last, never inline in the timeline ──
               Rendered here (inside the scrollable space-y-3.5 div) so the
               auto-scroll picks it up when it appears. Shown for working,
               blocked, and done state-only lines (no text). Spinner + elapsed
               time are shown for the working state only. */}
          {/* SMO-M35/C: label comes from activityStatus() — raw tool detail is
               never shown; Persian notes pass through; working+empty → thinking. */}
          {currentStatusState !== null && currentActivity !== null && (
            <div className="flex justify-center py-2">
              <div
                className="flex items-center gap-2.5 rounded-full bg-primary/5 px-4 py-1.5 ring-1 ring-primary/15"
                title={currentActivity.fullLabel}
              >
                {currentStatusState === 'working' && <WorkingSpinnerSvg />}
                <span className="text-xs font-medium text-primary">
                  {currentActivity.label}
                </span>
                {currentStatusState === 'working' && elapsedSeconds > 0 && (
                  <span dir="ltr" className="text-xs text-muted-foreground">
                    {formatElapsedTimeFa(elapsedSeconds)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---- Send error ---- */}
      {sendError && (
        <div className="shrink-0 px-4 pb-1">
          <p dir={textDir(sendError ?? '')} className="text-xs text-destructive">{sendError}</p>
        </div>
      )}

      {/* ---- AskUserQuestion card (SMO-M29/6B) ---- */}
      {/* Shown when the session is blocked and a question is waiting. Sits above
          the Composer so the user can answer without scrolling. */}
      {questionResult && questionResult.questions.length > 0 && (() => {
        const q = questionResult.questions[questionStep]
        if (!q) return null
        // SMO-M33/8 item 1: null means shape is unresolved — render as radio,
        // never silently as checkboxes. Only true means multi-select.
        const isMulti = resolveIsMulti(q.multiSelect)
        const shapeUnknown = isShapeUnknown(q.multiSelect)
        const sel = questionSelections.get(questionStep) ?? new Set<number>()
        const total = questionResult.questions.length

        function toggleOption(idx: number) {
          setQuestionSelections((prev) => {
            const next = new Map(prev)
            const cur = new Set(next.get(questionStep) ?? [])
            if (isMulti) {
              if (cur.has(idx)) cur.delete(idx)
              else cur.add(idx)
            } else {
              cur.clear()
              cur.add(idx)
            }
            next.set(questionStep, cur)
            return next
          })
          if (!isMulti) {
            // Radio is exclusive — picking a real option deselects "دیگر" for
            // this question (SMO-M31/10c).
            setQuestionOtherSelected((prev) => {
              if (!prev.has(questionStep)) return prev
              const next = new Set(prev)
              next.delete(questionStep)
              return next
            })
          }
        }

        /** Toggle (checkbox) or select (radio) the "دیگر" entry for the
         * current question step (SMO-M31/10c). Radio: picking "دیگر" clears
         * any real option already chosen, same exclusivity as the options
         * themselves. Checkbox: "دیگر" coexists with ticked real options. */
        function toggleOther() {
          if (isMulti) {
            setQuestionOtherSelected((prev) => {
              const next = new Set(prev)
              if (next.has(questionStep)) next.delete(questionStep)
              else next.add(questionStep)
              return next
            })
          } else {
            setQuestionSelections((prev) => {
              const next = new Map(prev)
              next.set(questionStep, new Set())
              return next
            })
            setQuestionOtherSelected((prev) => {
              const next = new Set(prev)
              next.add(questionStep)
              return next
            })
          }
        }

        const otherChosen = questionOtherSelected.has(questionStep)
        const otherText = questionFreeTexts.get(questionStep) ?? ''

        // SMO-M33/11: step-by-step navigation helpers.
        // `isLastStep` gates whether the main button is «بعدی» or «ارسال پاسخ».
        const isLastStep = total <= 1 || questionStep === total - 1
        // «بعدی» is disabled until the CURRENT question has an answer.
        const canGoNextStep = !questionBusy &&
          isQuestionAnswered(questionStep, questionSelections, questionOtherSelected, questionFreeTexts)
        // «ارسال پاسخ» requires ALL questions answered (last step only).
        const canSubmit = !questionBusy &&
          questionResult.questions.every((_unused, qi) =>
            isQuestionAnswered(qi, questionSelections, questionOtherSelected, questionFreeTexts))

        return (
          <div className="shrink-0 bg-background/95 px-4 py-3">
            {/* Header */}
            <div className="mb-2 flex items-center gap-2">
              {q.header && (
                <Badge variant="warning" className="shrink-0 text-xs">
                  {q.header}
                </Badge>
              )}
              {total > 1 && (
                <span className="ms-auto text-[0.6875rem] text-muted-foreground">
                  {chatStrings.questionStepOf(questionStep + 1, total)}
                </span>
              )}
            </div>

            {/* Question text */}
            <p dir={textDir(q.question)} className="mb-3 text-sm font-medium text-foreground">
              {q.question}
            </p>

            {/* SMO-M33/8 item 1: shape-unknown note — shown when multiSelect
                is null (the terminal hasn't been read yet). Muted, small,
                not an error, so the user understands it's transient and that
                the radio default is a safe stand-in. */}
            {shapeUnknown && (
              <p className="mb-2 text-[0.6875rem] text-muted-foreground">
                {chatStrings.questionCardShapeUnknownNote}
              </p>
            )}

            {/* Options */}
            <div className="mb-3 flex flex-col gap-1.5">
              {q.options.map((opt, idx) => {
                const chosen = sel.has(idx)
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={questionBusy}
                    onClick={() => toggleOption(idx)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-start transition-colors
                      ${chosen
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border bg-card hover:border-primary/40 hover:bg-accent/30'
                      }
                      ${questionBusy ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                  >
                    {/* Radio/checkbox indicator */}
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-${isMulti ? 'sm' : 'full'} border-2 transition-colors
                        ${chosen ? 'border-primary bg-primary' : 'border-muted-foreground/40'}`}
                    >
                      {chosen && (
                        <span className={`${isMulti ? 'h-2.5 w-2.5' : 'h-2 w-2'} rounded-${isMulti ? 'xs' : 'full'} bg-white`} />
                      )}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-foreground">{opt.label}</span>
                      {opt.description && (
                        <span className="text-xs text-muted-foreground">{opt.description}</span>
                      )}
                    </span>
                  </button>
                )
              })}

              {/* "دیگر" free-text option (SMO-M31/10c) — same look as a real
                  option, but its index (`q.options.length`) is synthetic:
                  never sent as an answer index, only via `freeTexts`. The
                  text `Input` is a SIBLING of the toggle `<button>`, never
                  its descendant — a `<button>` may not contain interactive
                  content (HTML content model), and an `<input>` inside one
                  risks focus/click bugs across browsers. */}
              <div
                className={`flex w-full flex-col gap-2 rounded-lg border px-3 py-2.5 transition-colors
                  ${otherChosen ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border bg-card'}`}
              >
                <button
                  type="button"
                  disabled={questionBusy}
                  onClick={toggleOther}
                  className={`flex w-full items-start gap-3 text-start
                    ${questionBusy ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-${isMulti ? 'sm' : 'full'} border-2 transition-colors
                      ${otherChosen ? 'border-primary bg-primary' : 'border-muted-foreground/40'}`}
                  >
                    {otherChosen && (
                      <span className={`${isMulti ? 'h-2.5 w-2.5' : 'h-2 w-2'} rounded-${isMulti ? 'xs' : 'full'} bg-white`} />
                    )}
                  </span>
                  <span className="text-sm font-semibold text-foreground">{chatStrings.questionCardOtherOption}</span>
                </button>
                {otherChosen && (
                  /* Auto-grow textarea — same pattern as composer.tsx.
                     `dir="auto"` determines paragraph direction from content;
                     `unicodeBidi: plaintext` applies bidi per-paragraph so
                     a Persian sentence that ends in English characters does
                     not shift the entire box to LTR (the BiDi bug that
                     affected the previous single-line <Input>). */
                  <Textarea
                    ref={otherTextareaRef}
                    dir="auto"
                    rows={1}
                    autoFocus
                    disabled={questionBusy}
                    maxLength={4000}
                    value={otherText}
                    placeholder={chatStrings.questionCardOtherPlaceholder}
                    style={{ unicodeBidi: 'plaintext' }}
                    className="min-h-7 resize-none overflow-y-auto rounded border border-border bg-transparent px-2 py-1 text-sm leading-6 shadow-none focus-visible:ring-1 disabled:opacity-60"
                    onChange={(e) => {
                      const value = e.target.value
                      setQuestionFreeTexts((prev) => {
                        const next = new Map(prev)
                        next.set(questionStep, value)
                        return next
                      })
                    }}
                  />
                )}
              </div>
            </div>

            {/* Error */}
            {questionError && (
              <p dir={textDir(questionError ?? '')} className="mb-2 text-xs text-destructive">{questionError}</p>
            )}

            {/* Action buttons — SMO-M33/11: «بعدی» on non-last steps, «ارسال پاسخ»
                on the last. «قبلی» appears from the second question on. «رد کردن»
                is always present. flex-wrap so all three fit on narrow screens. */}
            <div className="flex flex-wrap gap-2">
              {isLastStep ? (
                <Button
                  size="sm"
                  disabled={!canSubmit}
                  onClick={() => void doAnswerQuestion(false)}
                >
                  {questionBusy ? chatStrings.questionCardSubmitting : chatStrings.questionCardSubmit}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={!canGoNextStep}
                  onClick={() => setQuestionStep((s) => s + 1)}
                >
                  {chatStrings.questionCardNext}
                </Button>
              )}
              {questionStep > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={questionBusy}
                  onClick={() => setQuestionStep((s) => s - 1)}
                >
                  {chatStrings.questionCardPrev}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={questionBusy}
                onClick={() => void doAnswerQuestion(true)}
              >
                {chatStrings.questionCardCancel}
              </Button>
            </div>
          </div>
        )
      })()}

      {/* ---- SMO-M31/11d: فهرست تسک‌ها در موبایل — تاشو، بالای composer، فقط وقتی تسکی هست ---- */}
      {isMobile && mobileTasks.length > 0 && (
        <div className="shrink-0 border-t border-border px-4 py-2">
          <TaskListCard tasks={mobileTasks} collapsible defaultCollapsed={false} />
        </div>
      )}

      {/* ---- Composer — hidden while a question card is open (the card itself
           takes the bottom slot); returns when the card is dismissed/answered.
           When the session is waiting for an ordinary message, the status is
           surfaced as the placeholder instead of the removed banner above. ---- */}
      {!hasOpenQuestion && (
        <div className="shrink-0">
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={send}
            busy={mutation.isPending}
            disabled={isInputLocked}
            disabledReason={isInputLocked ? 'سشن پایان یافته — ارسال پیام ممکن نیست.' : null}
            placeholder={
              isBlocked && !hasOpenQuestion
                ? statusPlaceholder(row)
                : undefined
            }
            attachments={attachedFiles}
            onAttach={(newFiles) =>
              setAttachedFiles((prev) => [
                ...prev,
                ...newFiles.map((f) => ({
                  key: `${f.name}-${f.size}-${Date.now()}-${Math.random()}`,
                  file: f,
                  name: f.name,
                  size: f.size,
                })),
              ])
            }
            onRemoveAttachment={(key) =>
              setAttachedFiles((prev) => prev.filter((a) => a.key !== key))
            }
            uploadBusy={uploadBusy}
            canStop={row.state === 'working' && !isBlocked}
            onStop={doInterrupt}
            stopBusy={interruptMutation.isPending}
          />
          {uploadError && (
            <p className="px-4 pb-2 text-xs text-destructive" role="alert">
              {uploadError}
            </p>
          )}
        </div>
      )}

      {/* دیالوگ‌های Stop/Wake داخل SessionActions هستند (SMO-M31/11d، SMO-M36/D2). */}

      {/* Step-up for send: same pattern as MessageDialog */}
      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => {
          if (!next) {
            setStepUp(null)
            setPendingText(null)
          }
        }}
        verbClass={stepUp ?? 'write'}
        onUnlocked={() => {
          const text = pendingText
          setStepUp(null)
          setPendingText(null)
          if (text === '__question_answer__') {
            // The step-up was triggered by a question answer — retry.
            void doAnswerQuestion(false)
          } else if (text === INTERRUPT_PENDING) {
            doInterrupt()
          } else if (text) {
            doSend(text)
          }
        }}
      />
    </div>
  )
}

// ---- File attachments (SMO-M29) ---- shown below the bubble text when a
// transcript message carries SendUserFile attachments.
// formatFileSize and FileAttachments moved to ./file-attachments.tsx (SMO-M35/G)

// usePrefersReducedMotion moved to ./message-reveal.tsx (SMO-M36/G)

// ── Working indicator ─────────────────────────────────────────────────────────

/**
 * Rotating arc spinner — inspired by Claude's loading mark.
 * Honours `prefers-reduced-motion` via Tailwind's `motion-reduce:` variant.
 */
function WorkingSpinnerSvg({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0 animate-spin motion-reduce:animate-none text-primary"
      style={{ animationDuration: '1.4s', animationTimingFunction: 'linear' }}
    >
      {/* Soft outer ring */}
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.2" />
      {/* Bright arc — the "head" of the spinner */}
      <path d="M9 2 A7 7 0 0 1 16 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {/* Centre dot */}
      <circle cx="9" cy="9" r="2.5" fill="currentColor" />
    </svg>
  )
}

// TypedMessage / FadeInMessage moved to ./message-reveal.tsx (SMO-M36/G)

// ConnBadge به session-actions.tsx منتقل شد (SMO-M31/11d).
