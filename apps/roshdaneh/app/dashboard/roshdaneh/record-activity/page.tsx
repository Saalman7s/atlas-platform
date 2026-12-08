'use client'

import { Card, CardContent, Button } from '@atlas/ui'
import { BookOpen, Heart, Dumbbell, Star, PenLine } from 'lucide-react'

const activities = [
  { title: 'کتاب‌خوانی', icon: BookOpen, color: 'text-cyan-500' },
  { title: 'تربیتی', icon: Heart, color: 'text-emerald-500' },
  { title: 'عبادی', icon: Star, color: 'text-amber-500' },
  { title: 'ورزشی', icon: Dumbbell, color: 'text-rose-500' },
  { title: 'مهارتی', icon: PenLine, color: 'text-purple-500' },
]

export default function RecordActivityPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">ثبت فعالیت روزانه</h1>
      <p className="text-sm text-muted-foreground">
        کتاب‌خوانی، تربیتی، عبادی، ورزشی و مهارتی
      </p>
      <div className="grid grid-cols-2 gap-3">
        {activities.map((a) => (
          <Card key={a.title} className="cursor-pointer hover:shadow-md">
            <CardContent className="flex flex-col items-center gap-2 p-6">
              <a.icon className={`h-8 w-8 ${a.color}`} />
              <span className="font-bold">{a.title}</span>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button className="w-full">ثبت فعالیت</Button>
    </div>
  )
}