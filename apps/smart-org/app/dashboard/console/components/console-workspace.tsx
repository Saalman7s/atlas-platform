'use client'

// The two-pane shell — layout source: `../chat/components/chat-workspace.tsx`
// (`lg:grid-cols-3` / `lg:col-span-2`, one pane at a time below `lg`, the
// Metronic `chat-sheet` pattern card ۱۰ already adapted). Owns the session
// list fetch/poll; `SessionDetail` owns its own per-session SSE connection.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AlertDescription, AlertIcon, AlertTitle, Badge, Button, Card, CardContent, KeenIcon } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { consoleStrings } from '../strings'
import { sortSessionRows, splitSessionRows, type ConsoleSessionRow } from '../types'
import { SessionList } from './session-list'
import { SessionDetail } from './session-detail'
import { DeviceEnrollCard } from './device-enroll-card'

// 🔴 card ۴۰ (یافته‌ی verify ی ۲۸): a transient `/api/console/sessions`
// failure must NEVER blank out a screen that already has data — only the
// gate states below (`needs-enroll`/`not-configured`) and the very first
// load (no data yet) are allowed to own the whole pane. Once we've reached
// `ready` once, every later failure is `connStatus: 'disconnected'`
// instead, and the stale `rows` stay on screen.
type Phase = 'loading' | 'ready' | 'needs-enroll' | 'not-configured' | 'unavailable'
type ConnStatus = 'live' | 'disconnected'

const POLL_MS = 6_000
const MAX_BACKOFF_MS = 30_000

export function ConsoleWorkspace() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string | null>(null)
  const [connStatus, setConnStatus] = useState<ConnStatus>('live')
  const [rows, setRows] = useState<ConsoleSessionRow[]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list')

  // Mutable, not state — read inside `load` without retriggering the
  // effect, and never stale across a closure the way a `useState` captured
  // in a plain `setInterval` would be.
  const phaseRef = useRef<Phase>('loading')
  const failureStreakRef = useRef(0)

  const load = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch('/api/console/sessions', { cache: 'no-store' })
      if (res.status === 404) {
        failureStreakRef.current = 0
        phaseRef.current = 'needs-enroll'
        setPhase('needs-enroll')
        return
      }
      const data = (await res.json().catch(() => null)) as
        | { success?: boolean; configured?: boolean; sessions?: ConsoleSessionRow[]; error?: string }
        | null
      if (!data) {
        failTransiently(consoleStrings.genericError)
        return
      }
      if (data.configured === false) {
        failureStreakRef.current = 0
        phaseRef.current = 'not-configured'
        setPhase('not-configured')
        return
      }
      if (!data.success) {
        failTransiently(data.error ?? consoleStrings.unavailable)
        return
      }
      failureStreakRef.current = 0
      setRows(Array.isArray(data.sessions) ? data.sessions : [])
      setConnStatus('live')
      setMessage(null)
      phaseRef.current = 'ready'
      setPhase('ready')
    } catch {
      failTransiently(consoleStrings.genericError)
    }

    // A failure when we already have a `ready` screen on display ⇒ keep the
    // old `rows`, flip only the small inline badge; a failure before we've
    // EVER reached `ready` ⇒ that failure IS the only thing to show.
    function failTransiently(reason: string) {
      failureStreakRef.current += 1
      if (phaseRef.current === 'ready') {
        setConnStatus('disconnected')
        setMessage(reason)
        return
      }
      phaseRef.current = 'unavailable'
      setPhase('unavailable')
      setMessage(reason)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    async function tick() {
      await load()
      if (cancelled) return
      // Backoff only while actually failing (`connStatus`/`phase` after
      // `load()` reflects the attempt that just finished); a healthy poll
      // always falls back to the plain `POLL_MS` cadence.
      const delay =
        failureStreakRef.current > 0
          ? Math.min(MAX_BACKOFF_MS, POLL_MS * 2 ** failureStreakRef.current)
          : POLL_MS
      timer = setTimeout(() => void tick(), delay)
    }

    void tick()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [load])

  const { sessions, stationErrors } = splitSessionRows(
    rows.filter((row) => row.kind === 'background' && typeof row.id === 'string'),
  )
  const sorted = sortSessionRows(sessions)
  const selected = sorted.find((row) => `${row.station}:${row.id}` === selectedKey) ?? null

  if (phase === 'not-configured') {
    return (
      <Alert variant="warning" appearance="light" size="md">
        <AlertIcon>
          <KeenIcon icon="information-2" className="text-base" />
        </AlertIcon>
        <AlertDescription dir="auto">{consoleStrings.notConfigured}</AlertDescription>
      </Alert>
    )
  }

  if (phase === 'needs-enroll') {
    return <DeviceEnrollCard onEnrolled={() => void load()} />
  }

  if (phase === 'unavailable') {
    return (
      <Alert variant="destructive" appearance="light" size="md">
        <AlertIcon>
          <KeenIcon icon="information-2" className="text-base" />
        </AlertIcon>
        <div>
          <AlertTitle dir="auto">{message ?? consoleStrings.unavailable}</AlertTitle>
          <div className="mt-2">
            <Button size="sm" variant="outline" onClick={() => void load()}>
              {consoleStrings.retry}
            </Button>
          </div>
        </div>
      </Alert>
    )
  }

  const paneHeight = 'h-[70svh] lg:h-[calc(100svh-20rem)] lg:min-h-[26rem]'

  return (
    <div className="space-y-3">
      {connStatus === 'disconnected' && (
        <Alert variant="destructive" appearance="light" size="sm">
          <AlertIcon>
            <KeenIcon icon="information-2" className="text-base" />
          </AlertIcon>
          <AlertDescription dir="auto" className="flex items-center gap-2">
            <Badge variant="destructive" appearance="light" size="sm">
              {consoleStrings.listDisconnected}
            </Badge>
            <span className="text-muted-foreground">{message}</span>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className={cn('lg:col-span-1', mobileView === 'detail' && 'hidden lg:block')}>
          <CardContent className={cn('p-0', paneHeight)}>
            <SessionList
              sessions={sorted}
              stationErrors={stationErrors}
              loading={phase === 'loading' && rows.length === 0}
              selectedKey={selectedKey}
              onSelect={(row) => {
                setSelectedKey(`${row.station}:${row.id}`)
                setMobileView('detail')
              }}
            />
          </CardContent>
        </Card>

        <Card className={cn('lg:col-span-2', mobileView === 'list' && 'hidden lg:block')}>
          <CardContent className={cn('p-0', paneHeight)}>
            <SessionDetail
              row={selected}
              onBack={() => setMobileView('list')}
              onSessionMutated={() => void load()}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
