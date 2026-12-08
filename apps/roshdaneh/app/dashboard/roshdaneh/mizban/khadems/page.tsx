'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, ChevronLeft, Plus, Search, CheckCircle, XCircle, UserCheck, Building2 } from 'lucide-react'

interface Khadem {
  id: string
  name: string
  phone: string
  department: string
  present: boolean
  date: string
}

const initialKhadems: Khadem[] = [
  { id: '1', name: 'علی رضایی', phone: '09121234567', department: 'پذیرش', present: true, date: '۱۶ تیر' },
  { id: '2', name: 'فاطمه محمدی', phone: '09129876543', department: 'آشپزخانه', present: true, date: '۱۶ تیر' },
  { id: '3', name: 'حسین کریمی', phone: '09121112233', department: 'نگهبانی', present: false, date: '۱۵ تیر' },
  { id: '4', name: 'مریم احمدی', phone: '09124445566', department: 'نظافت', present: true, date: '۱۶ تیر' },
]

const departments = ['پذیرش', 'آشپزخانه', 'نگهبانی', 'نظافت', 'فرهنگی']

export default function KhademsPage() {
  const [khadems, setKhadems] = useState(initialKhadems)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newDept, setNewDept] = useState('پذیرش')

  const filtered = khadems.filter(
    (k) => k.name.includes(search) || k.phone.includes(search) || k.department.includes(search),
  )

  const togglePresent = (id: string) => {
    setKhadems((k) => k.map((x) => (x.id === id ? { ...x, present: !x.present } : x)))
  }

  const addKhadem = () => {
    if (!newName.trim()) return
    setKhadems((k) => [
      { id: Date.now().toString(), name: newName.trim(), phone: newPhone.trim(), department: newDept, present: false, date: 'امروز' },
      ...k,
    ])
    setNewName('')
    setNewPhone('')
    setShowAdd(false)
  }

  const presentCount = khadems.filter((k) => k.present).length

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">خادم‌ها</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-3 text-center"><p className="text-2xl font-black text-primary">{khadems.length}</p><p className="text-xs text-muted-foreground">کل</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-2xl font-black text-emerald-500">{presentCount}</p><p className="text-xs text-muted-foreground">حاضر</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-2xl font-black text-red-500">{khadems.length - presentCount}</p><p className="text-xs text-muted-foreground">غایب</p></CardContent></Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm" placeholder="جستجو..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Add */}
      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> خادم جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام *" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره تماس" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
            <select className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" value={newDept} onChange={(e) => setNewDept(e.target.value)}>
              {departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <div className="flex gap-2">
              <Button size="sm" onClick={addKhadem} disabled={!newName.trim()}>افزودن</Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* List */}
      <div className="space-y-2">
        {filtered.map((k) => (
          <Card key={k.id} className={!k.present ? 'opacity-70' : ''}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                {k.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">{k.name}</p>
                <p className="text-xs text-muted-foreground">
                  {k.phone && `${k.phone} • `}{k.department} • {k.date}
                </p>
              </div>
              <button onClick={() => togglePresent(k.id)}>
                {k.present ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                    <CheckCircle className="h-3 w-3" /> حاضر
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-full">
                    <XCircle className="h-3 w-3" /> غایب
                  </span>
                )}
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
