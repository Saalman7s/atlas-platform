'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Target, ChevronLeft, Plus, Check, Trash2 } from 'lucide-react'

interface Goal {
  id: string
  title: string
  progress: number
  target: number
  unit: string
  done: boolean
}

const initialGoals: Goal[] = [
  { id: '1', title: 'مطالعهٔ ۱۰ کتاب', progress: 4, target: 10, unit: 'کتاب', done: false },
  { id: '2', title: 'ورزش ۳۰ روز', progress: 12, target: 30, unit: 'روز', done: false },
  { id: '3', title: 'حفظ ۱۰ سوره', progress: 3, target: 10, unit: 'سوره', done: false },
]

export default function GoalsPage() {
  const [goals, setGoals] = useState(initialGoals)
  const [showAdd, setShowAdd] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newTarget, setNewTarget] = useState('')

  const addGoal = () => {
    if (!newTitle.trim() || !newTarget.trim()) return
    setGoals((g) => [...g, { id: Date.now().toString(), title: newTitle.trim(), progress: 0, target: parseInt(newTarget) || 1, unit: 'واحد', done: false }])
    setNewTitle('')
    setNewTarget('')
    setShowAdd(false)
  }

  const increment = (id: string) => {
    setGoals((g) =>
      g.map((x) => (x.id === id ? { ...x, progress: Math.min(x.progress + 1, x.target), done: x.progress + 1 >= x.target } : x)),
    )
  }

  const remove = (id: string) => {
    setGoals((g) => g.filter((x) => x.id !== id))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">اهداف</h1>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> هدف جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="عنوان هدف"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="هدف (عدد)"
              type="number"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={addGoal}>
                افزودن
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {goals.map((g) => (
          <Card key={g.id} className={g.done ? 'opacity-70' : ''}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
                  <Target className="h-5 w-5 text-emerald-500" />
                </div>
                <div className="flex-1">
                  <p className={`font-bold ${g.done ? 'line-through' : ''}`}>{g.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {g.progress} / {g.target} {g.unit}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => increment(g.id)} disabled={g.done}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(g.id)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${g.done ? 'bg-emerald-500' : 'bg-primary'}`}
                  style={{ width: `${(g.progress / g.target) * 100}%` }}
                />
              </div>
              {g.done && (
                <div className="flex items-center gap-1 text-emerald-500 text-xs">
                  <Check className="h-3 w-3" /> تکمیل شد
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
