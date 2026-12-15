'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Target, ChevronLeft, Plus, Loader2 } from 'lucide-react'

export default function GoalsPage() {
  const { data: session } = useSession()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('10')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const goal = useQuery({
    queryKey: ['reading-goal', session?.user?.id],
    enabled: Boolean(session?.user?.id),
    gcTime: 0,
    retry: false,
    async queryFn({ signal }): Promise<{ goals: { daysPerMonth: number }[]; recordedDays: number }> {
      const res = await fetch('/api/goals', { signal, cache: 'no-store' })
      if (!res.ok) throw new Error('خطا در دریافت اهداف')
      return res.json()
    },
  })
  const daysPerMonth = goal.data?.goals[0]?.daysPerMonth ?? null
  const recordedDays = goal.data?.recordedDays ?? 0
  const loading = goal.isPending
  const error = goal.error?.message

  const saveGoal = async () => {
    setSaveError('')
    setSaving(true)
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ daysPerMonth: Number(draft) }),
      })
      if (!res.ok) throw new Error('خطا')
      await goal.refetch()
      setEditing(false)
    } catch {
      setSaveError('خطا در ذخیره')
    } finally {
      setSaving(false)
    }
  }

  const progress = daysPerMonth ? Math.min(100, Math.round((recordedDays / daysPerMonth) * 100)) : 0

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">اهداف مطالعه</h1>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
            <Button size="sm" onClick={() => void goal.refetch()}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <>
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
                  <Target className="h-6 w-6 text-emerald-500" />
                </div>
                <div className="flex-1">
                  <p className="font-bold">هدف ماهانهٔ مطالعه</p>
                  <p className="text-sm text-muted-foreground">
                    {daysPerMonth
                      ? `${daysPerMonth} روز در ماه`
                      : 'هنوز هدفی تعیین نشده'}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => {
                  setDraft(String(daysPerMonth ?? 10))
                  setSaveError('')
                  setEditing(!editing)
                }}>
                  {editing ? 'انصراف' : 'ویرایش'}
                </Button>
              </div>

              {daysPerMonth !== null && (
                <>
                  <div className="w-full bg-muted rounded-full h-3">
                    <div
                      className="h-3 rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    {recordedDays} روز مطالعه در این ماه، {progress}٪ از هدف
                  </p>
                </>
              )}

              {editing && (
                <div className="space-y-3 pt-2 border-t border-border/50">
                  {saveError && <p role="alert">{saveError}</p>}
                  <label htmlFor="goal-days" className="text-sm font-medium">تعداد روزهای مطالعه در ماه</label>
                  <input
                    id="goal-days"
                    type="number"
                    min={1}
                    max={31}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <Button size="sm" onClick={saveGoal} disabled={saving || !Number.isInteger(Number(draft)) || Number(draft) < 1 || Number(draft) > 31}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ذخیره'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {!daysPerMonth && !editing && (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">هنوز هدفی تعیین نکرده‌ای.</p>
                <Button onClick={() => setEditing(true)}>
                  <Plus className="h-4 w-4 ml-1" /> تعیین هدف
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
