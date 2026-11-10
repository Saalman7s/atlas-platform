// _components/timesheets-client.tsx — DataGrid + دکمه‌ی «ثبت ساعت» (client).
//
// صفحه‌ی سرور `timesheets/page.tsx` داده را پاس می‌دهد؛ این کامپوننت
// فقط جدول و دیالوگ را مدیریت می‌کند.
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Button,
  Card,
  CardHeader,
  CardHeading,
  CardTitle,
  CardContent,
  KeenIcon,
} from '@atlas/ui'
import { LogHoursDialog } from '@/components/pm/log-hours-dialog'

export interface TimesheetTableRow {
  name: string
  date: string
  project: string
  hours: string
  status: string
  statusTone: 'success' | 'danger' | 'default'
}

interface Props {
  rows: TimesheetTableRow[]
  defaultTask?: string | null
  defaultProject?: string | null
  /** اگر true باشد دیالوگ هنگام mount باز می‌شود (از query param می‌آید). */
  openDialog?: boolean
}

const TONE_CLASS: Record<string, string> = {
  success: 'text-success',
  danger: 'text-destructive',
  default: 'text-muted-foreground',
}

export function TimesheetsClient({ rows, defaultTask, defaultProject, openDialog }: Props) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)

  // باز شدن خودکار دیالوگ از query param
  useEffect(() => {
    if (openDialog) setDialogOpen(true)
  }, [openDialog])

  function handleDone() {
    router.refresh()
  }

  return (
    <>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardHeading>
            <CardTitle>ردیف‌های ثبت‌شده</CardTitle>
          </CardHeading>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setDialogOpen(true)}
          >
            <KeenIcon icon="plus" className="me-1.5 text-base" />
            ثبت ساعت
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <KeenIcon icon="time" className="text-3xl text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                این هفته ساعتی ثبت نشده است
              </p>
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                ثبت اولین ساعت
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                      تاریخ
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                      پروژه
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                      ساعت
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                      وضعیت
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                      سند
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.name} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{r.date}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.project}</td>
                      <td className="whitespace-nowrap px-4 py-3">{r.hours}</td>
                      <td className={`whitespace-nowrap px-4 py-3 font-medium ${TONE_CLASS[r.statusTone]}`}>
                        {r.status}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground" dir="ltr">
                        {r.name}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <LogHoursDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        taskName={defaultTask}
        projectName={defaultProject}
        onDone={handleDone}
      />
    </>
  )
}
