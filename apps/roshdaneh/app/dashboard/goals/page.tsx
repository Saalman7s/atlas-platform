'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Button } from '@atlas/ui'

type Goal = { userId: string; daysPerMonth: number; updatedAt: string }

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/goals').then((r) => r.json()).then((d) => setGoals(d.goals ?? [])).finally(() => setLoading(false))
  }, [])

  const addGoal = async () => {
    await fetch('/api/goals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: 12 }) })
    const res = await fetch('/api/goals')
    setGoals((await res.json()).goals ?? [])
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">اهداف مطالعه</h1>
        <Button onClick={addGoal}>+ هدف جدید</Button>
      </div>
      {loading ? <p className="text-muted-foreground">در حال بارگذاری…</p> : goals.length === 0 ? (
        <p className="text-muted-foreground">هدفی ثبت نشده.</p>
      ) : (
        <div className="space-y-3">
          {goals.map((g) => (
            <Card key={g.userId}>
              <CardContent className="p-4">
                <p className="font-medium">روزهای مطالعه در ماه</p>
                <p className="text-sm text-muted-foreground">{g.daysPerMonth} روز</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
