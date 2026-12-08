'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { TrendingUp, ChevronLeft, Target, Flame, BookOpen, Star } from 'lucide-react'

const goals = [
  { title: 'مطالعهٔ روزانه', progress: 75, target: '۲۰ صفحه', current: '۱۵ صفحه' },
  { title: 'تمرین روزانه', progress: 60, target: '۳۰ دقیقه', current: '۱۸ دقیقه' },
  { title: 'خواب به موقع', progress: 90, target: '۸ ساعت', current: '۷.۲ ساعت' },
]

const streaks = [
  { label: 'روزهای متوالی مطالعه', value: 12, icon: Flame },
  { label: 'کتاب‌های خوانده‌شده', value: 24, icon: BookOpen },
  { label: 'امتیاز کسب‌شده', value: 1850, icon: Star },
]

export default function GrowthPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">رشد</h1>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {streaks.map((s, i) => {
          const Icon = s.icon
          return (
            <Card key={i}>
              <CardContent className="p-3 text-center">
                <Icon className="h-5 w-5 mx-auto text-primary mb-1" />
                <p className="text-2xl font-black text-primary">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="p-4">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-500" />
            اهداف روزانه
          </h3>
          <div className="space-y-4">
            {goals.map((g, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{g.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {g.current} / {g.target}
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all"
                    style={{ width: `${g.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-amber-500" />
            پیشرفت هفتگی
          </h3>
          <div className="flex items-end gap-2 h-32">
            {[65, 80, 45, 90, 70, 85, 60].map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-emerald-500/80 rounded-t"
                  style={{ height: `${h}%` }}
                />
                <span className="text-xs text-muted-foreground">
                  {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'][i]}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
