'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { BarChart3, ChevronLeft, Download, Users, Package, DoorOpen, Calendar } from 'lucide-react'

const reportCards = [
  { title: 'گزارش مهمان‌ها', desc: 'لیست مهمان‌ها به تفکیک گروه', icon: Users, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
  { title: 'گزارش امانات', desc: 'امانات در انتظار و بازگردانده شده', icon: Package, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  { title: 'گزارش پذیرش', desc: 'پذیرفته / رد شده / در انتظار', icon: DoorOpen, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { title: 'گزارش رویدادها', desc: 'ثبت‌نام و حضور در رویدادها', icon: Calendar, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  { title: 'گزارش خادم‌ها', desc: 'حضور و غیاب خادم‌ها', icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
]

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState<string | null>(null)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">گزارش‌ها</h1>
      </div>

      {!selectedReport ? (
        <div className="grid grid-cols-1 gap-3">
          {reportCards.map((r, i) => {
            const Icon = r.icon
            return (
              <Card key={i} className="cursor-pointer hover:shadow-md" onClick={() => setSelectedReport(r.title)}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${r.bg}`}>
                    <Icon className={`h-6 w-6 ${r.color}`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold">{r.title}</p>
                    <p className="text-xs text-muted-foreground">{r.desc}</p>
                  </div>
                  <BarChart3 className="h-5 w-5 text-muted-foreground" />
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <>
          <button onClick={() => setSelectedReport(null)} className="text-sm text-primary flex items-center gap-1">
            <ChevronLeft className="h-4 w-4" /> بازگشت
          </button>
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{selectedReport}</h3>
                <button className="flex items-center gap-1 text-sm text-primary">
                  <Download className="h-4 w-4" /> دانلود CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-right py-2 px-3">ردیف</th>
                      <th className="text-right py-2 px-3">عنوان</th>
                      <th className="text-right py-2 px-3">مقدار</th>
                      <th className="text-right py-2 px-3">تاریخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <tr key={i} className="border-b border-border/50">
                        <td className="py-2 px-3">{i}</td>
                        <td className="py-2 px-3">نمونه {i}</td>
                        <td className="py-2 px-3">{Math.floor(Math.random() * 100)}</td>
                        <td className="py-2 px-3 text-muted-foreground">۱۶ تیر</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
