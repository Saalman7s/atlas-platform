'use client'

// The main column — live timeline + "N last messages" button + write-verb
// action toolbar (card A wiring). Streaming consumption follows
// `../chat/components/chat-workspace.tsx`'s own pattern (`fetch` + an
// async-generator SSE parser), with `lib/console/sse.ts`'s `parseConsoleSse`
// standing in for `lib/ai/sse.ts`'s `parseSseEvents` — same shape, this
// feature's own event union.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Badge, Button, KeenIcon } from '@atlas/ui'
import { parseConsoleSse } from '@/lib/console/sse'
import { consoleStrings, relativeTimeFa, stateLabelFa, toPersianDigits } from '../strings'
import { shortenCwd, type ConsoleSessionRow, type ConsoleTimelineLine } from '../types'
import { classifySession } from './session-classify'
import { TranscriptDialog } from './transcript-dialog'
import { MessageDialog } from '../_actions/message-dialog'
import { StopDialog } from '../_actions/stop-dialog'
import { SuccessorDialog } from '../_actions/successor-dialog'
import { WakeDialog } from '../_actions/wake-dialog'
import { consoleActionStrings } from '../_actions/strings'

type ConnStatus = 'connecting' | 'live' | 'disconnected' | 'closed-done' | 'closed-stopped' | 'error'

const TRANSCRIPT_TAIL = 20

/** Terminal states — stop/message are pointless but SuccessorDialog still
 * allowed (the chain may need a new member after the last one finished). */
const TERMINAL_STATES = new Set(['done', 'stopped', 'failed'])

/**
 * Extract the chain CODE from a session name that ends with `(CODE-Mn)`.
 * Returns `''` when the name is absent or doesn't match the pattern.
 * Pattern is the same as `role_addr.py`'s regex (card 30, `must`).
 */
function extractChainCode(name: string | undefined): string {
  if (!name) return ''
  const match = /\(([A-Z][A-Z0-9_-]*)-M\d+\)\s*$/.exec(name)
  return match?.[1] ?? ''
}

export interface SessionDetailProps {
  row: ConsoleSessionRow | null
  onBack?: () => void
  /** Called after a write-verb action succeeded so the parent can re-poll. */
  onSessionMutated?: () => void
}

function lineKey(line: ConsoleTimelineLine, index: number): string {
  return `${line.at}-${index}`
}

export function SessionDetail({ row, onBack, onSessionMutated }: SessionDetailProps) {
  const [lines, setLines] = useState<ConsoleTimelineLine[]>([])
  const [status, setStatus] = useState<ConnStatus>('connecting')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  const [messageOpen, setMessageOpen] = useState(false)
  const [stopOpen, setStopOpen] = useState(false)
  const [successorOpen, setSuccessorOpen] = useState(false)
  const [wakeOpen, setWakeOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const station = row?.station
  const shortId = row?.id
  // کارت ۶۶: instance اختیاری
  const instance = row?.instance

  useEffect(() => {
    if (!station || !shortId) return
    let cancelled = false
    let offset = 0
    let attempt = 0
    let controller: AbortController | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null

    setLines([])
    setErrorMessage(null)
    setStatus('connecting')

    function scheduleReconnect() {
      if (cancelled) return
      setStatus('disconnected')
      attempt += 1
      const delay = Math.min(30_000, 1_000 * 2 ** attempt)
      reconnectTimer = setTimeout(() => void connectOnce(), delay)
    }

    async function connectOnce() {
      controller = new AbortController()
      try {
        // کارت ۶۶: instance اختیاری — بدون آن سرور defaultInstanceKey() می‌گذارد.
        const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
        const res = await fetch(`/api/console/sessions/${station}/${shortId}/timeline?offset=${offset}${instanceParam}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        const contentType = res.headers.get('content-type') ?? ''
        if (!contentType.includes('text/event-stream')) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null
          if (cancelled) return
          setStatus('error')
          setErrorMessage(data?.error ?? consoleStrings.genericError)
          return
        }
        if (!res.body) {
          setStatus('error')
          setErrorMessage(consoleStrings.genericError)
          return
        }
        setStatus('live')
        attempt = 0
        for await (const event of parseConsoleSse(res.body, controller.signal)) {
          if (cancelled) return
          if (event.type === 'line') {
            setStatus('live')
            setLines((prev) => [...prev, event.line])
          } else if (event.type === 'offset') {
            setStatus('live')
            offset = event.offset
          } else if (event.type === 'closed') {
            setStatus(event.reason === 'stopped' ? 'closed-stopped' : 'closed-done')
            return
          } else if (event.type === 'retry') {
            // کارت ۴۰: شکست گذرای upstream — جریان همچنان باز است، فقط
            // نشان «قطع شد» و داده‌ی قبلی؛ دور بعدیِ for-await ادامه می‌دهد،
            // بدون reconnect-from-scratch.
            setStatus('disconnected')
          } else if (event.type === 'error') {
            throw new Error(event.message)
          }
        }
        if (!cancelled) scheduleReconnect()
      } catch {
        if (!cancelled) scheduleReconnect()
      }
    }

    void connectOnce()

    return () => {
      cancelled = true
      controller?.abort()
      if (reconnectTimer) clearTimeout(reconnectTimer)
    }
  }, [station, shortId, instance])

  useLayoutEffect(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTop = node.scrollHeight
  }, [lines.length])

  if (!row || !station || !shortId) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {consoleStrings.selectAny}
      </div>
    )
  }

  const isTerminal = TERMINAL_STATES.has(row.state ?? '')
  const chainCode = extractChainCode(row.name)
  const sessionClass = classifySession(row)
  const isQuestion = sessionClass === 'question'   // blocked + live process → yellow banner
  // SMO-M31/9c: `isQuestion` above is for badge colour only — `classifySession`
  // maps EVERY `state === 'blocked'` row to 'question', even one with no
  // open `AskUserQuestion` at all (just waiting for an ordinary message, no
  // live process). This page has no `GET .../question` poll (read-only
  // console, card ۲۸), so `status === 'waiting'` — the CLI's own
  // AskUserQuestion-pending flag — is the best available real signal.
  const hasOpenQuestion = row.status === 'waiting'
  // Card ۴۸: wake is only ever shown for the sessions Saeed actually meant
  // ("بسته‌شده با idle (۲–۸ ساعت) یا retire ی کم‌حافظگی") — never on a
  // `working` row, which `classifySession` maps to `'active'`, and never
  // on any row that still carries a live `pid` even if its last-known
  // `state` lagged behind (belt-and-suspenders: upstream refuses those
  // with `409 session_running` too, but hiding the button here is the
  // cheapest place to head off the human error).
  const canWake = sessionClass !== 'active' && !row.pid

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 overflow-hidden">
          {onBack && (
            <Button variant="ghost" mode="icon" size="sm" className="md:hidden" onClick={onBack} aria-label={consoleStrings.backToList}>
              <KeenIcon icon="arrow-right" />
            </Button>
          )}
          <div className="overflow-hidden">
            <p className="truncate text-sm font-medium text-foreground">{row.name ?? row.sessionId}</p>
            <p dir="auto" className="text-[0.6875rem] text-muted-foreground">
              {row.stationLabel ?? row.station} · {stateLabelFa(row.state)} · {relativeTimeFa(row.startedAt)}
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setTranscriptOpen(true)}>
          {consoleStrings.transcriptButton(TRANSCRIPT_TAIL)}
        </Button>
      </div>

      {/* Card A — write-verb action toolbar. Enabled/disabled by session state.
          StepUpDialog lives inside each dialog (card ۲۹ gate) so nothing extra
          is rendered at this level. SuccessorDialog needs a `defaultCode` from
          the session name's chain suffix — shown only when the name matches the
          pattern; clicking it is still valid when the session is terminal because
          the chain itself may need a next member after the current one finishes. */}
      {shortId && station && (
        <div className="flex items-center gap-2 border-b border-border px-4 py-2">
          <Button
            size="sm"
            variant="outline"
            disabled={isTerminal}
            onClick={() => setMessageOpen(true)}
          >
            {consoleStrings.actionSendMessage}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isTerminal}
            onClick={() => setStopOpen(true)}
          >
            {consoleStrings.actionStop}
          </Button>
          {chainCode && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSuccessorOpen(true)}
            >
              {consoleStrings.actionSuccessor}
            </Button>
          )}
          {canWake && (
            <Button size="sm" variant="outline" onClick={() => setWakeOpen(true)}>
              {consoleActionStrings.actionWake}
            </Button>
          )}
        </div>
      )}

      {(row.state === 'blocked' || row?.status === 'waiting') && (
        <div className={`border-b px-4 py-2 ${isQuestion ? 'border-warning/30 bg-warning/5' : 'border-destructive/30 bg-destructive/5'}`}>
          <p dir="auto" className={`text-xs font-medium ${isQuestion ? 'text-warning' : 'text-destructive'}`}>
            {hasOpenQuestion
              ? `${consoleStrings.blockedBadge} — ${consoleStrings.blockedHint}`
              : row.detail
                ? `${consoleStrings.waitingForMessage} — ${row.detail}`
                : consoleStrings.waitingForMessage}
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-border px-4 py-2">
        <p className="text-xs font-medium text-foreground">{consoleStrings.liveTimeline}</p>
        <ConnBadge status={status} />
      </div>

      <div ref={scrollRef} className="kt-scrollable-y-auto grow overflow-y-auto px-4 py-3">
        {lines.length === 0 && status !== 'error' && (
          <p className="py-8 text-center text-xs text-muted-foreground">{consoleStrings.timelineEmpty}</p>
        )}
        {status === 'error' && errorMessage && (
          <p className="py-8 text-center text-xs text-destructive">{errorMessage}</p>
        )}
        <div className="space-y-2">
          {collapseWorkingLines(lines).map((item, idx) => {
            if (item.kind === 'working-indicator') {
              return (
                <div key={`wi-${item.at}`} className="flex items-center gap-2.5 rounded-md border border-primary/20 bg-primary/5 px-2.5 py-2 text-xs">
                  <WorkingSpinnerSvg />
                  <span className="font-medium text-primary">{consoleStrings.stateLabels['working']}</span>
                  {item.detail && (
                    <span dir="auto" className="text-muted-foreground">· {item.detail}</span>
                  )}
                </div>
              )
            }
            const { line, index } = item
            return (
              <div key={lineKey(line, index)} dir="auto" className="rounded-md border border-border bg-muted/30 px-2.5 py-1.5 text-xs">
                <div className="flex items-center justify-between gap-2 text-muted-foreground">
                  <span>{line.state ? stateLabelFa(line.state) : ''}</span>
                  <span dir="ltr">{toPersianDigits(new Date(line.at).toLocaleTimeString('fa-IR'))}</span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-foreground">{line.text ?? line.detail ?? ''}</p>
              </div>
            )
          })}
        </div>
      </div>

      <TranscriptDialog
        open={transcriptOpen}
        onOpenChange={setTranscriptOpen}
        station={station}
        shortId={shortId}
        tail={TRANSCRIPT_TAIL}
        instance={instance}
      />

      {/* Card A dialogs — only rendered when we have a real session selected */}
      {shortId && station && (
        <>
          <MessageDialog
            open={messageOpen}
            onOpenChange={(next) => {
              setMessageOpen(next)
              // After a successful send the parent should re-poll so the
              // session list reflects any state change (e.g. idle → working).
              if (!next) onSessionMutated?.()
            }}
            station={station}
            short={shortId}
            targetName={row.name ?? row.sessionId ?? shortId}
            instance={instance}
          />
          <StopDialog
            open={stopOpen}
            onOpenChange={(next) => {
              setStopOpen(next)
              if (!next) onSessionMutated?.()
            }}
            station={station}
            short={shortId}
            name={row.name ?? row.sessionId ?? shortId}
            state={row.state ?? ''}
            instance={instance}
          />
          {canWake && (
            <WakeDialog
              open={wakeOpen}
              onOpenChange={(next) => {
                setWakeOpen(next)
                if (!next) onSessionMutated?.()
              }}
              station={station}
              short={shortId}
              name={row.name ?? row.sessionId ?? shortId}
              state={stateLabelFa(row.state)}
              cwd={shortenCwd(row.cwd)}
              instance={instance}
            />
          )}
          {chainCode && (
            <SuccessorDialog
              open={successorOpen}
              onOpenChange={(next) => {
                setSuccessorOpen(next)
                if (!next) onSessionMutated?.()
              }}
              defaultCode={chainCode}
              instance={instance}
            />
          )}
        </>
      )}
    </div>
  )
}

// ── Working indicator helpers ─────────────────────────────────────────────────

type DetailLine =
  | { kind: 'line'; line: ConsoleTimelineLine; index: number }
  | { kind: 'working-indicator'; at: string; detail?: string }

/** Collapse consecutive state-only `working` lines into a single indicator. */
function collapseWorkingLines(lines: ConsoleTimelineLine[]): DetailLine[] {
  const result: DetailLine[] = []
  let workingRun: { at: string; detail?: string } | null = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const isWorkingStateOnly = !line.text && !line.detail && line.state === 'working'
    if (isWorkingStateOnly) {
      workingRun = { at: line.at, detail: undefined }
    } else {
      if (workingRun) {
        result.push({ kind: 'working-indicator', at: workingRun.at })
        workingRun = null
      }
      result.push({ kind: 'line', line, index: i })
    }
  }
  if (workingRun) {
    result.push({ kind: 'working-indicator', at: workingRun.at })
  }
  return result
}

/** Rotating arc spinner — honours `prefers-reduced-motion` via Tailwind's `motion-reduce:`. */
function WorkingSpinnerSvg({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0 animate-spin motion-reduce:animate-none text-primary"
      style={{ animationDuration: '1.4s', animationTimingFunction: 'linear' }}
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.2" />
      <path d="M8 2 A6 6 0 0 1 14 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </svg>
  )
}

function ConnBadge({ status }: { status: ConnStatus }) {
  switch (status) {
    case 'connecting':
      return (
        <Badge variant="secondary" appearance="light" size="sm">
          {consoleStrings.timelineConnecting}
        </Badge>
      )
    case 'live':
      return (
        <Badge variant="success" appearance="light" size="sm">
          زنده
        </Badge>
      )
    case 'disconnected':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {consoleStrings.timelineDisconnected}
        </Badge>
      )
    case 'closed-done':
      return (
        <Badge variant="outline" appearance="light" size="sm">
          {consoleStrings.timelineClosedDone}
        </Badge>
      )
    case 'closed-stopped':
      return (
        <Badge variant="outline" appearance="light" size="sm">
          {consoleStrings.timelineClosedStopped}
        </Badge>
      )
    case 'error':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {consoleStrings.genericError}
        </Badge>
      )
    default:
      return null
  }
}
