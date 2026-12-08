'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, Plus, ChevronLeft, Shield, User } from 'lucide-react'

interface User {
  id: string
  name: string
  username: string
  role: string
  active: boolean
}

const initialUsers: User[] = [
  { id: '1', name: 'علی رضایی', username: 'ali_r', role: 'ADMIN', active: true },
  { id: '2', name: 'فاطمه محمدی', username: 'fatemeh_m', role: 'USER', active: true },
  { id: '3', name: 'حسین کریمی', username: 'hossein_k', role: 'USER', active: false },
]

const roles = ['ADMIN', 'USER', 'SUPERADMIN']

export default function UsersPage() {
  const [users, setUsers] = useState(initialUsers)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newRole, setNewRole] = useState('USER')

  const addUser = () => {
    if (!newName.trim() || !newUsername.trim()) return
    setUsers((u) => [...u, { id: Date.now().toString(), name: newName.trim(), username: newUsername.trim(), role: newRole, active: true }])
    setNewName('')
    setNewUsername('')
    setShowAdd(false)
  }

  const toggleActive = (id: string) => {
    setUsers((u) => u.map((x) => (x.id === id ? { ...x, active: !x.active } : x)))
  }

  const changeRole = (id: string, role: string) => {
    setUsers((u) => u.map((x) => (x.id === id ? { ...x, role } : x)))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">کاربران مجموعه</h1>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> کاربر جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام کاربری"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
            />
            <select
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button size="sm" onClick={addUser}>
                ایجاد
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {users.map((u) => (
          <Card key={u.id} className={!u.active ? 'opacity-60' : ''}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                {u.role === 'ADMIN' || u.role === 'SUPERADMIN' ? (
                  <Shield className="h-5 w-5 text-amber-500" />
                ) : (
                  <User className="h-5 w-5 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <p className="font-bold">{u.name}</p>
                <p className="text-xs text-muted-foreground">
                  @{u.username} • {u.role}
                </p>
              </div>
              <select
                className="rounded-lg border border-border bg-background px-2 py-1 text-xs"
                value={u.role}
                onChange={(e) => changeRole(u.id, e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button onClick={() => toggleActive(u.id)}>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${u.active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                  {u.active ? 'فعال' : 'غیرفعال'}
                </span>
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
