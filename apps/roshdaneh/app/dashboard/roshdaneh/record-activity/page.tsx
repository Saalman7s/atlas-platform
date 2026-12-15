'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, BookOpen, Check, Clock3, Plus } from 'lucide-react'
import { Button, Input } from '@atlas/ui'
import { useDebounce } from '@/hooks/use-debounce'
import { activityCatalogKey, activityTimelineKey, readActivityJson } from '@/components/activities/client'
import type { activityCatalog } from '@/lib/activities/service'
import type { ActivityField } from '@/lib/activities/contract'

type Catalog = Awaited<ReturnType<typeof activityCatalog>>
type Type = Catalog['types'][number]
type Book = { id: string; title: string; author: string; pages: number | null }
type Saved = { activity: { id: string } }
const control = 'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm'
const localNow = () => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

function Field({ field }: { field: ActivityField }) {
  const name = `field:${field.key}`
  if (field.kind === 'boolean') return <fieldset className="space-y-1">
    <legend className="text-sm font-medium">{field.label}</legend>
    <div className="flex flex-wrap gap-4 text-sm">
      <label className="flex items-center gap-2"><input type="radio" name={name} value="true" required={field.required} />بله</label>
      <label className="flex items-center gap-2"><input type="radio" name={name} value="false" required={field.required} />خیر</label>
    </div>
  </fieldset>
  return <label className="grid gap-1.5 text-sm font-medium">
    {field.label}
    {field.kind === 'choice' ? <select name={name} className={control} required={field.required} defaultValue="">
      <option value="">انتخاب کنید</option>{field.options.map((option) => <option key={option}>{option}</option>)}
    </select> : field.kind === 'number' ? <Input name={name} type="number" step="any" min={field.min} max={field.max} required={field.required} />
      : field.max > 160 ? <textarea name={name} className={control} rows={3} maxLength={field.max} required={field.required} />
        : <Input name={name} maxLength={field.max} required={field.required} />}
  </label>
}

function BookPicker({ book, setBook }: { book?: Book; setBook: (value?: Book) => void }) {
  const [query, setQuery] = useState('')
  const term = useDebounce(query.trim(), 250)
  const result = useQuery({ queryKey: ['activity-books', term], enabled: term.length >= 2 && !book,
    queryFn: ({ signal }) => fetch(`/api/books?limit=8&q=${encodeURIComponent(term)}`, { signal, cache: 'no-store' }).then(readActivityJson<{ books: Book[] }>) })
  return <div className="space-y-2">
    {book ? <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
      <span className="min-w-0 text-sm [overflow-wrap:anywhere]"><strong>{book.title}</strong> · {book.author}</span>
      <Button type="button" size="sm" variant="outline" onClick={() => setBook(undefined)}>تغییر کتاب</Button>
    </div> : <>
      <label className="grid gap-1.5 text-sm font-medium">جست‌وجوی عنوان یا نویسنده
        <Input value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {result.isFetching && <p role="status" className="text-sm text-muted-foreground">در حال جست‌وجو…</p>}
      {result.error && <p role="alert" className="text-sm text-destructive">{result.error.message}</p>}
      {result.isSuccess && term.length >= 2 && result.data.books.length === 0 && <p className="text-sm text-muted-foreground">کتابی پیدا نشد.</p>}
      {result.data?.books.map((candidate) => <Button key={candidate.id} type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal text-start"
        onClick={() => setBook(candidate)}><span className="min-w-0 [overflow-wrap:anywhere]">{candidate.title} · {candidate.author}</span></Button>)}
    </>}
    {book && <label className="grid gap-1.5 text-sm font-medium">صفحهٔ فعلی (اختیاری)
      <Input name="endingPage" type="number" min={1} max={book.pages ?? 100000} />
    </label>}
  </div>
}

function ActivityForm({ type }: { type: Type }) {
  const cache = useQueryClient()
  const request = useRef<string | null>(null)
  const [book, setBook] = useState<Book>()
  const [occurredAt] = useState(localNow)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const reading = type.behavior === 'READING'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || (reading && !book)) return
    const form = event.currentTarget
    const values = new FormData(form)
    const fields = Object.fromEntries(type.form.fields.flatMap((field): [string, string | boolean | number][] => {
      const value = values.get(`field:${field.key}`)
      if (typeof value !== 'string' || value === '') return []
      return [[field.key, field.kind === 'number' ? Number(value) : field.kind === 'boolean' ? value === 'true' : value]]
    }))
    setBusy(true)
    setSaved(false)
    setError('')
    try {
      request.current ??= crypto.randomUUID()
      const response = await fetch('/api/activities', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: request.current, formId: type.form.id, occurredAt: new Date(String(values.get('occurredAt'))).toISOString(),
          durationMinutes: values.get('minutes') ? Number(values.get('minutes')) : undefined, visibility: values.get('visibility'),
          bookId: book?.id, endingPage: values.get('endingPage') ? Number(values.get('endingPage')) : undefined, values: fields }) })
      if ([401, 403, 404, 409, 422].includes(response.status)) request.current = null
      await readActivityJson<Saved>(response)
      request.current = null
      form.reset()
      setBook(undefined)
      setSaved(true)
      await Promise.all([
        cache.invalidateQueries({ queryKey: activityTimelineKey }),
        cache.invalidateQueries({ queryKey: ['reading-goal'] }),
        cache.invalidateQueries({ queryKey: ['reading-challenges'] }),
        cache.invalidateQueries({ queryKey: ['private-profile-growth'] }),
      ])
    } catch (reason) {
      setError(reason instanceof TypeError ? 'ارتباط برقرار نشد. پس از بررسی اتصال دوباره ثبت کنید.' : reason instanceof Error ? reason.message : 'ثبت انجام نشد.')
    } finally { setBusy(false) }
  }

  return <form className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6" onSubmit={(event) => void submit(event)}>
    <h2 className="text-lg font-bold">{type.label}</h2>
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      {reading && <BookPicker book={book} setBook={setBook} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">زمان انجام
          <Input name="occurredAt" type="datetime-local" defaultValue={occurredAt} required />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">مدت زمان (دقیقه، اختیاری)
          <Input name="minutes" type="number" min={1} max={1440} inputMode="numeric" />
        </label>
      </div>
      {type.form.fields.map((field) => <Field key={field.key} field={field} />)}
      <label className="grid gap-1.5 text-sm font-medium">نمایش فعالیت
        <select name="visibility" className={control} defaultValue="PRIVATE">
          <option value="PRIVATE">فقط من</option><option value="PUBLIC">خلاصهٔ عمومی با فعال‌بودن کاوش</option>
        </select>
      </label>
      <Button className="w-full sm:w-auto" disabled={busy || (reading && !book)}>
        <Plus className="size-4" aria-hidden="true" />{busy ? 'در حال ثبت…' : 'ثبت فعالیت'}
      </Button>
    </fieldset>
    {saved && <p role="status" className="flex flex-wrap items-center gap-2 text-sm"><Check className="size-4 text-emerald-600" aria-hidden="true" />فعالیت ثبت شد.
      <Link href="/dashboard/profile/growth#activity-timeline" className="font-semibold text-primary underline">مشاهدهٔ خط زمانی</Link>
    </p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>
}

function categoryPath(id: string, categories: Catalog['categories'], visited = new Set<string>()): string[] {
  const category = categories.find((item) => item.id === id)
  if (!category || visited.has(id)) return []
  visited.add(id)
  return [...(category.parentId ? categoryPath(category.parentId, categories, visited) : []), category.label]
}

export default function RecordActivityPage() {
  const catalog = useQuery({ queryKey: activityCatalogKey,
    queryFn: ({ signal }) => fetch('/api/activities/catalog', { signal, cache: 'no-store' }).then(readActivityJson<Catalog>) })
  const [selection, setSelection] = useState<string>()
  const selected = catalog.data?.types.find(({ id }) => id === selection)
  return <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6" dir="rtl">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" aria-label="بازگشت به رشدانه"><ArrowRight className="size-5" aria-hidden="true" /></Link>
        <h1 className="text-2xl font-black">ثبت فعالیت</h1>
      </div>
      <Link href="/dashboard/profile/growth#activity-timeline" className="flex items-center gap-1 text-sm text-primary">
        <Clock3 className="size-4" aria-hidden="true" />خط زمانی من
      </Link>
    </header>
    {catalog.isPending && <p role="status" className="text-sm text-muted-foreground">در حال دریافت فعالیت‌ها…</p>}
    {catalog.error && <p role="alert" className="text-sm text-destructive">{catalog.error.message}</p>}
    {catalog.data && <section aria-label="انتخاب فعالیت" className="grid gap-2 sm:grid-cols-2">
      {catalog.data.types.map((type) => <button key={type.id} type="button" aria-pressed={type.id === selection} onClick={() => setSelection(type.id)}
        className="flex min-h-16 items-center gap-3 rounded-xl border bg-card p-3 text-start hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10">
        {type.behavior === 'READING' ? <BookOpen className="size-5 shrink-0 text-primary" aria-hidden="true" />
          : <Plus className="size-5 shrink-0 text-primary" aria-hidden="true" />}
        <span><span className="block text-sm font-semibold">{type.label}</span>
          <span className="block text-xs text-muted-foreground">{categoryPath(type.categoryId, catalog.data.categories).join(' / ')}</span></span>
      </button>)}
    </section>}
    {selected && <ActivityForm key={selected.form.id} type={selected} />}
    <div className="flex flex-wrap gap-4 text-sm text-primary">
      <Link href="/dashboard/compose/note">نوشتن یادداشت اجتماعی</Link>
      <Link href="/dashboard/profile/growth#activity-discovery">تنظیم نمایش در کاوش</Link>
    </div>
  </div>
}
