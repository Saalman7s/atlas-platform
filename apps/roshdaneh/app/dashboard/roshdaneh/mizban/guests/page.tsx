'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, UserPlus, ChevronLeft, Trash2 } from 'lucide-react'

interface Guest {
  id: string
  name: string
  phone: string
  group: string
}

const initialGuests: Guest[] = [
  { id: '1', name: 'محمد حسینی', phone: '09121234567', group: 'گروه ۱' },
  { id: '2', name: 'فاطمه کریمی', phone: '09129876543', group: 'گروه ۲' },
]

export default function GuestsPage() {
  const [guests, setGuests] = useState(initialGuests)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')

  const addGuest = () => {
    if (!newName.trim()) return
    setGuests((g) => [...g, { id: Date.now().toString(), name: newName.trim(), phone: newPhone.trim(), group: 'عمومی' }])
    setNewName('')
    setNewPhone('')
    setShowAdd(false)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">مهمان‌ها</h1>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <UserPlus className="h-4 w-4 ml-1" /> افزودن مهمان
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام مهمان"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="شماره تماس"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={addGuest}>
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
        {guests.map((g) => (
          <Card key={g.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-500 text-sm font-bold">
                {g.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold">{g.name}</p>
                <p className="text-xs text-muted-foreground">
                  {g.phone} • {g.group}
                </p>
              </div>
              <button className="text-muted-foreground hover:text-red-500" onClick={() => setGuests((gg) => gg.filter((x) => x.id !== g.id))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </CardContent>
          </Card>
        ))}
        {guests.length === 0 && (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              مهمانی ثبت نشده است.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
