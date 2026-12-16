'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLive } from '@/lib/messaging/client'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Avatar, AvatarFallback, AvatarImage, Button, Input } from '@atlas/ui'
import { ArrowUpLeft, Bell, BookOpen, MessageCircle, Search, Sparkles, type LucideIcon } from 'lucide-react'
import { activityCatalogKey, readActivityJson } from '@/components/activities/client'
import { useDebounce } from '@/hooks/use-debounce'
import { activityGrowth } from '@/config/activity-growth'
import type { activityCatalog } from '@/lib/activities/service'
import type { exploreActivities } from '@/lib/activities/explore'
import { PageHeader } from '@/components/common/page-header'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'

type Catalog = Awaited<ReturnType<typeof activityCatalog>>
type Discovery = Awaited<ReturnType<typeof exploreActivities>>
const cardStyle = {
  foundation: 'from-slate-950 via-slate-800 to-slate-700',
  emerging: 'from-slate-950 via-teal-950 to-teal-800',
  balanced: 'from-slate-950 via-emerald-950 to-cyan-800',
}
const number = new Intl.NumberFormat('fa-IR')

function UnreadLink({ endpoint, href, label, Icon }: { endpoint: string; href: string; label: string; Icon: LucideIcon }) {
  const { data } = useQuery({ queryKey: ['explore-unread', endpoint], retry: false, gcTime: 0, refetchInterval: 60_000,
    queryFn: ({ signal }) => fetch(endpoint, { signal, cache: 'no-store' }).then(readActivityJson<{ unreadCount: number }>) })
  const unread = data?.unreadCount ?? 0
  return <Button className="relative" size="icon" variant="outline" aria-label={unread ? `${label}، ${number.format(unread)} خوانده‌نشده` : label} asChild>
    <Link href={href}>
      <Icon className="size-4" aria-hidden="true" />
      {unread > 0 && <span className="absolute -end-1 -top-1 min-w-5 rounded-full bg-primary px-1 text-[10px] text-primary-foreground" aria-hidden="true">
        {unread > 99 ? '+۹۹' : number.format(unread)}
      </span>}
    </Link>
  </Button>
}

export default function ExplorePage() {
  const client = useQueryClient()
  useLive(() => { void client.invalidateQueries({ queryKey: ['explore-unread'] }) })
  const [following, setFollowing] = useState(false)
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const term = useDebounce(search.trim(), 250)
  const catalog = useQuery({ queryKey: activityCatalogKey, queryFn: ({ signal }) =>
    fetch('/api/activities/catalog', { signal, cache: 'no-store' }).then(readActivityJson<Catalog>) })
  const discovery = useQuery({
    queryKey: ['activity-explore', following, category, term, offset], gcTime: 0,
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ following: String(following), offset: String(offset) })
      if (category) params.set('category', category)
      if (term) params.set('search', term)
      return fetch(`/api/activities/explore?${params}`, { signal, cache: 'no-store' }).then(readActivityJson<Discovery>)
    },
  })
  const result = discovery.data
  return <div dir="rtl" className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader title="کاوش" description="آدم‌ها را از مسیر فعالیت‌ها و یادگیری‌هایشان بشناسید." backHref="/dashboard/explore/community" />
    <Link href="/dashboard/itekaf" className="block rounded-2xl border border-amber-300/60 bg-gradient-to-l from-amber-100 via-amber-50 to-background p-4 shadow-sm transition hover:shadow-md dark:from-amber-950/40 dark:via-amber-900/20">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">اعلان رسمی</p>
          <h2 className="mt-1 text-base font-bold text-foreground">ثبت‌نام اعتکاف باز شد</h2>
          <p className="mt-1 text-sm text-muted-foreground">برای شرکت در برنامهٔ اعتکاف رشدانه ثبت‌نام کنید.</p>
        </div>
        <span className="shrink-0 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-bold text-white">مشاهده</span>
      </div>
    </Link>
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-3 sm:p-4">
      <label className="grid min-w-48 flex-1 gap-1 text-sm font-medium">جست‌وجوی افراد
        <span className="relative block"><Search className="pointer-events-none absolute start-3 top-2.5 size-4 text-muted-foreground" aria-hidden="true" />
          <Input className="ps-9" value={search} maxLength={80} onChange={(event) => { setSearch(event.target.value); setOffset(0) }} />
        </span>
      </label>
      <label className="grid flex-1 gap-1 text-sm font-medium">زمینهٔ فعالیت
        <select className="h-9 min-w-36 rounded-md border bg-background px-2" value={category} onChange={(event) => { setCategory(event.target.value); setOffset(0) }}>
          <option value="">همهٔ زمینه‌ها</option>
          {catalog.data?.categories.map(({ key, label }) => <option value={key} key={key}>{label}</option>)}
        </select>
      </label>
      <Button variant={following ? 'primary' : 'outline'} type="button" aria-pressed={following}
        onClick={() => { setFollowing((value) => !value); setOffset(0) }}>دنبال‌شده‌ها</Button>
    </div>
    {discovery.isPending && <LoadingState lines={4} />}
    {discovery.error && <p role="alert" className="text-sm text-destructive">{discovery.error.message}</p>}
    {result && !result.people.length && <EmptyState title="نتیجه‌ای برای نمایش پیدا نشد" description="اینجا افرادی نمایش داده می‌شوند که به‌تازگی فعالیت عمومی ثبت کرده‌اند و نمایش در کاوش را فعال کرده‌اند." actionLabel="حریم خصوصی کاوش من" actionHref="/dashboard/profile/growth#activity-discovery" />}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {result?.people.map((person) => {
        const name = person.displayName || person.username
        const Icon = person.categories.some(({ key }) => key === 'reading') ? BookOpen : Sparkles
        return <article key={person.id} className={`relative isolate overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-sm ${cardStyle[person.style]} ${person.style === 'balanced' ? 'ring-2 ring-amber-300/70' : ''}`}>
          <div className="pointer-events-none absolute -end-10 -top-20 size-48 rounded-full border border-white/15" aria-hidden="true" />
          <div className="pointer-events-none absolute -end-7 -top-16 size-40 rounded-full border border-white/15" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <Avatar className="size-12 border border-white/30">
              {person.avatarUrl && <AvatarImage src={person.avatarUrl} alt="" />}
              <AvatarFallback className="bg-white/15 font-bold text-white">{name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{name}</h2>
              <p dir="ltr" className="truncate text-start text-xs text-white/85">@{person.username}</p>
              <p className="mt-1 text-xs text-white/80">{{ personal: 'کاربر', guide: 'راهنما', coach: 'مربی', admin: 'مدیر' }[person.role] ?? person.role}</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <p className="flex items-center gap-2 text-sm"><Icon className="size-4" aria-hidden="true" />
              {number.format(person.days)} روز ثبت عمومی در {number.format(activityGrowth.windowDays)} روز اخیر
            </p>
            <ul className="flex min-h-8 flex-wrap gap-1.5" aria-label="زمینه‌های فعالیت عمومی">
              {person.categories.slice(0, 4).map(({ key, label }) => <li key={key} className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-xs">{label}</li>)}
            </ul>
            {person.clubs?.length ? <p className="text-xs text-white/80">باشگاه‌ها: {person.clubs.map((club) => club.name).join('، ')}</p> : null}
            {person.awards?.length ? <p className="text-xs text-white/80">دستاوردها: {person.awards.map((award) => award.title).join('، ')}</p> : null}
            <Link href={`/dashboard/user/${encodeURIComponent(person.id)}`} className="inline-flex items-center gap-1 text-sm font-semibold text-white underline underline-offset-4">
              مشاهدهٔ پروفایل<ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      })}
    </div>
    {result && (offset > 0 || result.next !== null) && <div className="flex gap-2">
      {offset > 0 && <Button variant="outline" onClick={() => setOffset(offset - 12)}>صفحهٔ قبل</Button>}
      {result.next !== null && <Button variant="outline" onClick={() => setOffset(result.next!)}>صفحهٔ بعد</Button>}
    </div>}
  </div>
}
