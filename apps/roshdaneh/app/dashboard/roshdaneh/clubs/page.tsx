'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, MessageSquare, ChevronLeft, Plus, Loader2, Layers, Trophy, MapPin, ShieldCheck } from 'lucide-react'

interface Club {
  id: string
  name: string
  about: string | null
  city: string | null
  logoUrl: string | null
  managerName: string | null
  memberCount: number
  postCount: number
  unitCount: number
  challengeCount: number
  membershipStatus: string | null
  canManage: boolean
}

export default function ClubsPage() {
  const [clubs, setClubs] = useState<Club[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const fetchClubs = useCallback((signal?: AbortSignal) => {
    return fetch('/api/clubs', { signal })
      .then(async (res) => {
        if (res.status === 401) throw new Error('برای دیدن باشگاه‌ها باید وارد شوید')
        if (!res.ok) throw new Error('خطا در دریافت باشگاه‌ها')
        const data = await res.json()
        if (!signal?.aborted) setClubs(data.clubs ?? [])
      })
      .catch((error: unknown) => {
        if (!signal?.aborted) setError(error instanceof Error ? error.message : 'خطا')
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false)
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void fetchClubs(controller.signal)
    return () => controller.abort()
  }, [fetchClubs])

  const retryClubs = () => {
    setError(null)
    setLoading(true)
    void fetchClubs()
  }

  const handleJoin = async (clubId: string, leave: boolean) => {
    setBusy(clubId)
    try {
      const res = await fetch(`/api/clubs/${clubId}/join`, { method: leave ? 'DELETE' : 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'خطا')
      setClubs((cs) => cs.map((c) => (c.id === clubId ? { ...c, membershipStatus: data.status ?? null } : c)))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا در عضویت')
    } finally {
      setBusy(null)
    }
  }

  const statusLabel = (s: string | null) => {
    if (s === 'approved') return 'عضو'
    if (s === 'pending') return 'در انتظار تأیید'
    if (s === 'rejected') return 'رد شده'
    return 'عضو نیستید'
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" aria-label="بازگشت به رشدانه" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black">باشگاه‌ها</h1>
          <p className="text-xs text-muted-foreground">باشگاه‌ها، واحدها و چالش‌های رشدانه</p>
        </div>
        <Button size="sm" variant="outline" asChild><Link href="/dashboard/roshdaneh/clubs/organization">باشگاه‌های مجموعه</Link></Button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="mb-2 text-sm text-red-500">{error}</p>
            <Button size="sm" onClick={retryClubs}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <div className="space-y-3">
          {clubs.map((club) => {
            const joined = club.membershipStatus === 'approved'
            return (
              <Card key={club.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    {club.logoUrl ? (
                      <img src={club.logoUrl} alt={club.name} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-lg font-black text-primary">
                        {club.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/dashboard/roshdaneh/clubs/${club.id}`} className="font-bold hover:underline">{club.name}</Link>
                        {joined && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-600">عضو</span>}
                        {club.canManage && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">مدیر</span>}
                      </div>
                      {club.about && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{club.about}</p>}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        {club.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{club.city}</span>}
                        <span className="flex items-center gap-1"><Users className="h-3 w-3" />{club.memberCount} عضو</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" />{club.postCount} پست</span>
                        <span className="flex items-center gap-1"><Layers className="h-3 w-3" />{club.unitCount} واحد</span>
                        <span className="flex items-center gap-1"><Trophy className="h-3 w-3" />{club.challengeCount} چالش</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="ghost" asChild>
                      <Link href={`/dashboard/roshdaneh/clubs/${club.id}`}>ورود به باشگاه</Link>
                    </Button>
                    {!club.membershipStatus && (
                      <Button size="sm" variant="primary" onClick={() => handleJoin(club.id, false)} disabled={busy === club.id}>
                        {busy === club.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Plus className="ml-1 h-4 w-4" />درخواست عضویت</>}
                      </Button>
                    )}
                    {club.membershipStatus === 'pending' && (
                      <Button size="sm" variant="outline" onClick={() => handleJoin(club.id, true)} disabled={busy === club.id}>لغو درخواست</Button>
                    )}
                    {joined && (
                      <Button size="sm" variant="outline" onClick={() => handleJoin(club.id, true)} disabled={busy === club.id}>ترک باشگاه</Button>
                    )}
                    <span className="text-xs text-muted-foreground">{statusLabel(club.membershipStatus)}</span>
                  </div>
                  {club.managerName && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldCheck className="h-3 w-3" />مدیر باشگاه: {club.managerName}</p>
                  )}
                </CardContent>
              </Card>
            )
          })}
          {clubs.length === 0 && (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">باشگاهی یافت نشد.</CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
