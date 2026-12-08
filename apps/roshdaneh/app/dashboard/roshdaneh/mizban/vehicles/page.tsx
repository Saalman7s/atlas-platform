'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Car, ChevronLeft, Search } from 'lucide-react'

interface Vehicle {
  id: string
  plate: string
  owner: string
  model: string
}

const vehicles: Vehicle[] = [
  { id: '1', plate: '۱۲ الف ۳۴۵ ۶۷', owner: 'علی رضایی', model: 'پراید' },
  { id: '2', plate: '۹۸ ب ۱۲۳ ۴۵', owner: 'فاطمه محمدی', model: 'پژو ۲۰۶' },
  { id: '3', plate: '۵۶ ج ۷۸۹ ۱۲', owner: 'حسین کریمی', model: 'سمند' },
]

export default function VehiclesPage() {
  const [search, setSearch] = useState('')

  const filtered = vehicles.filter(
    (v) => v.plate.includes(search) || v.owner.includes(search) || v.model.includes(search),
  )

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">وسایل نقلیه</h1>
      </div>

      <p className="text-sm text-muted-foreground">
        جست‌وجوی خودرو با پلاک برای پیدا کردن خودرو و صاحب آن
      </p>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm"
          placeholder="جستجوی پلاک، مالک یا مدل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        {filtered.map((v) => (
          <Card key={v.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Car className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-bold">{v.plate}</p>
                <p className="text-xs text-muted-foreground">
                  {v.owner} • {v.model}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              خودرویی یافت نشد.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
