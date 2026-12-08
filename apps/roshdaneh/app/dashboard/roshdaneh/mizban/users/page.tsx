'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Users, ChevronLeft, Shield, User } from 'lucide-react'

interface MUser { id: string; fullName: string; username: string; role: string; modules: string[]; active: boolean }

export default function UsersPage() {
  const [users, setUsers] = useState<MUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/users')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setUsers(data.users ?? [])
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">کاربران مجموعه</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <div className="space-y-2">
          {users.map((u) => (
            <Card key={u.id} className={!u.active ? 'opacity-60' : ''}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  {u.role === 'ADMIN' || u.role === 'SUPERADMIN' ? <Shield className="h-5 w-5 text-amber-500" /> : <User className="h-5 w-5 text-primary" />}
                </div>
                <div className="flex-1">
                  <p className="font-bold">{u.fullName}</p>
                  <p className="text-xs text-muted-foreground">@{u.username} • {u.role}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${u.active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                  {u.active ? 'فعال' : 'غیرفعال'}
                </span>
              </CardContent>
            </Card>
          ))}
          {users.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">کاربری یافت نشد.</p>}
        </div>
      )}
    </div>
  )
}