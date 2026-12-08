'use client'

import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { BarChart3, Users, Calendar, DoorOpen, ChevronLeft } from 'lucide-react'

const reports = [
  { title: 'گزارش حضور خادم‌ها', desc: 'آمار حضور و غیاب خادم‌ها', icon: Users, value: '۲۴ خادم' },
  { title: 'گزارش پذیرش', desc: 'آمار پذیرش‌های انجام‌شده', icon: DoorOpen, value: '۱۲ پذیرش' },
  { title: 'گزارش رویدادها', desc: 'آمار ثبت‌نام و ظرفیت', icon: Calendar, value: '۳ رویداد' },
  { title: 'گزارش مهمان‌ها', desc: 'آمار مهمان‌های ثبت‌شده', icon: BarChart3, value: '۴۵ مهمان' },
]

export default function ReportsPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">گزارش‌ها</h1>
      </div>
      <div className="space-y-3">
        {reports.map((r) => (
          <Card key={r.title} className="cursor-pointer hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <r.icon className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold">{r.title}</h3>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
              </div>
              <span className="text-sm font-bold text-primary">{r.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-4">
          <h2 className="font-bold mb-2">خروجی</h2>
          <p className="text-sm text-muted-foreground mb-3">
            دانلود گزارش‌ها در قالب CSV یا Excel.
          </p>
          <Button variant="secondary" size="sm">
            دانلود CSV
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
