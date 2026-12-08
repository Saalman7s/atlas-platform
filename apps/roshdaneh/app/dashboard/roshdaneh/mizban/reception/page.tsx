'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { DoorOpen, Users, CheckCircle, ChevronLeft, Search } from 'lucide-react'

interface Person {
  id: string
  name: string
  group: string
  admitted: boolean
}

const initialPersons: Person[] = [
  { id: '1', name: 'علی رضایی', group: 'گروه ۱', admitted: true },
  { id: '2', name: 'فاطمه محمدی', group: 'گروه ۱', admitted: true },
  { id: '3', name: 'حسین کریمی', group: 'گروه ۲', admitted: false },
  { id: '4', name: 'مریم احمدی', group: 'گروه ۲', admitted: false },
]

export default function ReceptionPage() {
  const [persons, setPersons] = useState(initialPersons)
  const [search, setSearch] = useState('')

  const admit = (id: string) => {
    setPersons((p) => p.map((x) => (x.id === id ? { ...x, admitted: true } : x)))
  }

  const filtered = persons.filter((p) => p.name.includes(search))

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پذیرش</h1>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm"
          placeholder="جستجوی نام..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        {filtered.map((p) => (
          <Card key={p.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                {p.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.group}</p>
              </div>
              {p.admitted ? (
                <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" /> پذیرفته شد
                </span>
              ) : (
                <Button size="sm" onClick={() => admit(p.id)}>
                  پذیرش
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
