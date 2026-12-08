'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, UserPlus, CheckCircle, XCircle, ChevronLeft, Trash2 } from 'lucide-react'

interface Khadem {
  id: string
  name: string
  role: string
  present: boolean
  department: string
}

const initialKhadems: Khadem[] = [
  { id: '1', name: 'علی رضایی', role: 'سرپرست', present: true, department: 'پذیرش' },
  { id: '2', name: 'فاطمه محمدی', role: 'خادم', present: true, department: 'آشپزخانه' },
  { id: '3', name: 'حسین کریمی', role: 'خادم', present: false, department: 'نگهبانی' },
  { id: '4', name: 'مریم احمدی', role: 'خادم', present: true, department: 'پذیرش' },
]

export default function KhademsPage() {
  const [khadems, setKhadems] = useState(initialKhadems)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState('خادم')
  const [newDept, setNewDept] = useState('پذیرش')

  const togglePresent = (id: string) => {
    setKhadems((k) => k.map((x) => (x.id === id ? { ...x, present: !x.present } : x)))
  }

  const addKhadem = () => {
    if (!newName.trim()) return
    setKhadems((k) => [
      ...k,
      { id: Date.now().toString(), name: newName.trim(), role: newRole, present: false, department: newDept },
    ])
    setNewName('')
    setShowAdd(false)
  }

  const removeKhadem = (id: string) => {
    setKhadems((k) => k.filter((x) => x.id !== id))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">خادم‌ها</h1>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-emerald-500">{khadems.length}</p>
            <p className="text-xs text-muted-foreground">کل خادم‌ها</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-cyan-500">{khadems.filter((k) => k.present).length}</p>
            <p className="text-xs text-muted-foreground">حاضر</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-red-500">{khadems.filter((k) => !k.present).length}</p>
            <p className="text-xs text-muted-foreground">غایب</p>
          </CardContent>
        </Card>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <UserPlus className="h-4 w-4 ml-1" /> افزودن خادم
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام خادم"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <select
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            >
              <option>سرپرست</option>
              <option>خادم</option>
              <option>مسئول</option>
            </select>
            <select
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
            >
              <option>پذیرش</option>
              <option>آشپزخانه</option>
              <option>نگهبانی</option>
              <option>نظافت</option>
            </select>
            <div className="flex gap-2">
              <Button size="sm" onClick={addKhadem}>
                افزودن
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {khadems.map((k) => (
          <Card key={k.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                {k.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold">{k.name}</p>
                <p className="text-xs text-muted-foreground">
                  {k.role} • {k.department}
                </p>
              </div>
              <button onClick={() => togglePresent(k.id)}>
                {k.present ? (
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500" />
                )}
              </button>
              <button className="text-muted-foreground hover:text-red-500" onClick={() => removeKhadem(k.id)}>
                <Trash2 className="h-4 w-4" />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
