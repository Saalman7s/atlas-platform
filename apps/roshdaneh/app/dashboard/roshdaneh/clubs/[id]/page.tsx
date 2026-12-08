'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import {
  Users,
  MessageSquare,
  UserPlus,
  Edit,
  Trash2,
  ChevronLeft,
  Send,
  Loader2,
} from 'lucide-react'

interface Member {
  userId: string
  username: string
  displayName: string | null
  avatarUrl: string | null
  status: string
  requestedAt: string
}

interface Post {
  id: string
  body: string
  createdAt: string
  user: { id: string; username: string; displayName: string | null; avatarUrl: string | null }
}

interface ClubDetail {
  id: string
  name: string
  memberCount: number
  postCount: number
  myStatus: string | null
  members: Member[]
  posts: Post[]
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'همین الان'
  if (mins < 60) return `${mins} دقیقه پیش`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ساعت پیش`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} روز پیش`
  return new Date(dateStr).toLocaleDateString('fa-IR')
}

export default function ClubDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id

  const [club, setClub] = useState<ClubDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newPost, setNewPost] = useState('')
  const [posting, setPosting] = useState(false)
  const [joining, setJoining] = useState(false)

  const fetchClub = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/clubs/${id}`)
      if (!res.ok) {
        if (res.status === 401) throw new Error('برای دیدن باشگاه باید وارد شوید')
        if (res.status === 404) throw new Error('باشگاه یافت نشد')
        throw new Error('خطا در دریافت باشگاه')
      }
      const data = await res.json()
      setClub(data.club)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) fetchClub()
  }, [id])

  const handleJoin = async () => {
    setJoining(true)
    try {
      const res = await fetch(`/api/clubs/${id}/join`, { method: 'POST' })
      if (!res.ok) throw new Error('خطا')
      const data = await res.json()
      setClub((c) => (c ? { ...c, myStatus: data.status } : c))
    } catch {
      setError('خطا در عضویت')
    } finally {
      setJoining(false)
    }
  }

  const handlePost = async () => {
    if (!newPost.trim()) return
    setPosting(true)
    try {
      const res = await fetch(`/api/clubs/${id}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: newPost.trim() }),
      })
      if (!res.ok) throw new Error('خطا')
      const data = await res.json()
      setClub((c) =>
        c ? { ...c, posts: [data.post, ...c.posts], postCount: c.postCount + 1 } : c,
      )
      setNewPost('')
    } catch {
      setError('خطا در ارسال پست')
    } finally {
      setPosting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !club) {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/roshdaneh/clubs" className="text-muted-foreground">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-black">باشگاه</h1>
        </div>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error || 'باشگاه یافت نشد'}</p>
            <Link href="/dashboard/roshdaneh/clubs">
              <Button size="sm">بازگشت</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const joined = club.myStatus === 'approved' || club.myStatus === 'pending'

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/clubs" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">{club.name}</h1>
      </div>

      {/* Club Header */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white font-bold text-2xl shrink-0">
              {club.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-black">{club.name}</h2>
              <p className="text-sm text-muted-foreground">
                {club.memberCount} عضو • {club.postCount} پست
              </p>
              <div className="mt-2">
                {club.myStatus === 'approved' ? (
                  <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                    عضو باشگاه
                  </span>
                ) : club.myStatus === 'pending' ? (
                  <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-1 rounded-full">
                    در انتظار تأیید
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">عضو نیستید</span>
                )}
              </div>
            </div>
          </div>
          <Button
            size="sm"
            variant={joined ? 'outline' : 'primary'}
            onClick={handleJoin}
            disabled={joining}
          >
            {joining ? <Loader2 className="h-4 w-4 animate-spin" /> : joined ? 'ترک باشگاه' : 'عضویت'}
          </Button>
        </CardContent>
      </Card>

      {/* Members */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h2 className="font-bold">اعضا ({club.members.length})</h2>
          <div className="space-y-2">
            {club.members.map((m) => (
              <div key={m.userId} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                  {(m.displayName || m.username).charAt(0)}
                </div>
                <div className="flex-1">
                  <span className="text-sm font-medium">{m.displayName || m.username}</span>
                  {m.status === 'pending' && (
                    <span className="text-xs text-amber-500 mr-2">(در انتظار)</span>
                  )}
                </div>
              </div>
            ))}
            {club.members.length === 0 && (
              <p className="text-sm text-muted-foreground">هنوز عضوی ثبت نشده.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Posts */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h2 className="font-bold">پست‌های باشگاه</h2>
          {joined && (
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="پست جدید..."
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePost()}
              />
              <Button size="sm" onClick={handlePost} disabled={posting}>
                {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          )}
          <div className="space-y-2">
            {club.posts.map((p) => (
              <div key={p.id} className="p-3 rounded-lg border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold">{p.user.displayName || p.user.username}</span>
                  <span className="text-xs text-muted-foreground">{timeAgo(p.createdAt)}</span>
                </div>
                <p className="text-sm">{p.body}</p>
              </div>
            ))}
            {club.posts.length === 0 && (
              <p className="text-sm text-muted-foreground">پستی ثبت نشده است.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Links */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/dashboard/roshdaneh/programs">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="p-3 text-center text-sm font-medium">اردوها و دوره‌ها</CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/challenges">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="p-3 text-center text-sm font-medium">چالش‌ها</CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
