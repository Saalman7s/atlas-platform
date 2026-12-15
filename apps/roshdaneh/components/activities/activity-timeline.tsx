'use client'

import { useState } from 'react'
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { activityCatalogKey, activityTimelineKey, readActivityJson } from './client'
import type { activityCatalog, ownTimeline, publicTimeline } from '@/lib/activities/service'

type Catalog = Awaited<ReturnType<typeof activityCatalog>>
type Timeline = Awaited<ReturnType<typeof ownTimeline>>
type PublicTimeline = Awaited<ReturnType<typeof publicTimeline>>
const day = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'long', timeZone: 'Asia/Tehran' })
const time = new Intl.DateTimeFormat('fa-IR', { timeStyle: 'short', timeZone: 'Asia/Tehran' })
const number = new Intl.NumberFormat('fa-IR')

export function ActivityTimeline({ userId }: { userId: string }) {
  const [category, setCategory] = useState('')
  const [from, setFrom] = useState('')
  const catalog = useQuery({ queryKey: activityCatalogKey,
    queryFn: ({ signal }) => fetch('/api/activities/catalog', { signal, cache: 'no-store' }).then(readActivityJson<Catalog>) })
  const timeline = useInfiniteQuery({
    queryKey: [...activityTimelineKey, userId, category, from], initialPageParam: null as string | null, gcTime: 0,
    getNextPageParam: (last: Timeline) => last.next ?? undefined,
    queryFn: ({ signal, pageParam }): Promise<Timeline> => {
      const params = new URLSearchParams()
      if (category) params.set('category', category)
      if (from) params.set('from', from)
      if (pageParam) params.set('cursor', pageParam)
      return fetch(`/api/activities?${params}`, { signal, cache: 'no-store' }).then(readActivityJson<Timeline>)
    },
  })
  const events = timeline.data?.pages.flatMap(({ activities }) => activities) ?? []
  const grouped = Map.groupBy(events, (item) => day.format(new Date(item.occurredAt)))
  return <section id="activity-timeline" className="scroll-mt-20" aria-labelledby="own-activity-title">
    <Card><CardContent className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="own-activity-title" className="font-bold">خط زمانی فعالیت‌های من</h2>
        <Link href="/dashboard/roshdaneh/record-activity" className="text-sm font-semibold text-primary">ثبت فعالیت</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">دسته<select className="rounded-md border bg-background p-2" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">همهٔ دسته‌ها</option>
          {catalog.data?.categories.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <label className="grid gap-1 text-sm">از تاریخ<input className="rounded-md border bg-background p-2" type="date" value={from}
          onChange={(event) => setFrom(event.target.value)} /></label>
      </div>
      {timeline.isPending && <p role="status" className="text-sm text-muted-foreground">در حال بارگذاری فعالیت‌ها…</p>}
      {timeline.error && <p role="alert" className="text-sm text-destructive">{timeline.error instanceof TypeError ? 'دریافت فعالیت‌ها ممکن نشد. اتصال خود را بررسی کنید.' : timeline.error.message}
        <button type="button" className="ms-2 min-h-11 underline" disabled={timeline.isFetching} onClick={() => void timeline.refetch()}>تلاش دوباره</button>
      </p>}
      {timeline.isSuccess && !events.length && <p className="text-sm text-muted-foreground">در این بازه فعالیتی ثبت نشده است.</p>}
      {[...grouped].map(([label, items]) => <section key={label} className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
        <ol className="space-y-2 border-s-2 ps-3">
          {items.map((item) => {
            const values = item.values as Record<string, unknown> | null
            const fields = Array.isArray(item.form.fields) ? item.form.fields.filter((field): field is { key: string; label: string } =>
              Boolean(field && typeof field === 'object' && 'key' in field && typeof field.key === 'string' && 'label' in field && typeof field.label === 'string')) : []
            return <li key={item.id} className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 font-semibold [overflow-wrap:anywhere]">{item.form.type.label}{item.book ? ` · ${item.book.title}` : ''}</p>
                <time dateTime={String(item.occurredAt)} className="text-muted-foreground">{time.format(new Date(item.occurredAt))}</time>
              </div>
              <p className="text-xs text-muted-foreground">
                {item.visibility === 'PUBLIC' ? 'خلاصهٔ عمومی' : 'خصوصی'}
                {item.durationMinutes ? ` · ${number.format(item.durationMinutes)} دقیقه` : ''}
                {item.endingPage ? ` · صفحهٔ ${number.format(item.endingPage)}` : ''}
              </p>
              {fields.map(({ key, label }) => values && Object.hasOwn(values, key) && <p key={key} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                <span className="text-muted-foreground">{label} · </span>
                {typeof values[key] === 'boolean' ? values[key] ? 'بله' : 'خیر' : String(values[key])}
              </p>)}
            </li>
          })}
        </ol>
      </section>)}
      {timeline.hasNextPage && <Button variant="outline" type="button" disabled={timeline.isFetchingNextPage} onClick={() => void timeline.fetchNextPage()}>فعالیت‌های پیشین</Button>}
    </CardContent></Card>
  </section>
}

export function ActivityDiscovery({ userId }: { userId: string }) {
  const cache = useQueryClient()
  const key = ['activity-discovery', userId]
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const result = useQuery({ queryKey: key, queryFn: ({ signal }) => fetch('/api/activities/discovery', { signal, cache: 'no-store' }).then(readActivityJson<{ enabled: boolean }>) })
  async function save(enabled: boolean) {
    setSaving(true)
    setError('')
    try {
      const updated = await fetch('/api/activities/discovery', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }) }).then(readActivityJson<{ enabled: boolean }>)
      cache.setQueryData(key, updated)
      await cache.invalidateQueries({ queryKey: ['activity-explore'] })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تغییر ذخیره نشد.') }
    finally { setSaving(false) }
  }
  return <section id="activity-discovery" className="scroll-mt-20" aria-label="حریم خصوصی کاوش">
    <Card><CardContent className="space-y-2 p-4 sm:p-5">
      <h2 className="font-bold">نمایش در کاوش</h2>
      <p className="text-sm text-muted-foreground">با فعال‌کردن این گزینه، تاریخ و دستهٔ فعالیت‌هایی که عمومی انتخاب کرده‌اید در کاوش و پروفایل نمایش داده می‌شود.</p>
      {result.data && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={result.data.enabled} disabled={saving}
        onChange={(event) => void save(event.target.checked)} />نمایش خلاصهٔ عمومی فعالیت‌ها</label>}
      {(error || result.error) && <p role="alert" className="text-sm text-destructive">{error || result.error?.message}</p>}
    </CardContent></Card>
  </section>
}

export function PublicActivityTimeline({ ownerId }: { ownerId: string }) {
  const result = useQuery({
    queryKey: ['public-activity-timeline', ownerId], gcTime: 0,
    queryFn: ({ signal }) => fetch(`/api/activities/people/${encodeURIComponent(ownerId)}`, { signal, cache: 'no-store' }).then(readActivityJson<PublicTimeline>),
  })
  if (!result.data?.activities.length || result.isError) return null
  return <section aria-labelledby="public-activity-title">
    <Card><CardContent className="space-y-3 p-4">
      <h2 id="public-activity-title" className="font-bold">فعالیت‌های عمومی اخیر</h2>
      <ul className="divide-y text-sm">
        {result.data.activities.map(({ day: occurred, category }, index) => <li key={`${occurred}:${category.key}:${index}`} className="flex flex-wrap justify-between gap-2 py-2">
          <span>{category.label}</span><time dateTime={occurred} className="text-muted-foreground">{day.format(new Date(`${occurred}T00:00:00Z`))}</time>
        </li>)}
      </ul>
    </CardContent></Card>
  </section>
}
