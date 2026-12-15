'use client'

import { useParams, useSearchParams } from 'next/navigation'
import { useReauthRequest } from '@/app/reauth-provider'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import {
  ChevronLeft, Loader2, Send, Users, MessageSquare, Layers, Trophy,
  Settings, Trash2, Plus, Upload, ShieldCheck, MapPin,
} from 'lucide-react'

interface Member { userId: string; username: string; displayName: string | null; avatarUrl: string | null; status: string; requestedAt: string }
interface Post { id: string; body: string; createdAt: string; user: { id: string; username: string; displayName: string | null; avatarUrl: string | null } }
interface UnitTab { id: string; title: string; body: string }
interface Unit { id: string; title: string; kind: string; about: string; members: string[]; tabs: UnitTab[] }
interface Challenge { id: string; title: string; description: string; target: number; points: number }
interface ClubDetail {
  id: string; name: string; about: string | null; city: string | null; logoUrl: string | null
  managerId: string | null; managerName: string | null; myStatus: string | null; canManage: boolean; isManager: boolean
  memberCount: number; postCount: number; members: Member[]; posts: Post[]; units: Unit[]; challenges: Challenge[]
}

const kindLabel: Record<string, string> = { trainees: 'متربیان', unit: 'واحد', workgroup: 'کارگروه' }
const statusLabel: Record<string, string> = { pending: 'در انتظار تأیید', approved: 'عضو', rejected: 'رد شده' }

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

type Tab = 'posts' | 'members' | 'units' | 'challenges' | 'manage'

export default function ClubDetailPage() {
  const privilegedRequest = useReauthRequest()
  const params = useParams<{ id: string }>()
  const id = params.id

  const [club, setClub] = useState<ClubDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState('')
  const [selectedTab, setTab] = useState<Tab>()
  const search = useSearchParams()
  const requested = search.get('tab')
  const initialTab = requested === 'members' || requested === 'units' || requested === 'challenges' || requested === 'manage' ? requested : 'posts'
  const visibleTab = selectedTab ?? initialTab
  const tab = visibleTab === 'manage' && !club?.canManage ? 'posts' : visibleTab
  const [busy, setBusy] = useState(false)

  const [newPost, setNewPost] = useState('')

  const [editName, setEditName] = useState('')
  const [editAbout, setEditAbout] = useState('')
  const [editCity, setEditCity] = useState('')
  const logoInput = useRef<HTMLInputElement>(null)

  const [unitTitle, setUnitTitle] = useState('')
  const [unitKind, setUnitKind] = useState('unit')
  const [unitAbout, setUnitAbout] = useState('')
  const [unitMembers, setUnitMembers] = useState('')
  const [unitTabs, setUnitTabs] = useState<{ title: string; body: string }[]>([])

  const [chTitle, setChTitle] = useState('')
  const [chDescription, setChDescription] = useState('')
  const [readingDays, setReadingDays] = useState(false)
  const [chTarget, setChTarget] = useState('')
  const [chPoints, setChPoints] = useState('')

  const load = useCallback((signal?: AbortSignal) => fetch(`/api/clubs/${id}`, { signal }).then(async (res) => {
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'خطا در دریافت باشگاه')
    if (signal?.aborted) return
    setClub(data.club)
    setEditName(data.club.name ?? '')
    setEditAbout(data.club.about ?? '')
    setEditCity(data.club.city ?? '')
    setError(null)
  }).catch((error) => {
    if (!signal?.aborted) setError(error instanceof Error ? error.message : 'خطا')
  }).finally(() => {
    if (!signal?.aborted) setLoading(false)
  }), [id])

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [id, load])

  const focusPending = search.has('focus')
  useEffect(() => {
    if (club && tab === 'members' && focusPending) {
      document.getElementById('pending-members')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [club, tab, focusPending])

  const flash = (message: string) => { setSuccess(message); window.setTimeout(() => setSuccess(''), 3000) }

  const join = async (leave: boolean) => {
    setBusy(true)
    try {
      const res = await fetch(`/api/clubs/${id}/join`, { method: leave ? 'DELETE' : 'POST' })
      if (!res.ok) throw new Error('خطا در عضویت')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const addPost = async () => {
    if (!newPost.trim()) return
    setBusy(true)
    try {
      const res = await privilegedRequest(`/api/clubs/${id}/posts`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: newPost.trim() }),
      })
      if (!res.ok) throw new Error('خطا در ارسال پست')
      setNewPost('')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const saveInfo = async () => {
    setBusy(true)
    try {
      const res = await privilegedRequest(`/api/clubs/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, about: editAbout, city: editCity }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'ذخیره انجام نشد')
      await load(); flash('اطلاعات باشگاه ذخیره شد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const uploadLogo = async (file: File) => {
    setBusy(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('خواندن فایل انجام نشد'))
        reader.readAsDataURL(file)
      })
      const res = await privilegedRequest(`/api/clubs/${id}/logo`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'آپلود انجام نشد')
      await load(); flash('لوگوی باشگاه به‌روزرسانی شد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const addUnit = async () => {
    if (unitTitle.trim().length < 2) return setError('عنوان واحد را کامل کنید.')
    setBusy(true)
    try {
      const res = await privilegedRequest(`/api/clubs/${id}/units`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: unitTitle, kind: unitKind, about: unitAbout,
          members: unitMembers.split(',').map((m) => m.trim()).filter(Boolean),
          tabs: unitTabs.filter((t) => t.title.trim()),
        }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'ساخت واحد انجام نشد')
      setUnitTitle(''); setUnitKind('unit'); setUnitAbout(''); setUnitMembers(''); setUnitTabs([])
      await load(); flash('واحد جدید ساخته شد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const removeUnit = async (unitId: string) => {
    if (!window.confirm('این واحد حذف شود؟')) return
    setBusy(true)
    try {
      await privilegedRequest(`/api/clubs/${id}/units/${unitId}`, { method: 'DELETE' })
      await load()
    } finally { setBusy(false) }
  }

  const addChallenge = async () => {
    if (chTitle.trim().length < 2) return setError('عنوان چالش را کامل کنید.')
    setBusy(true)
    try {
      const res = await privilegedRequest(`/api/clubs/${id}/challenges`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: chTitle, readingDays, description: chDescription, target: Number(chTarget || 0), points: Number(chPoints || 0) }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'ساخت چالش انجام نشد')
      setChTitle(''); setChDescription(''); setChTarget(''); setChPoints(''); setReadingDays(false)
      await load(); flash('چالش جدید ساخته شد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const removeChallenge = async (challengeId: string) => {
    if (!window.confirm('این چالش حذف شود؟')) return
    setBusy(true)
    try {
      await privilegedRequest(`/api/clubs/${id}/challenges/${challengeId}`, { method: 'DELETE' })
      await load()
    } finally { setBusy(false) }
  }

  const setMemberStatus = async (userId: string, status: string) => {
    setBusy(true)
    try {
      const res = await privilegedRequest(`/api/clubs/${id}/members/${userId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('به‌روزرسانی عضو انجام نشد')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  const makeManager = async (userId: string) => {
    if (!window.confirm('مدیریت باشگاه به این عضو واگذار شود؟')) return
    setBusy(true)
    try {
      const res = await privilegedRequest(`/api/clubs/${id}/members/${userId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ manager: true }),
      })
      if (!res.ok) throw new Error('واگذاری مدیریت انجام نشد')
      await load(); flash('مدیر باشگاه تغییر کرد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا') } finally { setBusy(false) }
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  )

  if (error && !club) return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <Card><CardContent className="p-6 text-center">
        <p className="mb-2 text-sm text-red-500">{error || 'باشگاه یافت نشد'}</p>
        <Link href="/dashboard/roshdaneh/clubs"><Button size="sm">بازگشت</Button></Link>
      </CardContent></Card>
    </div>
  )

  if (!club) return null

  const joined = club.myStatus === 'approved'
  const tabs: { key: Tab; label: string; Icon: typeof Users; show: boolean }[] = [
    { key: 'posts', label: 'پست‌ها', Icon: MessageSquare, show: true },
    { key: 'members', label: 'اعضا', Icon: Users, show: true },
    { key: 'units', label: 'واحدها', Icon: Layers, show: true },
    { key: 'challenges', label: 'چالش‌ها', Icon: Trophy, show: true },
    { key: 'manage', label: 'مدیریت', Icon: Settings, show: club.canManage },
  ]
  const pendingMembers = club.members.filter((m) => m.status === 'pending')
  const approvedMembers = club.members.filter((m) => m.status === 'approved')

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/clubs" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">{club.name}</h1>
      </div>

      {error && <Card><CardContent className="p-3 text-sm text-red-500">{error}</CardContent></Card>}
      {success && <Card><CardContent className="p-3 text-sm text-emerald-600">{success}</CardContent></Card>}

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-start gap-4">
            {club.logoUrl ? (
              <img src={club.logoUrl} alt={club.name} className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-black text-white">{club.name.charAt(0)}</div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-black">{club.name}</h2>
              {club.about && <p className="mt-1 text-sm leading-6 text-muted-foreground">{club.about}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {club.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{club.city}</span>}
                <span className="flex items-center gap-1"><Users className="h-3 w-3" />{club.memberCount} عضو</span>
                <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" />{club.postCount} پست</span>
                {club.managerName && <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3" />مدیر: {club.managerName}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {club.myStatus === 'approved' && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-bold text-emerald-600">عضو باشگاه</span>}
            {club.myStatus === 'pending' && <span className="rounded-full bg-amber-500/10 px-2 py-1 text-xs font-bold text-amber-600">در انتظار تأیید</span>}
            {!club.myStatus && <Button size="sm" variant="primary" onClick={() => join(false)} disabled={busy}>درخواست عضویت</Button>}
            {club.myStatus === 'pending' && <Button size="sm" variant="outline" onClick={() => join(true)} disabled={busy}>لغو درخواست</Button>}
            {joined && <Button size="sm" variant="outline" onClick={() => join(true)} disabled={busy}>ترک باشگاه</Button>}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-1 overflow-x-auto pb-1">
        {tabs.filter((t) => t.show).map(({ key, label, Icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium ${tab === key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </div>

      {tab === 'posts' && (
        <Card><CardContent className="space-y-3 p-4">
          {joined && (
            <div className="flex gap-2">
              <input className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="پست جدید..." value={newPost}
                onChange={(e) => setNewPost(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addPost()} />
              <Button size="sm" onClick={addPost} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button>
            </div>
          )}
          {club.posts.map((p) => (
            <div key={p.id} className="space-y-1 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold">{p.user.displayName || p.user.username}</span>
                <span className="text-muted-foreground">{timeAgo(p.createdAt)}</span>
              </div>
              <p className="text-sm leading-7">{p.body}</p>
            </div>
          ))}
          {club.posts.length === 0 && <p className="text-sm text-muted-foreground">پستی ثبت نشده است.</p>}
        </CardContent></Card>
      )}

      {tab === 'members' && (
        <div className="space-y-3">
          {club.isManager && pendingMembers.length > 0 && (
            <Card id="pending-members"><CardContent className="space-y-2 p-4">
              <h3 className="text-sm font-bold">درخواست‌های عضویت ({pendingMembers.length})</h3>
              {pendingMembers.map((m) => (
                <div key={m.userId} className="flex items-center gap-3 rounded-lg border p-2 text-sm">
                  <span className="flex-1 font-medium">{m.displayName || m.username}</span>
                  <Button size="sm" onClick={() => setMemberStatus(m.userId, 'approved')} disabled={busy}>پذیرش</Button>
                  <Button size="sm" variant="outline" onClick={() => setMemberStatus(m.userId, 'rejected')} disabled={busy}>رد</Button>
                </div>
              ))}
            </CardContent></Card>
          )}
          <Card><CardContent className="space-y-2 p-4">
            <h3 className="text-sm font-bold">اعضای باشگاه ({approvedMembers.length})</h3>
            {approvedMembers.map((m) => (
              <div key={m.userId} className="flex items-center gap-3 border-b border-border/50 py-2 text-sm last:border-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-sm font-bold text-emerald-500">{(m.displayName || m.username).charAt(0)}</span>
                <span className="flex-1 font-medium">{m.displayName || m.username}</span>
                {club.managerId === m.userId && <span className="text-xs text-primary">مدیر</span>}
                {club.canManage && club.managerId !== m.userId && (
                  <Button size="sm" variant="ghost" onClick={() => makeManager(m.userId)} disabled={busy}>تعیین مدیر</Button>
                )}
              </div>
            ))}
            {approvedMembers.length === 0 && <p className="text-sm text-muted-foreground">هنوز عضوی تأیید نشده است.</p>}
          </CardContent></Card>
        </div>
      )}

      {tab === 'units' && (
        <div className="space-y-3">
          {club.units.map((u) => (
            <Card key={u.id}><CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{u.title} <span className="text-xs font-normal text-muted-foreground">({kindLabel[u.kind] || u.kind})</span></h3>
                {club.canManage && <button className="text-muted-foreground hover:text-red-500" onClick={() => removeUnit(u.id)}><Trash2 className="h-4 w-4" /></button>}
              </div>
              {u.about && <p className="text-sm leading-7 text-muted-foreground">{u.about}</p>}
              {u.members.length > 0 && <p className="text-xs text-muted-foreground">اعضا: {u.members.join('، ')}</p>}
              {u.tabs.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {u.tabs.map((t) => <span key={t.id} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{t.title}</span>)}
                </div>
              )}
            </CardContent></Card>
          ))}
          {club.units.length === 0 && <p className="text-sm text-muted-foreground">واحدی ثبت نشده است.</p>}
          {club.canManage && (
            <Card><CardContent className="space-y-2 p-4">
              <h3 className="text-sm font-bold">افزودن واحد</h3>
              <input className="h-10 w-full rounded-md border bg-background px-3 text-sm" placeholder="عنوان واحد" value={unitTitle} onChange={(e) => setUnitTitle(e.target.value)} />
              <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={unitKind} onChange={(e) => setUnitKind(e.target.value)}>
                <option value="trainees">متربیان</option><option value="unit">واحد</option><option value="workgroup">کارگروه</option>
              </select>
              <textarea className="w-full rounded-md border bg-background p-2 text-sm" rows={2} placeholder="توضیحات" value={unitAbout} onChange={(e) => setUnitAbout(e.target.value)} />
              <input className="h-10 w-full rounded-md border bg-background px-3 text-sm" placeholder="اعضا (با ویرگول جدا کنید)" value={unitMembers} onChange={(e) => setUnitMembers(e.target.value)} />
              {unitTabs.map((t, i) => (
                <div key={i} className="grid gap-1 rounded-md border p-2">
                  <div className="flex gap-1">
                    <input className="h-9 flex-1 rounded-md border bg-background px-2 text-sm" placeholder="عنوان تب" value={t.title}
                      onChange={(e) => setUnitTabs((list) => list.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                    <button className="text-muted-foreground hover:text-red-500" onClick={() => setUnitTabs((list) => list.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <textarea className="w-full rounded-md border bg-background p-2 text-sm" rows={2} placeholder="متن تب" value={t.body}
                    onChange={(e) => setUnitTabs((list) => list.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} />
                </div>
              ))}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setUnitTabs((list) => [...list, { title: '', body: '' }])}><Plus className="ml-1 h-4 w-4" />تب</Button>
                <Button size="sm" onClick={addUnit} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'افزودن واحد'}</Button>
              </div>
            </CardContent></Card>
          )}
        </div>
      )}

      {tab === 'challenges' && (
        <div className="space-y-3">
          {club.challenges.map((c) => (
            <Card key={c.id}><CardContent className="space-y-1 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{c.title}</h3>
                {club.canManage && <button className="text-muted-foreground hover:text-red-500" onClick={() => removeChallenge(c.id)}><Trash2 className="h-4 w-4" /></button>}
              </div>
              {c.description && <p className="text-sm leading-7 text-muted-foreground">{c.description}</p>}
              <p className="text-xs text-muted-foreground">هدف: {c.target} · امتیاز: {c.points}</p>
            </CardContent></Card>
          ))}
          {club.challenges.length === 0 && <p className="text-sm text-muted-foreground">چالشی ثبت نشده است.</p>}
          {club.canManage && (
            <Card><CardContent className="space-y-2 p-4">
              <h3 className="text-sm font-bold">افزودن چالش</h3>
              <input className="h-10 w-full rounded-md border bg-background px-3 text-sm" placeholder="عنوان چالش" value={chTitle} onChange={(e) => setChTitle(e.target.value)} />
              <textarea className="w-full rounded-md border bg-background p-2 text-sm" rows={2} placeholder="توضیحات" value={chDescription} onChange={(e) => setChDescription(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <input className="h-10 w-full rounded-md border bg-background px-3 text-sm" type="number" min="0" placeholder="هدف" value={chTarget} onChange={(e) => setChTarget(e.target.value)} />
                <input className="h-10 w-full rounded-md border bg-background px-3 text-sm" type="number" min="0" placeholder="امتیاز" value={chPoints} onChange={(e) => setChPoints(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={readingDays} onChange={(event) => setReadingDays(event.target.checked)} />هدف بر حسب روزهای مطالعه، با اهدای جام پس از تأیید مدیر</label>
              <Button size="sm" onClick={addChallenge} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'افزودن چالش'}</Button>
            </CardContent></Card>
          )}
        </div>
      )}

      {tab === 'manage' && club.canManage && (
        <Card><CardContent className="space-y-3 p-4">
          <h3 className="text-sm font-bold">اطلاعات باشگاه</h3>
          <label className="block space-y-1 text-sm">نام<input className="h-10 w-full rounded-md border bg-background px-3" value={editName} onChange={(e) => setEditName(e.target.value)} /></label>
          <label className="block space-y-1 text-sm">شهر<input className="h-10 w-full rounded-md border bg-background px-3" value={editCity} onChange={(e) => setEditCity(e.target.value)} /></label>
          <label className="block space-y-1 text-sm">درباره<textarea className="w-full rounded-md border bg-background p-2" rows={3} value={editAbout} onChange={(e) => setEditAbout(e.target.value)} /></label>
          <Button size="sm" onClick={saveInfo} disabled={busy}>ذخیرهٔ اطلاعات</Button>
          <div className="border-t pt-3">
            <h3 className="mb-2 text-sm font-bold">لوگوی باشگاه</h3>
            <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f) }} />
            <Button size="sm" variant="outline" onClick={() => logoInput.current?.click()} disabled={busy}><Upload className="ml-1 h-4 w-4" />انتخاب تصویر</Button>
            <p className="mt-1 text-xs text-muted-foreground">تصویر کوچک (کمتر از ۶۰۰ کیلوبایت) انتخاب کنید.</p>
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
