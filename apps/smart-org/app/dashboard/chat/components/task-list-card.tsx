'use client'

// task-list-card.tsx — کارت SMO-M31/11c.
//
// فهرست تسک‌های یک سشن (از `services/session-console/lib/tasks.js`، کارت
// ۱۱b/۱۱c) — تیک برای انجام‌شده، چرخش/پالس برای در حال انجام، دایره‌ی خالی
// برای شروع‌نشده. در دسکتاپ/تبلت داخل `WorkspaceSidePanel`؛ در موبایل
// تاشو و کم‌جا، بالای composer (`collapsible=true`).
import { useId, useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardToolbar,
  KeenIcon,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@atlas/ui'
import { cn } from '@/lib/utils'
import { textDir } from '../text-dir'
import { chatStrings } from '../strings'
import type { ConsoleSessionTask } from '@/lib/console/types'

function statusIcon(status: ConsoleSessionTask['status']) {
  switch (status) {
    case 'completed':
      return (
        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
          <KeenIcon icon="check" className="text-[0.5rem]" />
        </span>
      )
    case 'in_progress':
      return (
        <span className="relative flex size-4 shrink-0 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:animate-none" />
          <span className="relative size-2.5 rounded-full border-2 border-primary" />
        </span>
      )
    case 'pending':
    default:
      return <span className="size-4 shrink-0 rounded-full border-2 border-muted-foreground/40" />
  }
}

function TaskRow({ task }: { task: ConsoleSessionTask }) {
  return (
    // SMO-M36/F: rows divided like every side-panel card (PANEL_ROW)
    <li className="flex min-w-0 items-start gap-2 py-2 first:pt-0 last:pb-0">
      {statusIcon(task.status)}
      <span
        dir={textDir(task.text)}
        className={cn(
          'min-w-0 break-words whitespace-normal text-xs leading-5 text-foreground',
          task.status === 'completed' && 'text-muted-foreground line-through',
        )}
      >
        {task.text || chatStrings.taskListUntitled}
      </span>
    </li>
  )
}

export interface TaskListCardProps {
  tasks: ConsoleSessionTask[]
  loading?: boolean
  errorMessage?: string | null
  /** موبایل: تاشو و کم‌جا — پیش‌فرض باز (اسکرول‌دادن تسک‌ها مهم‌تر از جا است
   * مگر کاربر خودش ببندد). دسکتاپ/تبلت همیشه باز (کامپوننت را بی این prop
   * صدا بزن). */
  collapsible?: boolean
  defaultCollapsed?: boolean
}

export function TaskListCard({ tasks, loading, errorMessage, collapsible, defaultCollapsed }: TaskListCardProps) {
  const [open, setOpen] = useState(!defaultCollapsed)
  const headingId = useId()

  const doneCount = tasks.filter((t) => t.status === 'completed').length
  const summary =
    tasks.length === 0
      ? chatStrings.taskListEmpty
      : `${doneCount}/${tasks.length} ${chatStrings.taskListDoneSuffix}`

  const body =
    tasks.length === 0 ? (
      loading ? (
        <p className="py-1 text-xs text-muted-foreground">{chatStrings.taskListLoading}</p>
      ) : errorMessage ? (
        <p className="py-1 text-xs text-destructive">{errorMessage}</p>
      ) : (
        <p className="py-1 text-xs text-muted-foreground">{chatStrings.taskListEmpty}</p>
      )
    ) : (
      <ul className="flex flex-col divide-y divide-border">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
      </ul>
    )

  if (!collapsible) {
    return (
      // SMO-M36/F: a Card of its own with the title in CardHeader, like the
      // other side-panel cards (it used to be an <h3> inside a bare Card).
      <Card data-slot="task-list-card" aria-labelledby={headingId}>
        <CardHeader className="pb-2 pt-4">
          <CardTitle id={headingId} className="text-sm">
            {chatStrings.taskListTitle}
          </CardTitle>
          {tasks.length > 0 && (
            <CardToolbar>
              <span className="text-xs text-muted-foreground">{summary}</span>
            </CardToolbar>
          )}
        </CardHeader>
        <CardContent className="pb-4">{body}</CardContent>
      </Card>
    )
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-md border border-border bg-muted/30 px-3 py-2">
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 text-start"
          aria-expanded={open}
        >
          <span className="text-xs font-medium text-foreground">{chatStrings.taskListTitle}</span>
          <span className="flex items-center gap-1.5">
            <span className="text-[0.6875rem] text-muted-foreground">{summary}</span>
            <KeenIcon icon={open ? 'up' : 'down'} className="text-xs text-muted-foreground" />
          </span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-1 max-h-40 overflow-y-auto">{body}</CollapsibleContent>
    </Collapsible>
  )
}
