'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Building, Plus, ChevronLeft, Users } from 'lucide-react'

interface Tenant {
  id: string
  name: string
  users: number
  active: boolean
}

const initialTenants: Tenant[] = [
  { id: '1', name: 'مؤسسه تربیتی حرکت', users: 24, active: true },
  { id: '2', name: 'ادبستان جوانه‌ها', users: 12, active: true },
  { id: '3', name: 'بسیج خواهران', users: 8, active: false },
]

export default function TenantsPage() {
  const [tenants, setTenants] = useState(initialTenants)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')

  const addTenant = () => {
    if (!newName.trim()) return
    setTenants((t) => [...t, { id: Date.now().toString(), name: newName.trim(), users: 0, active: true }])
    setNewName('')
    setShowAdd(false)
  }

  const toggle = (id: string) => {
    setTenants((t) => t.map((x) => (x.id === id ? { ...x, active: !x.active } : x)))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">مستأجرها</h1>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> مستأجر جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 flex gap-2">
            <input
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام مستأجر"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Button size="sm" onClick={addTenant}>
              ایجاد
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {tenants.map((t) => (
          <Card key={t.id} className={!t.active ? 'opacity-60' : ''}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Building className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-bold">{t.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Users className="h-3 w-3" /> {t.users} کاربر
                </p>
              </div>
              <button onClick={() => toggle(t.id)}>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${t.active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                  {t.active ? 'فعال' : 'غیرفعال'}
                </span>
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
