'use client'

// The sidebar column — source of the markup shape:
// `../chat/components/conversation-list.tsx` (border-bottom header +
// `kt-scrollable-y-auto` list of clickable rows). What differs: rows carry
// a `state` badge instead of a route badge, `blocked` sessions sort first
// and get a visually distinct badge + hint line (card's 🔴 rule — the
// ONLY way to notice a session is waiting on Saeed), and a one-line
// `detail` + shortened `cwd` + relative "started" time per row.
import { Badge, KeenIcon } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { consoleStrings, relativeTimeFa, stateLabelFa } from '../strings'
import { shortenCwd, type ConsoleSessionRow } from '../types'
import { classifySession, SESSION_CLASS_BADGE } from './session-classify'

export interface SessionListProps {
  sessions: ConsoleSessionRow[]
  stationErrors: ConsoleSessionRow[]
  loading: boolean
  selectedKey: string | null
  onSelect: (row: ConsoleSessionRow) => void
}

function rowKey(row: ConsoleSessionRow): string {
  return `${row.station}:${row.id}`
}

export function SessionList({ sessions, stationErrors, loading, selectedKey, onSelect }: SessionListProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <p className="text-sm font-medium text-foreground">{consoleStrings.listTitle}</p>
      </div>

      {stationErrors.length > 0 && (
        <div className="border-b border-border bg-destructive/5 px-4 py-2">
          {stationErrors.map((row) => (
            <p key={row.station} dir="auto" className="text-xs text-destructive">
              {consoleStrings.stationErrorPrefix} «{row.station}» {consoleStrings.stationErrorSuffix}
            </p>
          ))}
        </div>
      )}

      <div className="kt-scrollable-y-auto grow space-y-1 overflow-y-auto p-3">
        {loading && <p className="px-1 py-6 text-center text-xs text-muted-foreground">{consoleStrings.loadingSessions}</p>}

        {!loading && sessions.length === 0 && (
          <p className="px-1 py-10 text-center text-xs text-muted-foreground">{consoleStrings.emptySessions}</p>
        )}

        {sessions.map((row) => {
          const key = rowKey(row)
          const active = key === selectedKey
          const cls = classifySession(row)
          const isQuestion = cls === 'question'   // blocked + live process
          const isDisconnected = cls === 'disconnected'
          return (
            <button
              key={key}
              type="button"
              dir="auto"
              onClick={() => onSelect(row)}
              className={cn(
                'w-full rounded-lg border px-3 py-2.5 text-start transition-colors',
                active ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-accent/60',
                isQuestion    && !active && 'border-warning/40 bg-warning/5',
                isDisconnected && !active && 'border-destructive/40 bg-destructive/5',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-foreground">{row.name ?? row.sessionId}</span>
                <Badge variant={SESSION_CLASS_BADGE[cls]} appearance="light" size="sm" className="shrink-0">
                  {stateLabelFa(row.state)}
                </Badge>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
                <KeenIcon icon="technology-4" className="text-[0.8125rem]" />
                <span>{row.station}</span>
                <span className="opacity-60">·</span>
                <span dir="ltr">{shortenCwd(row.cwd)}</span>
              </div>
              {row.detail && <p className="mt-1 truncate text-xs text-muted-foreground">{row.detail}</p>}
              {isQuestion && (
                <p dir="auto" className="mt-1 text-[0.6875rem] font-medium text-warning">
                  {consoleStrings.blockedHint}
                </p>
              )}
              <p dir="auto" className="mt-1 text-[0.625rem] text-muted-foreground/80">
                {relativeTimeFa(row.startedAt)}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
