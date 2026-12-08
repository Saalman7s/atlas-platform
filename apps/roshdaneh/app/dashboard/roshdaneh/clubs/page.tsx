'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, ChevronLeft, Plus, Loader2 } from 'lucide-react'

interface Club {
  id: string
  name: string
  memberCount: number
  postCount: number
  membershipStatus: string | null
}

export default function ClubsPage() {
  const [clubs, setClubs] = useState<Club[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [joining, setJoining] = useState<string | null>(null)

  const fetchClubs = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/clubs')
      if (!res.ok) {
        if (res.status === 401) throw new Error('برای دیدن باشگاه‌ها باید وارد شوید')
        throw new Error('خطا در دریافت باشگاه‌ها')
      }
      const data = await res.json()
      setClubs(data.clubs ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchClubs()
  }, [])

  const handleJoin = async (clubId: string) => {
    setJoining(clubId)
    try {
      const res = await fetch(`/api/clubs/${clubId}/join`, { method: 'POST' })
      if (!res.ok) throw new Error('خطا')
      const data = await res.json()
      setClubs((cs) =>
        cs.map((c) => (c.id === clubId ? { ...c, membershipStatus: data.status } : c)),
      )
    } catch {
      setError('خطا در عضویت')
    } finally {
      setJoining(null)
    }
  }

  const statusLabel = (s: string | null) => {
    if (s === 'approved') return 'عضو'
    if (s === 'pending') return 'در انتظار تأیید'
    if (s === 'rejected') return 'رد شده'
    return 'عضویت'
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">باشگاه‌ها</h1>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
            <Button size="sm" onClick={fetchClubs}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <div className="space-y-3">
          {clubs.map((club) => (
            <Card key={club.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold">{club.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {club.memberCount} عضو • {club.postCount} پست
                  </p>
                </div>
                <div className="flex gap-1">
                  <Link href={`/dashboard/roshdaneh/clubs/${club.id}`}>
                    <Button size="sm" variant="ghost">ورود</Button>
                  </Link>
                  <Button
                    size="sm"
                    variant={club.membershipStatus ? 'outline' : 'secondary'}
                    onClick={() => handleJoin(club.id)}
                    disabled={joining === club.id}
                  >
                    {joining === club.id ? <Loader2 className="h-4 w-4 animate-spin" /> : statusLabel(club.membershipStatus)}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {clubs.length === 0 && (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                باشگاهی یافت نشد.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
