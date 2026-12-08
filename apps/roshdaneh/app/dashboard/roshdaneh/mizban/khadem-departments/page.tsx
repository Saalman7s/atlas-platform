'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Building2, Plus, ChevronLeft, ToggleLeft, ToggleRight } from 'lucide-react'

interface Department {
  id: string
  name: string
  active: boolean
  members: number
}

const initialDepts: Department[] = [
  { id: '1', name: 'پذیرش', active: true, members: 8 },
  { id: '2', name: 'آشپزخانه', active: true, members: 5 },
  { id: '3', name: 'نگهبانی', active: true, members: 4 },
  { id: '4', name: 'نظافت', active: false, members: 3 },
  { id: '5', name: 'فرهنگی', active: true, members: 6 },
]

export default function KhademDepartmentsPage() {
  const [depts, setDepts] = useState(initialDepts)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')

  const toggle = (id: string) => {
    setDepts((d) => d.map((x) => (x.id === id ? { ...x, active: !x.active } : x)))
  }

  const addDept = () => {
    if (!newName.trim()) return
    setDepts((d) => [...d, { id: Date.now().toString(), name: newName.trim(), active: true, members: 0 }])
    setNewName('')
    setShowAdd(false)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">بخش‌های خادمان</h1>
      </div>

      <p className="text-sm text-muted-foreground">
        بخش‌ها بین دوره‌ها باقی می‌مانند و هرگز حذف نمی‌شوند؛ فقط می‌توانید غیرفعالشان کنید.
      </p>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> بخش جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 flex gap-2">
            <input
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام بخش"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Button size="sm" onClick={addDept}>
              افزودن
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {depts.map((d) => (
          <Card key={d.id} className={!d.active ? 'opacity-60' : ''}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-bold">{d.name}</p>
                <p className="text-xs text-muted-foreground">{d.members} عضو</p>
              </div>
              <button onClick={() => toggle(d.id)}>
                {d.active ? (
                  <ToggleRight className="h-6 w-6 text-emerald-500" />
                ) : (
                  <ToggleLeft className="h-6 w-6 text-muted-foreground" />
                )}
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
