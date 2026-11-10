// Source: vendor/metronic/metronic-tailwind-react-concepts/app/todo/all-tasks/
// {page.tsx,task-column.tsx,task-card.tsx} (چیدمان ستون/کارت) روی کپی‌ی
// `./kanban.tsx` از `components/ui/kanban.tsx` ی همان vendor.
//
// drift ها از مترونیک:
//   - داده‌ی mock و `useState` ی محلی ی to-do ⇒ react-query روی `/api/pm/tasks?board=1`.
//   - ستون‌ها **ثابت**اند و خودشان کشیدنی نیستند (`KanbanColumnHandle` رندر نمی‌شود):
//     ستون = وضعیت استاندارد ERPNext، نه لیستی که کاربر بسازد یا جابه‌جا کند.
//   - ترتیب درون ستون ذخیره نمی‌شود (ERPNext روی `Task` فیلد ترتیب دستی ندارد) ⇒
//     تنها «ستون عوض شد» به سرور می‌رود.
//   - avatar/برچسب رنگی/چک‌لیست ی mock حذف؛ تنها فیلدهای واقعی ی `Task`.
//
// ⚠️ حالت محلی **حقیقت نیست**: پس از هر PATCH ردیف از سرور بازخوانی می‌شود، چون
// ثبت Timesheet ی submit‌شده خودش `Open ⇒ Working` می‌کند (سنجیده‌ی SMO-M42).
// شکست PATCH ⇒ کارت سر جای خودش برمی‌گردد + toast فارسی.
'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { MoreVertical } from 'lucide-react'
import { toast } from 'sonner'
import { toJalali } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  KeenIcon,
  Skeleton,
} from '@atlas/ui'
import { isDraftTask, parseAssign, type ErpTaskRow, type ErpTaskStatus } from '@/lib/pm/types'
import { useAssignableUsers, useSetTaskStatus, useTaskBoard } from '../_hooks'
import { BOARD_COLUMNS, TASK_STATUS_LABELS, formatCount, formatHours, toPersianDigits } from '../_strings'
import { PriorityBadge } from './task-list'
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
} from './kanban'

type Columns = Record<string, ErpTaskRow[]>

/**
 * ردیف‌های سرور ⇒ ستون‌ها. وضعیت‌هایی که ستون ندارند (`Overdue`، `Cancelled`،
 * `Template`) **دور ریخته نمی‌شوند** بلکه زیر نزدیک‌ترین ستون معنادار می‌نشینند تا
 * تسک از تخته غیب نشود: دیرکرد ⇒ «باز»؛ لغو/الگو در تخته نمی‌آید (در فهرست هست).
 */
function toColumns(items: ErpTaskRow[]): Columns {
  const columns: Columns = {}
  for (const status of BOARD_COLUMNS) columns[status] = []
  for (const task of items) {
    if (task.status === 'Cancelled' || task.status === 'Template') continue
    const key = task.status === 'Overdue' ? 'Open' : task.status
    const bucket = columns[key]
    if (bucket) bucket.push(task)
    else columns['Open']?.push(task)
  }
  return columns
}

interface Props {
  projectId: string
  canManage: boolean
  onEdit: (task: ErpTaskRow) => void
  onAssign: (task: ErpTaskRow) => void
}

export function TaskBoard({ projectId, canManage, onEdit, onAssign }: Props) {
  const { data, isLoading, error } = useTaskBoard(projectId)
  const statusMutation = useSetTaskStatus()
  const { data: assigneeData } = useAssignableUsers(true)

  const items = data?.data?.items ?? []
  const erpUser = data?.data?.erpUser ?? ''
  const truncated = data?.data?.truncated ?? false
  const limit = data?.data?.limit ?? 0

  const serverColumns = useMemo(() => toColumns(items), [items])
  const [columns, setColumns] = useState<Columns>(serverColumns)

  // سرور مرجع است: هر بار داده‌ی تازه رسید (بازخوانی پس از PATCH، یا تغییری که
  // Timesheet ساخته) تخته از آن بازسازی می‌شود.
  useEffect(() => setColumns(serverColumns), [serverColumns])

  const nameOf = useMemo(() => {
    const map = new Map((assigneeData?.data?.items ?? []).map((u) => [u.erpUser, u.fullName]))
    return (user: string) => map.get(user) ?? user
  }, [assigneeData])

  /** کشیدن کارت ⇒ PATCH. فقط عوض‌شدن ستون معنا دارد. */
  async function handleMove(activeContainer: string, overContainer: string, taskName: string) {
    if (activeContainer === overContainer) return
    const status = overContainer as ErpTaskStatus
    const task = columns[activeContainer]?.find((t) => t.name === taskName)
    if (!task) return

    // جابه‌جایی ی خوش‌بینانه — بی این، کارت تا پاسخ سرور سر جای قبلی می‌پرد.
    setColumns((prev) => {
      const from = (prev[activeContainer] ?? []).filter((t) => t.name !== taskName)
      const to = [{ ...task, status }, ...(prev[overContainer] ?? [])]
      return { ...prev, [activeContainer]: from, [overContainer]: to }
    })

    try {
      await statusMutation.mutateAsync({ name: taskName, status })
    } catch (e) {
      // برگرداندن کارت به حالت سرور، و بعد پیام — نه برعکس.
      setColumns(serverColumns)
      toast.error(e instanceof Error ? e.message : 'تغییر وضعیت تسک انجام نشد')
    }
  }

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {BOARD_COLUMNS.map((status) => (
          <Skeleton key={status} className="h-64 w-full" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">{error.message}</CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {truncated ? (
        <Alert variant="warning" appearance="light">
          <AlertIcon>
            <KeenIcon icon="information-2" />
          </AlertIcon>
          <AlertTitle>تخته کامل نیست</AlertTitle>
          <AlertDescription>
            این پروژه بیش از {formatCount(limit)} تسک دارد و تخته فقط همین تعداد را نشان می‌دهد؛ برای دیدن
            همه از نمای فهرست با فیلتر استفاده کنید.
          </AlertDescription>
        </Alert>
      ) : null}

      <Kanban value={columns} onValueChange={setColumns} getItemValue={(t: ErpTaskRow) => t.name} onMove={
        ({ activeContainer, overContainer, event }) => {
          void handleMove(activeContainer, overContainer, String(event.active.id))
        }
      }>
        <KanbanBoard className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {BOARD_COLUMNS.map((status) => {
            const tasks = columns[status] ?? []
            return (
              <KanbanColumn key={status} value={status} className="gap-2.5">
                <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <span className="text-sm font-medium text-foreground">
                    {TASK_STATUS_LABELS[status] ?? status}
                  </span>
                  <Badge variant="secondary" size="sm">
                    {formatCount(tasks.length)}
                  </Badge>
                </div>

                <KanbanColumnContent value={status} className="min-h-24 gap-2.5">
                  {tasks.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-input px-3 py-6 text-center text-xs text-muted-foreground">
                      خالی
                    </p>
                  ) : (
                    tasks.map((task) => (
                      <KanbanItem
                        key={task.name}
                        value={task.name}
                        // جلوگیری از کشیدنِ بی‌فایده: سرور هم همین را رد می‌کند.
                        disabled={!canManage && !parseAssign(task._assign).includes(erpUser)}
                      >
                        <TaskCard
                          task={task}
                          canManage={canManage}
                          nameOf={nameOf}
                          onEdit={onEdit}
                          onAssign={onAssign}
                        />
                      </KanbanItem>
                    ))
                  )}
                </KanbanColumnContent>
              </KanbanColumn>
            )
          })}
        </KanbanBoard>

        {/* کارتِ در حال کشیدن، بی منوی اکشن (کلیک در حال کشیدن معنا ندارد). */}
        <KanbanOverlay>
          {({ value, variant }) => {
            if (variant === 'column') return null
            const task = Object.values(columns)
              .flat()
              .find((t) => t.name === String(value))
            if (!task) return null
            return <TaskCard task={task} canManage={false} nameOf={nameOf} />
          }}
        </KanbanOverlay>
      </Kanban>
    </div>
  )
}

function TaskCard({
  task,
  canManage,
  nameOf,
  onEdit,
  onAssign,
}: {
  task: ErpTaskRow
  canManage: boolean
  nameOf: (user: string) => string
  onEdit?: (task: ErpTaskRow) => void
  onAssign?: (task: ErpTaskRow) => void
}) {
  const assignees = parseAssign(task._assign)
  const open = task.status !== 'Completed' && task.status !== 'Cancelled'
  const overdue = open && !!task.exp_end_date && task.exp_end_date < new Date().toISOString().slice(0, 10)

  return (
    <Card className="shadow-xs">
      <CardContent className="space-y-2.5 p-3">
        <div className="flex items-start justify-between gap-2">
          {/* دستگیره‌ی کشیدن = بدنه‌ی کارت؛ منوی اکشن بیرون آن می‌ماند تا کلیک
              با کشیدن قاطی نشود. */}
          <KanbanItemHandle className="flex-1">
            <p className="text-sm font-medium leading-5 text-foreground">{task.subject}</p>
          </KanbanItemHandle>

          {canManage && onEdit && onAssign ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" mode="icon" size="sm" className="-me-1 -mt-1">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(task)}>ویرایش</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAssign(task)}>واگذاری</DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/projects/timesheets?task=${encodeURIComponent(task.name)}`}>
                    ثبت ساعت
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          {isDraftTask(task) ? (
            <Badge variant="warning" appearance="light" size="sm">
              پیش‌نویس
            </Badge>
          ) : null}
          {task.exp_end_date ? (
            <span className={overdue ? 'text-[11px] font-medium text-destructive' : 'text-[11px] text-muted-foreground'}>
              <KeenIcon icon="calendar" className="me-1 text-[11px]" />
              {toPersianDigits(toJalali(task.exp_end_date))}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-muted-foreground">
          <span>
            {formatHours(task.expected_time)} / {formatHours(task.actual_time)} ساعت
          </span>
          {assignees.length > 0 ? (
            <span className="flex flex-wrap gap-1">
              {assignees.map((a) => (
                <Badge key={a} variant="secondary" size="xs">
                  {nameOf(a)}
                </Badge>
              ))}
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
