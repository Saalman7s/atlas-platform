'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import {
  User, Settings, BookOpen, Trophy, Star, ChevronLeft, Edit3, Camera,
  Award, Users, Loader2, MapPin, Link as LinkIcon, Calendar, CheckCircle2,
  Shield, Globe, Heart, MessageCircle, Share2, MoreHorizontal, BadgeCheck,
  Ban, Flag, UserPlus, UserMinus, Eye,
} from 'lucide-react'
import { isValidIranianNationalCode, isValidUsername } from '@/app/utils/validators'

interface UserProfile {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  avatarKey: string | null
  bannerUrl: string | null
  role: string
  isSuperuser: boolean
  approvalStatus: string
  accountStatus: string
  libraryVisibility: string
  createdAt: string
  _count: { posts: number; followers: number; following: number; comments?: number }
}

const badges = [
  { name: 'خوانندهٔ فعال', icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { name: 'شرکت‌کننده', icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { name: 'ستارهٔ رشد', icon: Star, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { name: 'قهرمان چالش', icon: Trophy, color: 'text-purple-500', bg: 'bg-purple-500/10' },
]

const clubs = [
  { name: 'حلقهٔ مطالعاتی حرکت', role: 'عضو', members: 12 },
  { name: 'باشگاه کتاب‌خوانی', role: 'مدیر', members: 8 },
]

const isVerified = (u: UserProfile) => u.isSuperuser === true || u.role === 'admin' || u.role === 'guide'

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [username, setUsername] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [visibility, setVisibility] = useState('public')
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<'posts' | 'about' | 'activity'>('posts')

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => { if (!r.ok) throw new Error('خطا'); return r.json() })
      .then((data) => {
        setUser(data.user)
        setName(data.user?.displayName || data.user?.username || '')
        setBio(data.user?.bio || '')
        setUsername(data.user?.username || '')
        setBannerUrl(data.user?.bannerUrl || '')
        setAvatarUrl(data.user?.avatarUrl || '')
        setVisibility(data.user?.libraryVisibility || 'public')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const saveProfile = async () => {
    if (username && !isValidUsername(username)) {
      setError('نام کاربری نامعتبر است (۳ تا ۳۲ حرف انگلیسی، عدد یا _)'); return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: name, bio, username, bannerUrl: bannerUrl || null,
          avatarUrl: avatarUrl || null, libraryVisibility: visibility,
        }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || 'خطا در ذخیره')
      }
      const data = await res.json()
      setUser((u) => (u ? { ...u, ...data.user } : u))
      setEditing(false)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error && !user) {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
          <h1 className="text-xl font-black">پروفایل</h1>
        </div>
        <Card><CardContent className="p-6 text-center">
          <p className="text-sm text-red-500 mb-2">{error || 'کاربر یافت نشد'}</p>
          <p className="text-xs text-muted-foreground">برای دیدن پروفایل باید وارد شوید.</p>
        </CardContent></Card>
      </div>
    )
  }

  const u = user!
  const displayName = u.displayName || u.username
  const initial = displayName.charAt(0)
  const joined = new Date(u.createdAt).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long' })

  return (
    <div className="space-y-0" dir="rtl">
      {/* Banner (Twitter/GitHub/LinkedIn style) */}
      <div className="relative h-40 md:h-52 w-full overflow-hidden bg-gradient-to-br from-emerald-600 via-cyan-600 to-blue-700">
        {u.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={u.bannerUrl} alt="banner" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full opacity-60" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,.25), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,.15), transparent 40%)' }} />
        )}
        <div className="absolute top-3 left-3 flex gap-2">
          <Link href="/dashboard" className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <button className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60">
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Avatar + actions */}
      <div className="px-4 md:px-6 -mt-12 relative z-10">
        <div className="flex items-end justify-between gap-3">
          <div className="relative">
            <div className="flex h-24 w-24 md:h-28 md:w-28 items-center justify-center rounded-full border-4 border-background bg-gradient-to-br from-emerald-500 to-cyan-500 text-3xl font-bold text-white shadow-lg overflow-hidden">
              {u.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : initial}
            </div>
            {/* status dot */}
            <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-background bg-emerald-500" />
            {/* verified badge */}
            {(u.role === 'admin' || u.role === 'guide') && (
              <span className="absolute -top-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-background">
                <BadgeCheck className="h-6 w-6 text-sky-500" />
              </span>
            )}
          </div>
          <div className="flex gap-2 pb-2">
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Edit3 className="h-4 w-4 ml-1" /> ویرایش
            </Button>
            <Button size="sm" variant="outline">
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Name & handle */}
        <div className="mt-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-black">{displayName}</h1>
            {(u.role === 'admin' || u.role === 'guide') && <BadgeCheck className="h-5 w-5 text-sky-500" />}
            {u.approvalStatus === 'pending' && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-600">در انتظار تأیید</span>
            )}
            {u.accountStatus !== 'active' && (
              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-bold text-red-600">{u.accountStatus}</span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">@{u.username}</p>
        </div>

        {/* Bio */}
        {u.bio && <p className="mt-3 text-sm leading-7 whitespace-pre-wrap">{u.bio}</p>}

        {/* Meta (location, website, joined) - Twitter/GitHub style */}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> ایران</span>
          <a href="#" className="flex items-center gap-1 text-primary hover:underline"><LinkIcon className="h-3.5 w-3.5" /> roshdaneh.ir/@{u.username}</a>
          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> عضویت از {joined}</span>
          <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {u.libraryVisibility === 'public' ? 'پروفایل عمومی' : 'پروفایل خصوصی'}</span>
        </div>

        {/* Stats row (GitHub style) */}
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href={`/dashboard/user/${u.id}/following`} className="hover:underline">
            <span className="font-black">{u._count.following}</span> <span className="text-muted-foreground">دنبال‌شونده</span>
          </Link>
          <Link href={`/dashboard/user/${u.id}/followers`} className="hover:underline">
            <span className="font-black">{u._count.followers}</span> <span className="text-muted-foreground">دنبال‌کننده</span>
          </Link>
          <span><span className="font-black">{u._count.posts}</span> <span className="text-muted-foreground">پست</span></span>
          <span><span className="font-black">{u._count.comments ?? 0}</span> <span className="text-muted-foreground">نظر</span></span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 border-b border-border px-4 md:px-6">
        <div className="flex gap-6">
          {(['posts', 'about', 'activity'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-2 text-sm font-bold border-b-2 transition ${tab === t ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {t === 'posts' ? 'پست‌ها' : t === 'about' ? 'درباره' : 'فعالیت'}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-4">
        {tab === 'posts' && (
          <>
            {/* Badges */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-bold mb-3 flex items-center gap-2"><Award className="h-4 w-4 text-amber-500" /> نشان‌ها</h3>
                <div className="grid grid-cols-2 gap-2">
                  {badges.map((b, i) => {
                    const Icon = b.icon
                    return (
                      <div key={i} className={`flex items-center gap-2 p-2 rounded-lg ${b.bg}`}>
                        <Icon className={`h-5 w-5 ${b.color}`} />
                        <span className="text-sm font-medium">{b.name}</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Clubs */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-bold mb-3 flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> باشگاه‌ها</h3>
                {clubs.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{c.role} • {c.members} عضو</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                هنوز پستی ثبت نشده است. اولین پست خود را بنویسید.
              </CardContent>
            </Card>
          </>
        )}

        {tab === 'about' && (
          <Card>
            <CardContent className="p-4 space-y-3">
              <h3 className="font-bold">دربارهٔ من</h3>
              <p className="text-sm text-muted-foreground">{u.bio || 'بدون بیوگرافی'}</p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">جایگاه</p>
                  <p className="font-bold">{u.role}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">وضعیت حساب</p>
                  <p className="font-bold">{u.accountStatus}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">تأیید</p>
                  <p className="font-bold">{u.approvalStatus}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">نمایش کتابخانه</p>
                  <p className="font-bold">{u.libraryVisibility}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {tab === 'activity' && (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              فعالیت‌های اخیر اینجا نمایش داده می‌شود.
            </CardContent>
          </Card>
        )}

        {/* Settings link */}
        <Link href="/dashboard/settings">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="flex items-center gap-3 p-4">
              <Settings className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">تنظیمات</span>
              <ChevronLeft className="h-4 w-4 text-muted-foreground mr-auto" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Edit dialog */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-background p-5 shadow-xl space-y-3 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold">ویرایش پروفایل</h2>
            <div className="space-y-2">
              <label className="text-sm font-medium">نام نمایشی</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام نمایشی" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">نام کاربری</label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" dir="ltr" className="text-left" />
              {username && !isValidUsername(username) && (
                <p className="text-xs text-red-500">نام کاربری نامعتبر است (۳ تا ۳۲ حرف انگلیسی، عدد یا _)</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">بیوگرافی</label>
              <textarea
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={500}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">آدرس بنر (URL)</label>
              <Input value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} placeholder="https://..." dir="ltr" className="text-left" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">آدرس آواتار (URL)</label>
              <Input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." dir="ltr" className="text-left" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">نمایش کتابخانه</label>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                <option value="public">عمومی</option>
                <option value="followers">فقط دنبال‌کنندگان</option>
                <option value="private">خصوصی</option>
              </select>
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setEditing(false)}>انصراف</Button>
              <Button onClick={saveProfile} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ذخیره'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}