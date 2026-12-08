'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Alert, AlertDescription, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { UserAvatar } from '@/components/ui/user-avatar'

type Profile = { id: string; name: string; bio: string | null; location: string | null; website: string | null; hasAvatar: boolean; createdAt: string; stats: { posts: number; clubs: number; likesReceived: number } }

export default function ProfileCard({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    fetch(`/api/profile/${userId}`).then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'پروفایل پیدا نشد.')
      if (active) setProfile(body.profile)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت پروفایل') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [userId])

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال دریافت پروفایل…</p>
  if (!profile) return <div className="mx-auto max-w-xl p-4 sm:p-6">{error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}</div>
  return <div className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6"><Card><CardContent className="space-y-5 p-6"><div className="flex items-center gap-4"><UserAvatar name={profile.name} image={profile.hasAvatar ? `/api/profile/${profile.id}/avatar` : null} size="xl" /><div><h1 className="text-2xl font-semibold">{profile.name}</h1>{profile.location && <p className="mt-1 text-sm text-muted-foreground">{profile.location}</p>}<p className="mt-1 text-xs text-muted-foreground">عضو رشدانه از {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(profile.createdAt))}</p></div></div>{profile.bio && <p className="whitespace-pre-wrap leading-7">{profile.bio}</p>}{profile.website && <a className="text-sm text-primary underline" href={profile.website} target="_blank" rel="noreferrer">پیوند شخصی</a>}<div className="grid grid-cols-3 gap-3 border-t pt-4 text-center"><div><p className="text-xl font-semibold">{profile.stats.posts}</p><p className="text-xs text-muted-foreground">نوشته</p></div><div><p className="text-xl font-semibold">{profile.stats.clubs}</p><p className="text-xs text-muted-foreground">باشگاه</p></div><div><p className="text-xl font-semibold">{profile.stats.likesReceived}</p><p className="text-xs text-muted-foreground">پسند دریافتی</p></div></div></CardContent></Card><Card><CardHeader><CardTitle className="text-base">در رشدانه</CardTitle></CardHeader><CardContent className="flex gap-3 text-sm"><Link className="text-primary underline" href="/dashboard">دیدن اکسپلور</Link><Link className="text-primary underline" href="/dashboard/clubs">باشگاه‌ها</Link></CardContent></Card></div>
}
