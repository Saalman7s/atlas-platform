'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, Input } from '@atlas/ui'
import { Search, Users, Building2, CalendarDays } from 'lucide-react'

type Member = { id: string; role: string; user: { name: string }; club: { id: string; name: string } }
type Club = { id: string; name: string; summary: string | null }
type Session = { id: string; title: string; sessionDate: string; club: { id: string; name: string } }

export default function UnifiedSearchPage() {
  const [q, setQ] = useState('')
  const [members, setMembers] = useState<Member[]>([])
  const [clubs, setClubs] = useState<Club[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) { setMembers([]); setClubs([]); setSessions([]); return }
    const ctrl = new AbortController()
    setLoading(true)
    fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => { setMembers(d.members ?? []); setClubs(d.clubs ?? []); setSessions(d.sessions ?? []) })
      .catch(() => {})
      .finally(() => setLoading(false))
    return () => ctrl.abort()
  }, [q])

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">جست‌وجوی یکپارچه</h1>
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام عضو، باشگاه یا جلسه..." className="pr-9" />
      </div>
      {loading && <p className="text-sm text-muted-foreground">در حال جست‌وجو...</p>}
      {clubs.length > 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h2 className="font-bold flex items-center gap-2"><Building2 className="h-4 w-4" />باشگاه‌ها</h2>
          {clubs.map((c) => <div key={c.id} className="text-sm">{c.name}</div>)}
        </CardContent></Card>
      )}
      {members.length > 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h2 className="font-bold flex items-center gap-2"><Users className="h-4 w-4" />اعضا</h2>
          {members.map((m) => <div key={m.id} className="text-sm">{m.user.name} — {m.club.name}</div>)}
        </CardContent></Card>
      )}
      {sessions.length > 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h2 className="font-bold flex items-center gap-2"><CalendarDays className="h-4 w-4" />جلسات</h2>
          {sessions.map((s) => <div key={s.id} className="text-sm">{s.title} — {s.club.name}</div>)}
        </CardContent></Card>
      )}
    </div>
  )
}
