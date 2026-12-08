'use client'

import { Card, CardContent, Button } from '@atlas/ui'
import { useState } from 'react'

const initialTasks = [
  { id: '1', title: 'مطالعهٔ ۳۰ دقیقه‌ای', done: false },
  { id: '2', title: 'نماز اول وقت', done: true },
  { id: '3', title: 'ورزش ۱۵ دقیقه', done: false },
  { id: '4', title: 'مرور یادداشت‌ها', done: false },
]

export default function PlannerPage() {
  const [tasks, setTasks] = useState(initialTasks)

  const toggle = (id: string) =>
    setTasks((t) =>
      t.map((x) => (x.id === id ? { ...x, done: !x.done } : x)),
    )

  const doneCount = tasks.filter((t) => t.done).length

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">پلنر و حضور</h1>
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">انجام شده</span>
          <span className="text-lg font-bold">
            {doneCount}/{tasks.length}
          </span>
        </CardContent>
      </Card>
      <div className="space-y-2">
        {tasks.map((t) => (
          <Card key={t.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggle(t.id)}
                className="h-5 w-5"
              />
              <span className={t.done ? 'line-through text-muted-foreground' : ''}>
                {t.title}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button variant="secondary" className="w-full">
        افزودن کار جدید
      </Button>
    </div>
  )
}