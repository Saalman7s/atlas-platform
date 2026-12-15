'use client'

import { useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { Calendar, CheckCircle2, Circle, Plus, ChevronLeft, Clock, Trash2, ClipboardCheck } from 'lucide-react'
import Link from 'next/link'

interface Task {
  id: string
  title: string
  done: boolean
  time?: string
}

const initialTasks: Task[] = [
  { id: '1', title: 'مطالعهٔ ۳۰ دقیقه‌ای', done: false, time: '۰۸:۰۰' },
  { id: '2', title: 'نماز اول وقت', done: true, time: '۰۶:۳۰' },
  { id: '3', title: 'ورزش ۱۵ دقیقه', done: false, time: '۱۷:۰۰' },
  { id: '4', title: 'مرور یادداشت‌ها', done: false, time: '۲۱:۰۰' },
]

export default function PlannerPage() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [newTask, setNewTask] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const toggle = (id: string) =>
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))

  const addTask = () => {
    if (!newTask.trim()) return
    setTasks((t) => [...t, { id: Date.now().toString(), title: newTask.trim(), done: false }])
    setNewTask('')
    setShowAdd(false)
  }

  const removeTask = (id: string) => setTasks((t) => t.filter((x) => x.id !== id))

  const doneCount = tasks.filter((t) => t.done).length

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پلنر و حضور</h1>
      </div>
      <p role="status" className="text-sm text-muted-foreground">این برنامه نمونه است. تغییرات فقط تا زمان خروج از این صفحه باقی می‌مانند.</p>

      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span className="text-sm text-muted-foreground">انجام شده</span>
          </div>
          <span className="text-lg font-bold">
            {doneCount}/{tasks.length}
          </span>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {tasks.map((t) => (
          <Card key={t.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <button onClick={() => toggle(t.id)}>
                {t.done ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </button>
              <div className="flex-1">
                <span className={t.done ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
                {t.time && (
                  <span className="text-xs text-muted-foreground mr-2 flex items-center gap-1 inline-flex">
                    <Clock className="h-3 w-3" /> {t.time}
                  </span>
                )}
              </div>
              <button className="text-muted-foreground hover:text-red-500" onClick={() => removeTask(t.id)}>
                <Trash2 className="h-4 w-4" />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      {showAdd ? (
        <Card>
          <CardContent className="p-4 flex gap-2">
            <input
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="کار جدید..."
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              autoFocus
            />
            <Button size="sm" onClick={addTask}>
              افزودن
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
              انصراف
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button variant="secondary" className="w-full" onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4 ml-1" /> افزودن کار جدید
        </Button>
      )}

      <Link href="/dashboard/roshdaneh/attendance">
        <Card className="cursor-pointer hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-4">
            <ClipboardCheck className="h-5 w-5 text-emerald-500" />
            <div className="flex-1">
              <h3 className="font-bold">ثبت حضور و غیاب</h3>
              <p className="text-xs text-muted-foreground">جلسهٔ امروز حلقهٔ مطالعاتی</p>
            </div>
            <ChevronLeft className="h-4 w-4 text-muted-foreground" />
          </CardContent>
        </Card>
      </Link>
    </div>
  )
}

