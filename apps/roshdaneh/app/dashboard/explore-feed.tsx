'use client'

import { useLive } from '@/lib/messaging/client'
import Link from 'next/link'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent } from '@atlas/ui'

type Comment = { id: string; content: string; createdAt: string; author: { id: string; name: string } }
type Post = { id: string; content: string; createdAt: string; authorId: string; author: { id: string; name: string }; club: { id: string; name: string } | null; comments: Comment[]; _count: { comments: number; reactions: number }; viewerLiked: boolean }
type ClubOption = { id: string; name: string }
const reportReasons = [
  ['SPAM', 'هرزنامه یا تبلیغ نامرتبط'],
  ['HARASSMENT', 'آزار یا توهین'],
  ['INAPPROPRIATE', 'محتوای نامناسب'],
  ['MISINFORMATION', 'اطلاعات گمراه‌کننده'],
  ['OTHER', 'سایر موارد'],
]
const dateLabel = (value: string) => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export default function ExploreFeed({ viewerId, organizationName, isAdmin }: { viewerId: string; organizationName: string; isAdmin: boolean }) {
  const [posts, setPosts] = useState<Post[]>([])
  const [clubs, setClubs] = useState<ClubOption[]>([])
  const [clubId, setClubId] = useState('')
  const [filterClub, setFilterClub] = useState('')
  const [cursor, setCursor] = useState<string | null>(null)
  const [content, setContent] = useState('')
  const [comments, setComments] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const feedRequestId = useRef(0)
  const [reportingPostId, setReportingPostId] = useState('')
  const [reportReason, setReportReason] = useState('SPAM')
  const [reportDetails, setReportDetails] = useState('')
  const [reportBusy, setReportBusy] = useState(false)
  const [reportedPostIds, setReportedPostIds] = useState<string[]>([])

  async function loadFeed(clubFilter = '', nextCursor?: string, append = false) {
    const requestId = ++feedRequestId.current
    const params = new URLSearchParams()
    if (clubFilter) params.set('club', clubFilter)
    if (nextCursor) params.set('cursor', nextCursor)
    const response = await fetch(`/api/explore?${params}`)
    if (requestId !== feedRequestId.current) return
    const body = await response.json()
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) { setPosts([]); setClubs([]); setCursor(null) }
      throw new Error(body.error || 'بارگذاری اکسپلور انجام نشد.')
    }
    setPosts((current) => append
      ? [...current, ...body.posts.filter((post: Post) => !current.some((item) => item.id === post.id))]
      : body.posts)
    setClubs(body.clubs)
    setCursor(body.nextCursor)
  }
  useEffect(() => {
    let active = true
    const requestId = ++feedRequestId.current
    fetch('/api/explore').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری اکسپلور انجام نشد.')
      if (active && requestId === feedRequestId.current) { setPosts(body.posts); setClubs(body.clubs); setCursor(body.nextCursor) }
    }).catch((cause) => { if (active && requestId === feedRequestId.current) setError(cause instanceof Error ? cause.message : 'خطا در دریافت اکسپلور') })
      .finally(() => { if (active && requestId === feedRequestId.current) setLoading(false) })
    return () => { active = false; feedRequestId.current += 1 }
  }, [])

  useLive(() => {
    if (!loading) void loadFeed(filterClub).catch(() => setError('تازه‌سازی نوشته‌ها انجام نشد.'))
  }, '/api/explore/realtime-token')

  async function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('')
    const response = await fetch('/api/explore', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content, clubId: clubId || null }) })
    const body = await response.json().catch(() => ({})); setSaving(false)
    if (!response.ok) return setError(body.error || 'انتشار نوشته انجام نشد.')
    setContent(''); setSuccess('نوشته منتشر شد.'); await loadFeed(filterClub)
  }

  async function toggleLike(post: Post) {
    const response = await fetch(`/api/explore/posts/${post.id}/reaction`, { method: 'POST' })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'ثبت پسند انجام نشد.')
    setPosts((items) => items.map((item) => item.id === post.id ? { ...item, viewerLiked: body.liked, _count: { ...item._count, reactions: body.count } } : item))
  }

  async function addComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault(); setError('')
    const response = await fetch(`/api/explore/posts/${postId}/comments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: comments[postId] || '' }) })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'ثبت دیدگاه انجام نشد.')
    setComments((values) => ({ ...values, [postId]: '' }))
    setPosts((items) => items.map((item) => item.id === postId ? { ...item, comments: [...item.comments, body.comment].slice(-3), _count: { ...item._count, comments: item._count.comments + 1 } } : item))
  }

  async function hidePost(postId: string) {
    if (!window.confirm('این نوشته از اکسپلور پنهان شود؟')) return
    const response = await fetch(`/api/explore/posts/${postId}`, { method: 'DELETE' })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'پنهان‌کردن نوشته انجام نشد.')
    setPosts((items) => items.filter((item) => item.id !== postId))
  }

  async function submitReport(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault(); setReportBusy(true); setError(''); setSuccess('')
    const response = await fetch(`/api/explore/posts/${postId}/report`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reason: reportReason, details: reportDetails }),
    })
    const body = await response.json().catch(() => ({})); setReportBusy(false)
    if (!response.ok) return setError(body.error || 'ثبت گزارش انجام نشد.')
    setReportedPostIds((items) => [...items, postId]); setReportingPostId(''); setReportDetails('')
    setSuccess('گزارش شما محرمانه برای مدیر سازمان ارسال شد.')
  }

  async function selectFilter(value: string) {
    setFilterClub(value); setLoading(true); setError('')
    try { await loadFeed(value) } catch (cause) { setError(cause instanceof Error ? cause.message : 'خطا در دریافت فید') } finally { setLoading(false) }
  }

  return <div className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
    <main className="min-w-0 space-y-4">
      <header className="space-y-1"><p className="text-sm text-primary">{organizationName}</p><h1 className="text-2xl font-semibold">اکسپلور رشدانه</h1><p className="text-sm text-muted-foreground">خبرها، تجربه‌ها و گفت‌وگوهای جمعی را دنبال کنید.</p></header>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
      <Card><CardContent className="space-y-3 p-4"><form onSubmit={createPost} className="space-y-3"><textarea value={content} onChange={(event) => setContent(event.target.value)} minLength={1} maxLength={2000} required rows={4} aria-label="متن نوشته" placeholder="چه تجربه یا ایده‌ای را با جمع به اشتراک می‌گذارید؟" className="w-full resize-y rounded-lg border bg-background p-3 text-sm leading-7" /><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm"><label htmlFor="post-club" className="text-muted-foreground">انتشار در</label><select id="post-club" value={clubId} onChange={(event) => setClubId(event.target.value)} className="h-9 max-w-56 rounded-md border bg-background px-2"><option value="">همهٔ مجموعه</option>{clubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></div><div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">{content.length}/۲۰۰۰</span><Button variant="primary" disabled={saving}>{saving ? 'در حال انتشار…' : 'انتشار'}</Button></div></div></form></CardContent></Card>
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-2"><Button size="sm" variant={filterClub ? 'outline' : 'primary'} onClick={() => selectFilter('')}>همه</Button>{clubs.map((club) => <Button key={club.id} size="sm" variant={filterClub === club.id ? 'primary' : 'outline'} onClick={() => selectFilter(club.id)}>{club.name}</Button>)}</div></div>
      {loading && !posts.length && <p className="py-8 text-center text-sm text-muted-foreground">در حال بارگذاری نوشته‌ها…</p>}
      {!loading && !posts.length && <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">هنوز نوشته‌ای منتشر نشده است. اولین تجربه را با جمع به اشتراک بگذارید.</CardContent></Card>}
      {posts.map((post) => <Card key={post.id}><CardContent className="space-y-4 p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><Link className="font-medium hover:text-primary" href={`/dashboard/user/${post.author.id}`}>{post.author.name}</Link><p className="mt-1 text-xs text-muted-foreground">{dateLabel(post.createdAt)}{post.club ? ` · ${post.club.name}` : ' · همهٔ مجموعه'}</p></div><div className="flex items-center gap-1">{post.authorId === viewerId || isAdmin ? <Button size="sm" variant="ghost" onClick={() => hidePost(post.id)}>پنهان‌کردن</Button> : null}{post.authorId !== viewerId && (reportedPostIds.includes(post.id) ? <span className="px-2 text-xs text-muted-foreground">گزارش شد</span> : <Button size="sm" variant="ghost" onClick={() => { setReportingPostId(reportingPostId === post.id ? '' : post.id); setReportDetails('') }}>گزارش</Button>)}</div></div><p className="whitespace-pre-wrap break-words text-sm leading-7">{post.content}</p>{reportingPostId === post.id && <form onSubmit={(event) => submitReport(event, post.id)} className="space-y-3 rounded-lg border border-destructive/30 bg-muted/30 p-3"><label className="block space-y-1 text-sm">دلیل گزارش<select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3">{reportReasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="block space-y-1 text-sm">توضیح (برای سایر الزامی است)<textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} maxLength={1000} rows={2} className="w-full rounded-md border bg-background p-3" /></label><div className="flex gap-2"><Button size="sm" variant="destructive" disabled={reportBusy || (reportReason === 'OTHER' && reportDetails.trim().length < 10)}>{reportBusy ? 'در حال ارسال…' : 'ارسال گزارش محرمانه'}</Button><Button size="sm" type="button" variant="outline" disabled={reportBusy} onClick={() => setReportingPostId('')}>انصراف</Button></div></form>}<div className="flex flex-wrap gap-2 border-y py-2"><Button size="sm" variant="ghost" aria-pressed={post.viewerLiked} onClick={() => toggleLike(post)}>{post.viewerLiked ? '♥ پسندیدید' : '♡ پسند'} · {post._count.reactions}</Button><span className="inline-flex items-center px-3 text-xs text-muted-foreground">{post._count.comments} دیدگاه</span></div>
        {post.comments.map((comment) => <div key={comment.id} className="rounded-lg bg-muted/40 px-3 py-2 text-sm"><Link className="font-medium hover:text-primary" href={`/dashboard/user/${comment.author.id}`}>{comment.author.name}</Link><p className="mt-1 whitespace-pre-wrap leading-6">{comment.content}</p></div>)}
        <form onSubmit={(event) => addComment(event, post.id)} className="flex gap-2"><input value={comments[post.id] || ''} onChange={(event) => setComments((values) => ({ ...values, [post.id]: event.target.value }))} maxLength={1000} required placeholder="دیدگاه بنویسید…" className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" /><Button size="sm" variant="outline">ارسال</Button></form>
      </CardContent></Card>)}
      {cursor && <Button variant="outline" className="w-full" disabled={loading} onClick={async () => { setLoading(true); try { await loadFeed(filterClub, cursor, true) } catch (cause) { setError(cause instanceof Error ? cause.message : 'بارگذاری بیشتر انجام نشد.') } finally { setLoading(false) } }}>نوشته‌های قدیمی‌تر</Button>}
    </main>
    <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start"><Card><CardContent className="space-y-3 p-4"><h2 className="font-semibold">فضاهای رشد</h2><p className="text-sm leading-6 text-muted-foreground">به باشگاه‌ها بپیوندید، در برنامه‌های اعتکاف ثبت‌نام کنید و مسیر رشدتان را پیگیری کنید.</p><div className="grid gap-2"><Link className="rounded-md border px-3 py-2 text-sm" href="/dashboard/clubs">باشگاه‌های رشدانه</Link><Link className="rounded-md border px-3 py-2 text-sm" href="/dashboard/itekaf">برنامه‌های اعتکاف</Link><Link className="rounded-md border px-3 py-2 text-sm" href="/dashboard/assessments">ارزیابی و بازخورد</Link><Link className="rounded-md border px-3 py-2 text-sm" href="/dashboard/registration">وضعیت عضویت</Link>{isAdmin && <Link className="rounded-md border px-3 py-2 text-sm" href="/dashboard/explore/reports">رسیدگی به گزارش‌های محتوا</Link>}</div></CardContent></Card></aside>
  </div>
}
