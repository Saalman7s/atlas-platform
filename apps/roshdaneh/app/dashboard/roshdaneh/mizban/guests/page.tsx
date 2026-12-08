'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, ChevronLeft, Plus, Search, UserPlus, CheckCircle } from 'lucide-react'

interface Guest {
  id: string
  name: string
  phone: string
  group: string
  admitted: boolean
  date: string
}

const initialGuests: Guest[] = [
  { id: '1', name: 'علی رضایی', phone: '09121234567', group: 'گروه ۱', admitted: true, date: '۱۶ تیر' },
  { id: '2', name: 'فاطمه محمدی', phone: '09129876543', group: 'گروه ۲', admitted: true, date: '۱۶ تیر' },
  { id: '3', name: 'حسین کریمی', phone: '09121112233', group: 'گروه ۱', admitted: false, date: '۱۵ تیر' },
  { id: '4', name: 'مریم احمدی', phone: '09124445566', group: 'گروه ۳', admitted: false, date: '۱۵ تیر' },
]

const groups = [
  { id: '1', name: 'گروه ۱', members: 2, color: 'bg-blue-500' },
  { id: '2', name: 'گروه ۲', members: 1, color: 'bg-emerald-500' },
  { id: '3', name: 'گروه ۳', members: 1, color: 'bg-amber-500' },
]

export default function GuestsPage() {
  const [guests, setGuests] = useState(initialGuests)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newGroup, setNewGroup] = useState('گروه ۱')
  const [tab, setTab] = useState<'list' | 'groups'>('list')

  const filtered = guests.filter(
    (g) => g.name.includes(search) || g.phone.includes(search) || g.group.includes(search),
  )

  const addGuest = () => {
    if (!newName.trim()) return
    setGuests((g) => [
      { id: Date.now().toString(), name: newName.trim(), phone: newPhone.trim(), group: newGroup, admitted: false, date: 'امروز' },
      ...g,
    ])
    setNewName('')
    setNewPhone('')
    setShowAdd(false)
  }

  const toggleAdmitted = (id: string) => {
    setGuests((g) => g.map((x) => (x.id === id ? { ...x, admitted: !x.admitted } : x)))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">مهمان‌ها</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab('list')}
          className={`px-4 py-2 rounded-full text-sm ${tab === 'list' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
        >
          لیست مهمان‌ها
        </button>
        <button
          onClick={() => setTab('groups')}
          className={`px-4 py-2 rounded-full text-sm ${tab === 'groups' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
        >
          گروه‌ها
        </button>
      </div>

      {tab === 'list' ? (
        <>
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
            <UserPlus className="h-4 w-4 ml-1" /> مهمان جدید
          </Button>

          {showAdd && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام *" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره تماس" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
                <select className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" value={newGroup} onChange={(e) => setNewGroup(e.target.value)}>
                  {groups.map((g) => (
                    <option key={g.id} value={g.name}>{g.name}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <Button size="sm" onClick={addGuest} disabled={!newName.trim()}>افزودن</Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {filtered.map((g) => (
              <Card key={g.id} className={!g.admitted ? 'opacity-70' : ''}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-500 text-sm font-bold">
                    {g.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{g.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {g.phone && `${g.phone} • `}{g.group} • {g.date}
                    </p>
                  </div>
                  <button onClick={() => toggleAdmitted(g.id)}>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${g.admitted ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                      {g.admitted ? 'پذیرفته' : 'در انتظار'}
                    </span>
                  </button>
                  <Link href={`/dashboard/roshdaneh/mizban/guests/groups/${g.group.replace('گروه ', '')}`}>
                    <Button size="sm" variant="ghost">
                      <Users className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {groups.map((g) => (
            <Link key={g.id} href={`/dashboard/roshdaneh/mizban/guests/groups/${g.id}`}>
              <Card className="cursor-pointer hover:shadow-md">
                <CardContent className="p-4 space-y-2">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${g.color}/10`}>
                    <Users className={`h-6 w-6 ${g.color.replace('bg-', 'text-')}`} />
                  </div>
                  <p className="font-bold text-sm">{g.name}</p>
                  <p className="text-xs text-muted-foreground">{g.members} عضو</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
