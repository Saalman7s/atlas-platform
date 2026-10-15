'use client'

// The two-pane shell — layout source: `../chat/components/chat-workspace.tsx`
// (`lg:grid-cols-3` / `lg:col-span-2`, one pane at a time below `lg`, the
// Metronic `chat-sheet` pattern card ۱۰ already adapted). Owns the session
// list fetch/poll; `SessionDetail` owns its own per-session SSE connection.
import { useCallback, useEffect, useState } from 'react'
import { Alert, AlertDescription, AlertIcon, AlertTitle, Button, Card, CardContent, KeenIcon } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { consoleStrings } from '../strings'
import { sortSessionRows, splitSessionRows, type ConsoleSessionRow } from '../types'
import { SessionList } from './session-list'
import { SessionDetail } from './session-detail'
import { DeviceEnrollCard } from './device-enroll-card'

type Phase = 'loading' | 'ready' | 'needs-enroll' | 'not-configured' | 'unavailable' | 'error'

const POLL_MS = 6_000

export function ConsoleWorkspace() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string | null>(null)
  const [rows, setRows] = useState<ConsoleSessionRow[]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list')

  const load = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch('/api/console/sessions', { cache: 'no-store' })
      if (res.status === 404) {
        setPhase('needs-enroll')
        return
      }
      const data = (await res.json().catch(() => null)) as
        | { success?: boolean; configured?: boolean; sessions?: ConsoleSessionRow[]; error?: string }
        | null
      if (!data) {
        setPhase('error')
        setMessage(consoleStrings.genericError)
        return
      }
      if (data.configured === false) {
        setPhase('not-configured')
        return
      }
      if (!data.success) {
        setPhase('unavailable')
        setMessage(data.error ?? consoleStrings.unavailable)
        return
      }
      setRows(Array.isArray(data.sessions) ? data.sessions : [])
      setPhase('ready')
    } catch {
      setPhase('error')
      setMessage(consoleStrings.genericError)
    }
  }, [])

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), POLL_MS)
    return () => clearInterval(timer)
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

  if (phase === 'unavailable' || phase === 'error') {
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
    <div className="grid gap-5 lg:grid-cols-3">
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
          <SessionDetail row={selected} onBack={() => setMobileView('list')} />
        </CardContent>
      </Card>
    </div>
  )
}
