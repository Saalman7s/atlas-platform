'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { Users, ChevronLeft, Plus, Search, Trash2, Loader2, UserCheck } from 'lucide-react'

interface Coach {
  id: string
  name: string
  username: string
  cohorts: string[]
  active: boolean
}

export default function CoachesPage() {
  const [coaches, setCoaches] = useState<Coach[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUsername, setNewUsername] = useState('')

  useEffect(() => {
    // Load coaches from admin users filtered by role
    fetch('/api/admin/users')
      .then((r) => r.json())
      .then((d) => {
        const list = (d.users ?? [])
          .filter((u: any) => u.role === 'coach' || u.requestedRole === 'coach')
          .map((u: any) => ({
            id: u.id,
            name: u.displayName ?? u.username,
            username: u.username,
            cohorts: [],
            active: u.accountStatus !== 'blocked',
          }))
        setCoaches(list)
      })
      .finally(() => setLoading(false))
  }, [])

  const addCoach = async () => {
    if (!newName.trim() || !newUsername.trim()) return
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: newUsername, role: 'coach' }),
    })
    setCoaches((c) => [...c, { id: Date.now().toString(), name: newName.trim(), username: newUsername.trim(), cohorts: [], active: true }])
    setNewName(''); setNewUsername(''); setShowAdd(false)
  }

  const removeCoach = (id: string) => {
    if (!confirm('حذف شود؟')) return
    setCoaches((c) => c.filter((x) => x.id !== id))
  }

  const filtered = coaches.filter((c) => !search || c.name.includes(search) || c.username.includes(search))

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/admin/users" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">مدیریت راهبران (مربیان)</h1>
        <UserCheck className="h-5 w-5 text-primary" />
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> افزودن راهبر
      </Button>

      {showAdd && (
        <Card><CardContent className="p-4 space-y-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="نام" />
          <Input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="نام کاربری" />
          <div className="flex gap-2">
            <Button size="sm" onClick={addCoach} disabled={!newName.trim() || !newUsername.trim()}>افزودن</Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
          </div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو..." className="pr-9" />
      </div>

      {loading && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      <div className="space-y-2">
        {filtered.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                {c.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold">{c.name}</p>
                <p className="text-xs text-muted-foreground">@{c.username} · {c.cohorts.length} فهرست</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => removeCoach(c.id)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
