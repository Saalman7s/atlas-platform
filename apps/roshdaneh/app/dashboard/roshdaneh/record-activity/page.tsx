'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { BookOpen, Heart, Dumbbell, Star, PenLine, ChevronLeft, CheckCircle } from 'lucide-react'

const activities = [
  { title: 'کتاب‌خوانی', icon: BookOpen, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
  { title: 'تربیتی', icon: Heart, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { title: 'عبادی', icon: Star, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { title: 'ورزشی', icon: Dumbbell, color: 'text-rose-500', bg: 'bg-rose-500/10' },
  { title: 'مهارتی', icon: PenLine, color: 'text-purple-500', bg: 'bg-purple-500/10' },
]

export default function RecordActivityPage() {
  const [selected, setSelected] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [submitted, setSubmitted] = useState(false)

  const toggle = (title: string) => {
    setSelected((s) => (s.includes(title) ? s.filter((x) => x !== title) : [...s, title]))
  }

  const submit = () => {
    if (selected.length === 0) return
    setSubmitted(true)
    setTimeout(() => {
      setSubmitted(false)
      setSelected([])
      setNote('')
    }, 3000)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">ثبت فعالیت روزانه</h1>
      </div>
      <p role="status" className="text-sm text-muted-foreground">این فرم پیش‌نمایش است. فعالیت در حساب شما ذخیره نمی‌شود.</p>

      <p className="text-sm text-muted-foreground">کتاب‌خوانی، تربیتی، عبادی، ورزشی و مهارتی</p>

      <div className="grid grid-cols-2 gap-3">
        {activities.map((a) => (
          <Card
            key={a.title}
            className={`cursor-pointer transition-all ${selected.includes(a.title) ? 'border-primary shadow-md' : 'hover:shadow-md'}`}
            onClick={() => toggle(a.title)}
          >
            <CardContent className="flex flex-col items-center gap-2 p-6">
              <a.icon className={`h-8 w-8 ${a.color}`} />
              <span className="font-bold">{a.title}</span>
              {selected.includes(a.title) && <CheckCircle className="h-4 w-4 text-primary" />}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">مدت زمان (دقیقه)</label>
            <input
              type="number"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">یادداشت</label>
            <textarea
              className="w-full rounded-lg border border-border bg-background p-2 text-sm"
              rows={3}
              placeholder="توضیحات فعالیت..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Button className="w-full" onClick={submit} disabled={selected.length === 0}>
        {submitted ? 'پایان پیش‌نمایش' : 'پیش‌نمایش ثبت فعالیت'}
      </Button>
    </div>
  )
}
