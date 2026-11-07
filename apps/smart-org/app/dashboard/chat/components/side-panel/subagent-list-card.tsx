'use client'

// side-panel/subagent-list-card.tsx — کارت SMO-M35/F.
//
// کارت «دستیارها» در نوار کناری: فهرست sub-agent هایی که سشن والد اجرا کرده.
// الگو: `components/task-list-card.tsx`.
// قاعده: عنوان‌ها کوتاه نشوند — `break-words whitespace-normal`، چند خط مجاز.
import { Badge, Card, CardContent, CardHeader, CardTitle, CardToolbar } from '@atlas/ui'
import { cn } from '@/lib/utils'
import type { ConsoleSessionSubagent } from '@/lib/console/types'
import { sidePanelStrings } from './strings'

// ─── منطق خالص (نگاشت وضعیت، شمردن در حال کار) ──────────────────────────

export type SubagentBadgeVariant = 'primary' | 'success' | 'destructive'

export interface SubagentStatusDisplay {
  label: string
  variant: SubagentBadgeVariant
}

/** وضعیت → برچسب فارسی و variant ی Badge. تابع خالص، بیرون از JSX. */
export function subagentStatusDisplay(status: ConsoleSessionSubagent['status']): SubagentStatusDisplay {
  switch (status) {
    case 'running':
      return { label: sidePanelStrings.subagentStatusRunning, variant: 'primary' }
    case 'completed':
      return { label: sidePanelStrings.subagentStatusCompleted, variant: 'success' }
    case 'failed':
      return { label: sidePanelStrings.subagentStatusFailed, variant: 'destructive' }
    default:
      return { label: status, variant: 'primary' }
  }
}

/** تعداد دستیارهای در حال کار (`running`). */
export function countRunning(subagents: ConsoleSessionSubagent[]): number {
  return subagents.filter((s) => s.status === 'running').length
}

// ─── زیرجزء: یک سطر دستیار ───────────────────────────────────────────────

function SubagentRow({ subagent }: { subagent: ConsoleSessionSubagent }) {
  const { label, variant } = subagentStatusDisplay(subagent.status)
  return (
    <li className="flex min-w-0 flex-col gap-1 py-2 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-2">
        <Badge variant={variant} appearance="light" size="sm" className="mt-0.5 shrink-0">
          {label}
        </Badge>
        {/* عنوان کوتاه نشود — break-words whitespace-normal (خواسته‌ی سعید) */}
        <span
          className="min-w-0 break-words whitespace-normal text-xs leading-5 text-foreground"
          title={subagent.agentId ?? undefined}
        >
          {subagent.title}
        </span>
      </div>
      {subagent.type && (
        <span
          dir="ltr"
          className={cn(
            'ms-[calc(theme(spacing.2)+theme(spacing.14))]',
            'font-mono text-[0.65rem] text-muted-foreground',
          )}
        >
          {subagent.type}
        </span>
      )}
    </li>
  )
}

// ─── کامپوننت اصلی ───────────────────────────────────────────────────────────

export interface SubagentListCardProps {
  subagents: ConsoleSessionSubagent[]
  loading?: boolean
  errorMessage?: string | null
}

export function SubagentListCard({ subagents, loading, errorMessage }: SubagentListCardProps) {
  const runningCount = countRunning(subagents)

  const body =
    subagents.length === 0 ? (
      loading ? (
        <p className="py-1 text-xs text-muted-foreground">{sidePanelStrings.subagentsLoading}</p>
      ) : errorMessage ? (
        <p className="py-1 text-xs text-destructive">{errorMessage}</p>
      ) : (
        <p className="py-1 text-xs text-muted-foreground">{sidePanelStrings.subagentsEmpty}</p>
      )
    ) : (
      <ul className="flex flex-col divide-y divide-border">
        {subagents.map((s, i) => (
          <SubagentRow key={s.id ?? s.agentId ?? `idx-${i}`} subagent={s} />
        ))}
      </ul>
    )

  return (
    <Card>
      <CardHeader className="pb-2 pt-4">
        <CardTitle className="text-sm">{sidePanelStrings.subagentsSectionTitle}</CardTitle>
        {runningCount > 0 && (
          <CardToolbar>
            <Badge variant="primary" appearance="light" size="sm">
              {runningCount}
            </Badge>
          </CardToolbar>
        )}
      </CardHeader>
      <CardContent className="pb-4">{body}</CardContent>
    </Card>
  )
}
