// میزبانِ دو نمای تسک (فهرست / کانبان) و تنها جای حالتِ دیالوگ‌ها.
//
// چرا این‌جا: Sheet ی ساخت/ویرایش و دیالوگ واگذاری از **هر دو** نما باز می‌شوند؛
// اگر هر نما نسخه‌ی خودش را داشت، دو کپی از همان فرم روی صفحه بود و بستن یکی
// دیگری را باز می‌گذاشت. نماها تنها `onEdit`/`onAssign` را صدا می‌زنند.
//
// Source (شکل Tabs): apps/smart-org/app/dashboard/projects/[id]/_components/
// project-tabs.tsx — با یک تفاوت عمدی: آن تب‌ها مسیر عوض می‌کنند (`Link`) چون
// صفحه‌اند، این‌جا دو نما از یک داده‌اند پس state ی محلی درست است و نه URL.
'use client'

import { useState } from 'react'
import { Button, KeenIcon, Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import type { ErpTaskRow } from '@/lib/pm/types'
import { AssignDialog } from './assign-dialog'
import { TaskBoard } from './task-board'
import { TaskList } from './task-list'
import { TaskSheet } from './task-sheet'

export function TaskViews({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const [view, setView] = useState('list')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<ErpTaskRow | null>(null)
  const [assigningTask, setAssigningTask] = useState<ErpTaskRow | null>(null)

  function openCreate() {
    setEditingTask(null)
    setSheetOpen(true)
  }

  function openEdit(task: ErpTaskRow) {
    setEditingTask(task)
    setSheetOpen(true)
  }

  return (
    <Tabs value={view} onValueChange={setView} className="space-y-4">
      <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <TabsList>
          <TabsTrigger value="list">
            <KeenIcon icon="row-horizontal" className="me-1.5" />
            فهرست
          </TabsTrigger>
          <TabsTrigger value="board">
            <KeenIcon icon="element-11" className="me-1.5" />
            کانبان
          </TabsTrigger>
        </TabsList>

        {canManage ? (
          <Button variant="primary" size="sm" onClick={openCreate}>
            <KeenIcon icon="plus" className="me-1.5" />
            تسک تازه
          </Button>
        ) : null}
      </div>

      <TabsContent value="list" className="m-0">
        <TaskList
          projectId={projectId}
          canManage={canManage}
          onEdit={openEdit}
          onAssign={setAssigningTask}
        />
      </TabsContent>

      {/* تخته تنها وقتی تب فعال است mount می‌شود — `TabsContent` محتوای غیرفعال را
          رندر نمی‌کند، پس درخواست `?board=1` بی‌دلیل زده نمی‌شود. */}
      <TabsContent value="board" className="m-0">
        <TaskBoard
          projectId={projectId}
          canManage={canManage}
          onEdit={openEdit}
          onAssign={setAssigningTask}
        />
      </TabsContent>

      <TaskSheet
        open={sheetOpen}
        onOpenChange={(open) => {
          setSheetOpen(open)
          if (!open) setEditingTask(null)
        }}
        projectId={projectId}
        task={editingTask}
      />

      <AssignDialog
        open={assigningTask !== null}
        onOpenChange={(open) => {
          if (!open) setAssigningTask(null)
        }}
        task={assigningTask}
      />
    </Tabs>
  )
}
