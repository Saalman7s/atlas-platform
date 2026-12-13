'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Card, CardContent, Input } from '@atlas/ui'
import { Search, Users, Building2, CalendarDays } from 'lucide-react'
import { useDebounce } from '@/hooks/use-debounce'

type Member = { id: string; role: string; user: { name: string }; club: { id: string; name: string } }
type Club = { id: string; name: string; summary: string | null }
type Session = { id: string; title: string; sessionDate: string; club: { id: string; name: string } }
type SearchResults = { members: Member[]; clubs: Club[]; sessions: Session[] }

export default function UnifiedSearchPage() {
  const [q, setQ] = useState('')
  const { data: session } = useSession()
  const term = useDebounce(q.trim())
  const enabled = Boolean(session?.user?.id) && term.length >= 2 && term === q.trim()
  const { data, isFetching, isError } = useQuery({
    queryKey: ['unified-search', session?.user?.id, session?.user?.organizationId, term],
    enabled,
    async queryFn({ signal }): Promise<SearchResults> {
      const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal })
      if (!response.ok) throw new Error('جست‌وجو انجام نشد.')
      return response.json()
    },
  })
  const { members = [], clubs = [], sessions = [] } = (enabled ? data : undefined) ?? {}
  const loading = q.trim().length >= 2 && (term !== q.trim() || isFetching)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">جست‌وجوی یکپارچه</h1>
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="نام عضو، باشگاه یا جلسه" placeholder="نام عضو، باشگاه یا جلسه..." className="pr-9" />
      </div>
      {loading && <p role="status" className="text-sm text-muted-foreground">در حال جست‌وجو...</p>}
      {enabled && !loading && isError && <p className="text-sm text-muted-foreground">جست‌وجو انجام نشد.</p>}
      {enabled && !loading && data && !members.length && !clubs.length && !sessions.length && (
        <p role="status" className="text-sm text-muted-foreground">نتیجه‌ای یافت نشد.</p>
      )}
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
