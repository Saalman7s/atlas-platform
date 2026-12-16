'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { GrowthSummary, type GrowthSummaryData } from '@/components/activities/growth-summary'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { Settings, ChevronLeft, Edit3, Users, Loader2, Calendar, BadgeCheck, Eye } from 'lucide-react'

const tabs = { posts: 'پست‌ها', replies: 'پاسخ‌ها', likes: 'پسندها' } as const
const emptyText = { posts: 'هنوز پستی ثبت نکرده‌اید.', replies: 'هنوز پاسخی ننوشته‌اید.', likes: 'هنوز پستی را نپسندیده‌اید.' }
type Activity = { id: string; createdAt: string; title: string; body: string }
const isValidUsername = (name: string) => /^[A-Za-z0-9_.]{3,32}$/.test(name)

interface UserProfile {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  avatarKey: string | null
  avatarMimeType: string | null
  bannerMimeType: string | null
  bannerUrl: string | null
  role: string
  membershipKind?: string | null
  organizationName?: string | null
  organizationRole?: string | null
  registrationStatus?: string | null
  reviewNote?: string | null
  isSuperuser: boolean
  approvalStatus: string
  accountStatus: string
  libraryVisibility: string
  createdAt: string
  summary: GrowthSummaryData
  activity: Record<keyof typeof tabs, Activity[]>
  _count: { posts: number; followers: number; following: number; comments?: number }
}

interface ClubMembership {
  id: string
  name: string
  memberCount: number
  membershipStatus: string | null
}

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
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [bannerUploading, setBannerUploading] = useState(false)
  const [visibility, setVisibility] = useState('public')
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<keyof typeof tabs>('posts')
  const [clubs, setClubs] = useState<ClubMembership[]>([])
  const [clubsError, setClubsError] = useState(false)
  const [loadingClubs, setLoadingClubs] = useState(true)

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => { if (!r.ok) throw new Error('خطا'); return r.json() })
      .then((data) => {
        setUser(data.user)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))

    fetch('/api/clubs')
      .then((r) => {
        if (!r.ok) throw new Error()
        return r.json()
      })
      .then((d) => setClubs((d.clubs || []).filter((c: ClubMembership) => c.membershipStatus === 'approved')))
      .catch(() => setClubsError(true))
      .finally(() => setLoadingClubs(false))
  }, [])

  const saveProfile = async () => {
    if (username !== user?.username && !isValidUsername(username)) {
      setError('نام کاربری نامعتبر است (۳ تا ۳۲ حرف انگلیسی، عدد، نقطه یا _)'); return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: name, bio, username: username === user?.username ? undefined : username, bannerUrl: bannerUrl || null,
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ذخیره انجام نشد.')
    } finally {
      setSaving(false)
    }
  }

  const uploadBanner = async (file: File) => {
    setBannerUploading(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('banner', file)
      const res = await fetch('/api/profile/banner', { method: 'PUT', body: form })
      if (!res.ok) throw new Error('آپلود تصویر بنر ناموفق بود.')
      const profileRes = await fetch('/api/profile')
      if (profileRes.ok) {
        const data = await profileRes.json()
        setUser(data.user)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
    } finally {
      setBannerUploading(false)
    }
  }

  const uploadAvatar = async (file: File) => {
    setAvatarUploading(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('avatar', file)
      const res = await fetch('/api/profile/avatar', { method: 'PUT', body: form })
      if (!res.ok) throw new Error('آپلود تصویر ناموفق بود.')
      const profileRes = await fetch('/api/profile')
      if (profileRes.ok) {
        const data = await profileRes.json()
        setUser(data.user)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
    } finally {
      setAvatarUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <PageHeader title="پروفایل" />
        <LoadingState lines={6} />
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
      <div className="px-4 py-3 md:px-6">
        <PageHeader title="پروفایل" description="مدیریت حساب، بیوگرافی و باشگاه‌های شما" actions={<Button size="sm" variant="outline" asChild><Link href="/dashboard/profile/growth">باشگاه‌های مجموعه و مسیر رشد من</Link></Button>} />
      </div>
      {/* Banner (Twitter/GitHub/LinkedIn style) */}
      <div className="relative h-40 md:h-52 w-full overflow-hidden bg-gradient-to-br from-emerald-600 via-cyan-600 to-blue-700">
        {u.bannerMimeType || u.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={u.bannerMimeType ? '/api/profile/banner' : (u.bannerUrl ?? '')} alt="banner" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full opacity-60" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,.25), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,.15), transparent 40%)' }} />
        )}
        <div className="absolute top-3 left-3 flex gap-2">
          <Link href="/dashboard" className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60">
            <ChevronLeft className="h-5 w-5" />
          </Link>

        </div>
      </div>

      {/* Avatar + actions */}
      <div className="px-4 md:px-6 -mt-12 relative z-10">
        <div className="flex items-end justify-between gap-3">
          <div className="relative">
            <div className="flex h-24 w-24 md:h-28 md:w-28 items-center justify-center rounded-full border-4 border-background bg-gradient-to-br from-emerald-500 to-cyan-500 text-3xl font-bold text-white shadow-lg overflow-hidden">
              {u.avatarMimeType || u.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.avatarMimeType ? '/api/profile/avatar' : (u.avatarUrl ?? '')} alt={displayName} className="h-full w-full object-cover" />
              ) : initial}
            </div>


          </div>
          <div className="flex gap-2 pb-2">
            <Button size="sm" variant="outline" onClick={() => {
              setError(null)
              setName(u.displayName ?? '')
              setUsername(u.username)
              setBio(u.bio ?? '')
              setBannerUrl(u.bannerUrl ?? '')
              setAvatarUrl(u.avatarUrl ?? '')
              setVisibility(u.libraryVisibility)
              setEditing(true)
            }}>
              <Edit3 className="h-4 w-4 ml-1" /> ویرایش
            </Button>

          </div>
        </div>

        {/* Name & handle */}
        <div className="mt-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-black break-all">{displayName}</h1>
            {isVerified(u) && <BadgeCheck className="h-5 w-5 text-sky-500" />}
            {u.approvalStatus === 'pending' && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-600">در انتظار تأیید</span>
            )}
            {u.accountStatus !== 'active' && (
              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-bold text-red-600">{u.accountStatus}</span>
            )}
          </div>
          <p className="text-sm text-muted-foreground break-all">@{u.username}</p>
        </div>

        {(u.membershipKind || u.organizationRole || u.registrationStatus) && <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {u.membershipKind && <span className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary">{{ TRAINEE: 'متربی', PARENT: 'والدین', ARKAN: 'ارکان', BASIJ: 'بسیج', PRAYER: 'نمازگزار', PERSONAL: 'کاربر شخصی' }[u.membershipKind] || u.membershipKind}</span>}
          {u.organizationRole && <span className="rounded-full bg-muted px-3 py-1">{{ ADMIN: 'مدیر مجموعه', SUPER_ADMIN: 'مدیر کل', OPERATOR: 'عضو مجموعه' }[u.organizationRole] || u.organizationRole}</span>}
          {u.organizationName && <span className="rounded-full bg-muted px-3 py-1">{u.organizationName}</span>}
          {u.registrationStatus && <span className="rounded-full bg-muted px-3 py-1">وضعیت احراز سطح دو: {{ PENDING: 'در انتظار بررسی', APPROVED: 'تأییدشده', REJECTED: 'نیازمند اصلاح' }[u.registrationStatus] || u.registrationStatus}</span>}
        </div>}
        {u.reviewNote && <p className="mt-2 text-xs text-muted-foreground">یادداشت بررسی: {u.reviewNote}</p>}

        {/* Bio */}
        {u.bio && <p className="mt-3 text-sm leading-7 whitespace-pre-wrap break-words">{u.bio}</p>}

        {/* Meta (location, website, joined) - Twitter/GitHub style */}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <Link className="text-primary hover:underline" href={`/dashboard/user/${u.id}`}>مشاهدهٔ پروفایل عمومی</Link>
          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> عضویت از {joined}</span>
          <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> کتابخانهٔ {{ public: 'عمومی', private: 'خصوصی', followers: 'ویژهٔ دنبال‌کنندگان' }[u.libraryVisibility]}</span>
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

      <div className="p-4 md:p-6 space-y-4">
        <SectionCard title="باشگاه‌های اجتماعی من" description="باشگاه‌هایی که در آن‌ها عضو تأییدشده هستید.">
          <div className="flex items-center gap-2 mb-3"><Users className="h-4 w-4 text-primary" /></div>
            {loadingClubs ? (
              <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
            ) : clubsError ? (
              <p role="alert">دریافت باشگاه‌ها انجام نشد.</p>
            ) : clubs.length === 0 ? (
              <EmptyState title="هنوز عضو باشگاه اجتماعی نیستید" description="با پیوستن به باشگاه‌ها، مسیر رشد شما شخصی‌سازی می‌شود." />
            ) : (
              clubs.map((c) => (
                <Link key={c.id} href={`/dashboard/roshdaneh/clubs/${c.id}`} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0 hover:bg-muted/30 rounded">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    <p className="font-bold text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">عضو • {c.memberCount} عضو</p>
                  </div>
                </Link>
              ))
            )}
        </SectionCard>

        <GrowthSummary data={u.summary} />
        <SectionCard title="آخرین فعالیت‌ها" description="پست‌ها، پاسخ‌ها و پسندهای شما.">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((key) => (
              <Button key={key} size="sm" variant={tab === key ? 'primary' : 'outline'}
                aria-pressed={tab === key} onClick={() => setTab(key)}>{tabs[key]}</Button>
            ))}
          </div>
          {u.activity[tab].length === 0 && <p className="text-sm text-muted-foreground">{emptyText[tab]}</p>}
          {u.activity[tab].map((item) => (
            <article key={item.id} className="space-y-1 border-t py-3 text-sm">
              <h3 className="font-medium">{item.title}</h3>
              <p className="whitespace-pre-wrap break-words">{item.body}</p>
              <time className="text-xs text-muted-foreground" dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleDateString('fa-IR')}
              </time>
            </article>
          ))}
        </SectionCard>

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
                <p className="text-xs text-red-500">نام کاربری نامعتبر است (۳ تا ۳۲ حرف انگلیسی، عدد، نقطه یا _)</p>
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
              <label className="text-sm font-medium">آپلود تصویر پروفایل</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void uploadAvatar(file)
              }} disabled={avatarUploading} />
              {avatarUploading && <p className="text-xs text-muted-foreground">در حال آپلود...</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">آپلود تصویر بنر</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void uploadBanner(file)
              }} disabled={bannerUploading} />
              {bannerUploading && <p className="text-xs text-muted-foreground">در حال آپلود...</p>}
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
