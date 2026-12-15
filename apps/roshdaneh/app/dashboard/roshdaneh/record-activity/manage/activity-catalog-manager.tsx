'use client'

import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Button, Input } from '@atlas/ui'
import { useReauthRequest } from '@/app/reauth-provider'
import { activityCatalogKey, readActivityJson } from '@/components/activities/client'
import { formFields } from '@/lib/activities/contract'
import type { activityCatalog } from '@/lib/activities/service'

type Catalog = Awaited<ReturnType<typeof activityCatalog>>
type Mode = 'category' | 'type' | 'version'
const control = 'h-10 w-full rounded-md border bg-background px-2 text-sm'
const labels = { category: 'دسته یا زیردسته', type: 'نوع فعالیت', version: 'نسخهٔ تازهٔ فرم' }

export function ActivityCatalogManager() {
  const cache = useQueryClient()
  const request = useReauthRequest()
  const catalog = useQuery({ queryKey: activityCatalogKey,
    queryFn: ({ signal }) => fetch('/api/activities/catalog', { signal, cache: 'no-store' }).then(readActivityJson<Catalog>) })
  const [mode, setMode] = useState<Mode>('category')
  const [ids, setIds] = useState<number[]>([])
  const [nextId, setNextId] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const raw = ids.map((id) => {
      const kind = data.get(`kind:${id}`)
      const common = { key: data.get(`key:${id}`), label: data.get(`label:${id}`), required: data.has(`required:${id}`), kind }
      if (kind === 'number') return { ...common, min: 0, max: 100000 }
      if (kind === 'text') return { ...common, max: 1000 }
      return common
    })
    setNotice('')
    setError('')
    const parsed = formFields.safeParse(raw)
    if (mode !== 'category' && !parsed.success) {
      setError('کلیدها و عنوان‌های فیلد را بررسی کنید. کلید هر فیلد باید یکتا باشد.')
      return
    }
    const fields = parsed.success ? parsed.data : []
    const payload = mode === 'category' ? {
      action: mode, key: data.get('key'), label: data.get('label'), parentId: data.get('parentId') || undefined,
    } : mode === 'type' ? {
      action: mode, key: data.get('key'), label: data.get('label'), categoryId: data.get('categoryId'), fields,
    } : { action: mode, typeId: data.get('typeId'), fields }
    setBusy(true)
    try {
      await request('/api/activities/catalog', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload) }).then(readActivityJson<{ id: string }>)
      form.reset()
      setIds([])
      setNotice('تغییر منتشر شد.')
      await cache.invalidateQueries({ queryKey: activityCatalogKey })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تغییر ثبت نشد.') }
    finally { setBusy(false) }
  }

  return <div dir="rtl" className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-xl font-black">مدیریت دسته‌ها و فرم فعالیت</h1>
      <Link href="/dashboard/roshdaneh/record-activity" className="text-sm text-primary">ثبت فعالیت</Link>
    </header>
    {catalog.error && <p role="alert" className="text-sm text-destructive">{catalog.error.message}</p>}
    {catalog.data && <form className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={busy} className="space-y-4">
        <label className="grid gap-1 text-sm">نوع تغییر<select className={control} value={mode} onChange={(event) => {
          setMode(event.target.value as Mode)
          setIds([])
        }}>
          {Object.entries(labels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select></label>
        {mode !== 'version' && <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">عنوان<Input name="label" required minLength={2} maxLength={80} /></label>
          <label className="grid gap-1 text-sm">کلید انگلیسی<Input name="key" dir="ltr" required maxLength={60} pattern="[a-z][a-z0-9_]*" /></label>
        </div>}
        {mode === 'category' && <label className="grid gap-1 text-sm">دستهٔ والد (اختیاری)
          <select className={control} name="parentId"><option value="">دستهٔ اصلی</option>
            {catalog.data.categories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>}
        {mode === 'type' && <label className="grid gap-1 text-sm">دستهٔ فعالیت
          <select className={control} name="categoryId" required defaultValue=""><option value="" disabled>انتخاب کنید</option>
            {catalog.data.categories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>}
        {mode === 'version' && <label className="grid gap-1 text-sm">نوع فعالیت
          <select className={control} name="typeId" required defaultValue=""><option value="" disabled>انتخاب کنید</option>
            {catalog.data.types.map(({ id, label, form }) => <option key={id} value={id}>{label} · نسخهٔ {form.version}</option>)}
          </select>
        </label>}
        {mode !== 'category' && <section className="space-y-3" aria-label="فیلدهای فرم">
          {ids.map((id) => <fieldset key={id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-3">
            <label className="text-sm">عنوان فیلد<Input name={`label:${id}`} required minLength={2} maxLength={80} /></label>
            <label className="text-sm">کلید فیلد<Input name={`key:${id}`} dir="ltr" required maxLength={60} pattern="[a-z][a-z0-9_]*" /></label>
            <label className="grid text-sm">نوع ورودی<select className={control} name={`kind:${id}`}>
              <option value="text">متن</option><option value="number">عدد</option><option value="boolean">بله یا خیر</option>
            </select></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`required:${id}`} />الزامی</label>
            <Button type="button" size="sm" variant="outline" onClick={() => setIds((items) => items.filter((item) => item !== id))}>برداشتن فیلد</Button>
          </fieldset>)}
          <Button type="button" variant="outline" disabled={ids.length >= 12} onClick={() => { setIds([...ids, nextId]); setNextId(nextId + 1) }}>افزودن فیلد</Button>
        </section>}
        <Button type="submit">{busy ? 'در حال انتشار…' : 'انتشار'}</Button>
      </fieldset>
    </form>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>
}
