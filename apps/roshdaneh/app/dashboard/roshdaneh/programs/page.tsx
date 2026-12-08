'use client'

import { useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { kPrograms } from '@/lib/roshdaneh-catalog'
import { ClipboardList, ChevronLeft, CheckCircle } from 'lucide-react'
import Link from 'next/link'

export default function ProgramsPage() {
  const [registered, setRegistered] = useState<Set<string>>(new Set())

  const register = (id: string) => {
    setRegistered((prev) => new Set(prev).add(id))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">ثبت‌نام دوره‌ها</h1>
      </div>
      <div className="space-y-3">
        {kPrograms.map((p) => {
          const isRegistered = registered.has(p.id)
          const spotsLeft = p.capacity - p.taken - (isRegistered ? 1 : 0)
          return (
            <Card key={p.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{p.title}</h3>
                  <span
                    className="text-xs font-bold rounded-full px-2 py-1"
                    style={{ backgroundColor: p.color + '22', color: p.color }}
                  >
                    {p.kind}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{p.date}</p>
                <p className="text-xs text-muted-foreground">
                  ظرفیت: {p.taken + (isRegistered ? 1 : 0)}/{p.capacity} • باقیمانده: {spotsLeft}
                </p>
                <div className="flex items-center justify-between">
                  <span className="font-bold">
                    {p.price === 0 ? 'رایگان' : p.price.toLocaleString('fa-IR') + ' تومان'}
                  </span>
                  {isRegistered ? (
                    <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                      <CheckCircle className="h-4 w-4" /> ثبت‌نام شده
                    </span>
                  ) : (
                    <Button size="sm" onClick={() => register(p.id)} disabled={spotsLeft <= 0}>
                      ثبت‌نام
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
