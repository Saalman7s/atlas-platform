'use client'

import { Card, CardContent } from '@atlas/ui'
import { Shield, Users, Bell, BarChart3 } from 'lucide-react'

const sections = [
  { title: 'اعضا', icon: Users, desc: 'مدیریت اعضا و نقش‌ها' },
  { title: 'اطلاعیه‌ها', icon: Bell, desc: 'ارسال و مدیریت اطلاعیه‌ها' },
  { title: 'گزارش عملکرد', icon: BarChart3, desc: 'آمار و گزارش باشگاه' },
]

export default function AdminPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Shield className="h-6 w-6 text-amber-500" />
        <h1 className="text-xl font-black">پنل مدیریت مجموعه</h1>
      </div>
      <div className="space-y-3">
        {sections.map((s) => (
          <Card key={s.title}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
                <s.icon className="h-6 w-6 text-amber-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}