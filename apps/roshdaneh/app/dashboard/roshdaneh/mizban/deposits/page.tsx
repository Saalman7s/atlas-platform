'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Package, Plus, ChevronLeft, Search, Printer } from 'lucide-react'

interface Deposit {
  id: string
  depositor: string
  items: string
  date: string
  returned: boolean
}

const initialDeposits: Deposit[] = [
  { id: '1', depositor: 'علی رضایی', items: 'کیف، کفش', date: '۱۵ تیر', returned: false },
  { id: '2', depositor: 'فاطمه محمدی', items: 'کتاب، شال', date: '۱۴ تیر', returned: true },
  { id: '3', depositor: 'حسین کریمی', items: 'گوشی، کیف پول', date: '۱۶ تیر', returned: false },
]

export default function DepositsPage() {
  const [deposits, setDeposits] = useState(initialDeposits)
  const [showAdd, setShowAdd] = useState(false)
  const [newDepositor, setNewDepositor] = useState('')
  const [newItems, setNewItems] = useState('')
  const [search, setSearch] = useState('')

  const addDeposit = () => {
    if (!newDepositor.trim()) return
    setDeposits((d) => [...d, { id: Date.now().toString(), depositor: newDepositor.trim(), items: newItems.trim(), date: 'امروز', returned: false }])
    setNewDepositor('')
    setNewItems('')
    setShowAdd(false)
  }

  const markReturned = (id: string) => {
    setDeposits((d) => d.map((x) => (x.id === id ? { ...x, returned: true } : x)))
  }

  const filtered = deposits.filter((d) => d.depositor.includes(search) || d.items.includes(search))

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">امانات</h1>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm"
          placeholder="جستجو..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> امانات جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام سپارنده"
              value={newDepositor}
              onChange={(e) => setNewDepositor(e.target.value)}
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="اقلام سپرده‌شده"
              value={newItems}
              onChange={(e) => setNewItems(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={addDeposit}>
                ثبت
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {filtered.map((d) => (
          <Card key={d.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                <Package className="h-5 w-5 text-amber-500" />
              </div>
              <div className="flex-1">
                <p className="font-bold">{d.depositor}</p>
                <p className="text-xs text-muted-foreground">{d.items}</p>
                <p className="text-xs text-muted-foreground">{d.date}</p>
              </div>
              <div className="flex gap-2">
                {d.returned ? (
                  <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                    بازگردانده شد
                  </span>
                ) : (
                  <Button size="sm" onClick={() => markReturned(d.id)}>
                    بازگردانی
                  </Button>
                )}
                <Button size="sm" variant="ghost">
                  <Printer className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
