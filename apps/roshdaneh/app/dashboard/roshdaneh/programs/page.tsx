'use client'

import { Card, CardContent, Button } from '@atlas/ui'
import { kPrograms } from '@/lib/roshdaneh-catalog'

export default function ProgramsPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">ثبت‌نام دوره‌ها</h1>
      <div className="space-y-3">
        {kPrograms.map((p) => (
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
                ظرفیت: {p.taken}/{p.capacity}
              </p>
              <div className="flex items-center justify-between">
                <span className="font-bold">
                  {p.price === 0 ? 'رایگان' : p.price.toLocaleString('fa-IR') + ' تومان'}
                </span>
                <Button size="sm">ثبت‌نام</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}