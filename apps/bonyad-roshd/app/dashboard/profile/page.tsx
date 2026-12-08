'use client'

import Link from 'next/link'
import { ChangeEvent, FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { UserAvatar } from '@/components/ui/user-avatar'

type Profile = { id: string; name: string; phone: string | null; bio: string | null; location: string | null; website: string | null; hasAvatar: boolean; organization: { id: string; name: string } | null; stats: { posts: number; clubs: number; likesReceived: number; assessmentsReviewed: number } }

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [avatarVersion, setAvatarVersion] = useState(0)

  async function refresh() {
    const response = await fetch('/api/profile')
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری پروفایل انجام نشد.')
    setProfile(body.profile)
  }
  useEffect(() => {
    let active = true
    fetch('/api/profile').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری پروفایل انجام نشد.')
      if (active) setProfile(body.profile)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت پروفایل') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('')
    const data = Object.fromEntries(new FormData(event.currentTarget).entries())
    const response = await fetch('/api/profile', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    const body = await response.json().catch(() => ({})); setSaving(false)
    if (!response.ok) return setError(body.error || 'ذخیرهٔ پروفایل انجام نشد.')
    setSuccess('تغییرات پروفایل ذخیره شد.'); await refresh()
  }

  async function updateAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(''); setSuccess('')
    const form = new FormData(); form.set('avatar', file)
    const response = await fetch('/api/profile/avatar', { method: 'PUT', body: form })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'به‌روزرسانی تصویر انجام نشد.')
    setAvatarVersion((value) => value + 1); setSuccess('تصویر پروفایل به‌روزرسانی شد.'); await refresh()
  }

  async function removeAvatar() {
    const response = await fetch('/api/profile/avatar', { method: 'DELETE' })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'حذف تصویر انجام نشد.')
    setAvatarVersion((value) => value + 1); setSuccess('تصویر پروفایل حذف شد.'); await refresh()
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال دریافت پروفایل…</p>
  if (!profile) return <p className="p-6 text-sm text-destructive">{error || 'پروفایل در دسترس نیست.'}</p>
  return <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">پروفایل من</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">پروفایل شما در محدودهٔ مجموعهٔ فعال نمایش داده می‌شود. شمارهٔ تلفن فقط برای خودتان قابل مشاهده است.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    <Card><CardContent className="flex flex-wrap items-center gap-4 p-5"><UserAvatar name={profile.name} image={profile.hasAvatar ? `/api/profile/avatar?v=${avatarVersion}` : null} size="xl" /><div className="space-y-2"><p className="font-medium">{profile.name}</p><p className="text-sm text-muted-foreground">{profile.phone || 'شمارهٔ همراه ثبت نشده'}</p><div className="flex flex-wrap gap-2"><label className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3 text-sm text-primary-foreground">تغییر تصویر<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={updateAvatar} /></label>{profile.hasAvatar && <Button variant="outline" size="sm" onClick={removeAvatar}>حذف تصویر</Button>}</div></div></CardContent></Card>
    <Card><CardHeader><CardTitle className="text-base">ویرایش اطلاعات</CardTitle></CardHeader><CardContent><form onSubmit={save} className="space-y-4">
      <label className="block space-y-1 text-sm">نام نمایشی<input name="name" minLength={2} maxLength={100} required defaultValue={profile.name} className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="block space-y-1 text-sm">دربارهٔ من<textarea name="bio" maxLength={500} rows={4} defaultValue={profile.bio || ''} className="w-full rounded-md border bg-background p-3 leading-6" placeholder="به چه موضوع‌هایی علاقه دارید و چه تجربه‌هایی را دنبال می‌کنید؟" /></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">شهر یا منطقه<input name="location" maxLength={100} defaultValue={profile.location || ''} className="h-10 w-full rounded-md border bg-background px-3" /></label><label className="space-y-1 text-sm">پیوند شخصی<input name="website" type="url" maxLength={200} defaultValue={profile.website || ''} className="h-10 w-full rounded-md border bg-background px-3" placeholder="https://example.com" /></label></div>
      <Button variant="primary" disabled={saving}>{saving ? 'در حال ذخیره…' : 'ذخیرهٔ پروفایل'}</Button>
    </form></CardContent></Card>
    <Card><CardHeader><CardTitle className="text-base">فعالیت در رشدانه</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4"><div className="rounded-lg bg-muted/40 p-3"><p className="text-xl font-semibold">{profile.stats.posts}</p><p className="text-xs text-muted-foreground">نوشته</p></div><div className="rounded-lg bg-muted/40 p-3"><p className="text-xl font-semibold">{profile.stats.clubs}</p><p className="text-xs text-muted-foreground">باشگاه</p></div><div className="rounded-lg bg-muted/40 p-3"><p className="text-xl font-semibold">{profile.stats.likesReceived}</p><p className="text-xs text-muted-foreground">پسند دریافتی</p></div><div className="rounded-lg bg-muted/40 p-3"><p className="text-xl font-semibold">{profile.stats.assessmentsReviewed}</p><p className="text-xs text-muted-foreground">ارزیابی بازبینی‌شده</p></div></CardContent></Card>
    <div><Link className="text-sm text-primary underline" href={`/dashboard/profile/${profile.id}`}>نمایش پروفایل در جمع</Link></div>
  </div>
}
