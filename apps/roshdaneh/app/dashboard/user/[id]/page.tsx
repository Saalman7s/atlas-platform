'use client'

import { useEffect, useState } from 'react'
import { api, errorText } from '@/lib/messaging/client'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { PublicActivityTimeline } from '@/components/activities/activity-timeline'
import {
  ChevronLeft, Loader2, UserPlus, UserMinus, Calendar,
  BookOpen, BadgeCheck,
} from 'lucide-react'

interface PubUser {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  role: string
  createdAt: string
  posts: { id: string; body: string; createdAt: string; book: { title: string } }[]
  _count: { posts: number; followers: number; following: number }
}

export default function UserProfilePage() {
  const { id } = useParams<{ id: string }>()
  return <PublicProfile key={id} id={id} />
}

function PublicProfile({ id }: { id: string }) {
  const [user, setUser] = useState<PubUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const [isFollowing, setIsFollowing] = useState(false)
  const [isSelf, setIsSelf] = useState(false)
  const [acting, setActing] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/users/${id}`, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error('کاربر یافت نشد'); return r.json() })
      .then((d) => {
        setUser(d.user); setIsFollowing(!!d.isFollowing); setIsSelf(!!d.isSelf)
      })
      .catch((e) => { if (!controller.signal.aborted) setError(e.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id])

  const [followError, setFollowError] = useState('')
  const toggleFollow = async () => {
    setActing(true)
    setFollowError('')
    try {
      const response = await fetch(`/api/users/${id}`, { method: isFollowing ? 'DELETE' : 'POST' })
      if (!response.ok) throw new Error()
      const { following } = await response.json()
      setIsFollowing(following)
      setUser((previous) => {
        if (!previous || following === isFollowing) return previous
        const followers = Math.max(0, previous._count.followers + (following ? 1 : -1))
        return { ...previous, _count: { ...previous._count, followers } }
      })
    } catch {
      setFollowError('تغییر وضعیت دنبال‌کردن انجام نشد. دوباره تلاش کنید.')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

  if (error || !user) {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <Link href="/dashboard" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <Card><CardContent className="p-6 text-center">
          <p className="text-sm text-red-500 mb-2">{error || 'کاربر یافت نشد'}</p>
        </CardContent></Card>
      </div>
    )
  }

  const displayName = user.displayName || user.username
  const initial = displayName.charAt(0)
  const joined = new Date(user.createdAt).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long' })

  return (
    <div className="space-y-0" dir="rtl">
      <div className="relative h-32 md:h-44 w-full overflow-hidden bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600">
        {user.bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.bannerUrl} alt="banner" className="h-full w-full object-cover" />
        )}
        <div className="absolute top-3 left-3">
          <Link href="/dashboard" className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </div>
      </div>

      <div className="px-4 md:px-6 -mt-12 relative z-10">
        <div className="flex items-end justify-between gap-3">
          <div className="relative">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-background bg-gradient-to-br from-violet-500 to-pink-500 text-3xl font-bold text-white shadow-lg overflow-hidden">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : initial}
            </div>
            {(user.role === 'admin' || user.role === 'guide') && (
              <span className="absolute -top-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-background">
                <BadgeCheck className="h-6 w-6 text-sky-500" />
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2 pb-2">
            {!isSelf && <Button size="sm" variant="outline" onClick={() => {
              api<{ id: string }>('/api/conversations', { kind: 'DIRECT', toUserId: user.id })
                .then(room => router.push('/dashboard/messages/chat/' + room.id)).catch(e => setFollowError(errorText(e)))
            }}>پیام</Button>}
            {!isSelf && (
              <Button size="sm" variant={isFollowing ? 'outline' : 'primary'} onClick={toggleFollow} disabled={acting}>
                {acting ? <Loader2 className="h-4 w-4 animate-spin" /> : isFollowing ? <><UserMinus className="h-4 w-4 ml-1" /> دنبال نکردن</> : <><UserPlus className="h-4 w-4 ml-1" /> دنبال کردن</>}
              </Button>
            )}
          </div>
        </div>

        {followError && <p role="alert" className="mt-2 text-sm text-destructive">{followError}</p>}
        <div className="mt-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-black break-all">{displayName}</h1>
            {(user.role === 'admin' || user.role === 'guide') && <BadgeCheck className="h-5 w-5 text-sky-500" />}
          </div>
          <p className="text-sm text-muted-foreground break-all">@{user.username}</p>
        </div>

        {user.bio && <p className="mt-3 text-sm leading-7 whitespace-pre-wrap break-words">{user.bio}</p>}

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> عضویت از {joined}</span>
          <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {{ personal: 'کاربر', guide: 'راهنما', coach: 'مربی', admin: 'مدیر' }[user.role] ?? user.role}</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href={`/dashboard/user/${user.id}/following`} className="hover:underline"><span className="font-black">{user._count.following}</span> <span className="text-muted-foreground">دنبال‌شونده</span></Link>
          <Link href={`/dashboard/user/${user.id}/followers`} className="hover:underline"><span className="font-black">{user._count.followers}</span> <span className="text-muted-foreground">دنبال‌کننده</span></Link>
          <span><span className="font-black">{user._count.posts}</span> <span className="text-muted-foreground">پست</span></span>
        </div>
      </div>

      <div className="p-4 md:p-6">
        <h2 className="mb-3 font-bold">آخرین پست‌ها</h2>
        {user.posts.length === 0 && <p className="text-sm text-muted-foreground">هنوز پستی ثبت نشده است.</p>}
        {user.posts.map((post) => <article key={post.id} className="space-y-2 border-b py-3 text-sm">
          <h3 className="font-medium">{post.book.title}</h3>
          <p className="whitespace-pre-wrap break-words">{post.body}</p>
          <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString('fa-IR')}</time>
        </article>)}
      </div>
      <div className="p-4 md:p-6"><PublicActivityTimeline ownerId={id} /></div>
    </div>
  )
}
