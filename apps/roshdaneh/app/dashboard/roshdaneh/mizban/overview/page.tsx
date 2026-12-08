'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Home, Users, Calendar, DoorOpen, BarChart3, ChevronLeft } from 'lucide-react'

const stats = [
  { label: 'خادم‌های فعال', value: '۲۴', color: 'text-emerald-500' },
  { label: 'رویدادهای فعال', value: '۳', color: 'text-purple-500' },
  { label: 'پذیرش‌های امروز', value: '۱۲', color: 'text-amber-500' },
  { label: 'مهمان‌های حاضر', value: '۴۵', color: 'text-cyan-500' },
]

export default function MizbanOverviewPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">داشبورد میزبان</h1>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 text-center">
              <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-4">
          <h2 className="font-bold mb-2">آمار دورهٔ جاری</h2>
          <p className="text-sm text-muted-foreground">دورهٔ فعال: اعتکاف تابستانی</p>
          <p className="text-sm text-muted-foreground">تاریخ: ۱۵ تا ۱۸ تیر</p>
          <p className="text-sm text-muted-foreground">ظرفیت: ۶۰ نفر</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <h2 className="font-bold mb-2">پذیرش‌های اخیر</h2>
          <div className="space-y-2">
            {['علی رضایی', 'فاطمه محمدی', 'حسین کریمی'].map((name, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <span className="text-sm">{name}</span>
                <span className="text-xs text-muted-foreground">همین الان</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
