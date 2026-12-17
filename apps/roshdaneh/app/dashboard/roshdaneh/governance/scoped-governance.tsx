'use client'

import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Button, Card, CardContent, Input } from '@atlas/ui'
import { useReauthRequest } from '@/app/reauth-provider'
import { governanceNavigationKey } from '@/components/roshdaneh/governance-navigation'
import { useDebounce } from '@/hooks/use-debounce'
import { scopedResources, scopedRule, type ScopedRule } from '@/lib/governance/scoped-rules'
import type { listScopedGovernance } from '@/lib/governance/scoped-role-management'
import { control, readJson } from '../attendance/lists/list-settings'
import { PageHeader } from '@/components/common/page-header'
import SuperAdminPanel from './super-admin-panel'

const api = '/api/governance/scoped-roles'
const queryKey = ['scoped-governance']
const resourceLabel: Record<ScopedRule['resource'], string> = {
  club: 'باشگاه', subdivision: 'بخش یا گروه', 'subdivision-roster': 'اعضای بخش',
  attendance: 'حضور و غیاب', report: 'گزارش', 'attendance-notification': 'اعلان حضور',
  payment: 'پرداخت', 'financial-management': 'مدیریت مالی', 'file-storage': 'فایل', messaging: 'پیام‌رسانی',
}
const actionLabel: Record<ScopedRule['action'], string> = {
  view: 'مشاهده', create: 'ایجاد', edit: 'ویرایش', delete: 'حذف', inspect: 'بازرسی', approve: 'تأیید',
  reject: 'رد', manage: 'مدیریت', assign: 'تخصیص', export: 'خروجی', audit: 'ممیزی',
}
const stateLabel: Record<string, string> = { revoked: 'لغوشده', expired: 'منقضی', scheduled: 'زمان‌بندی‌شده', active: 'در بازهٔ اعتبار' }
const dateLabel = (value: string | Date) => new Date(value).toLocaleString('fa-IR', { timeZone: 'Asia/Tehran' })
type Data = Awaited<ReturnType<typeof listScopedGovernance>>
type Assignment = Data['assignments'][number]
type Save = (data: object) => Promise<boolean>
type Source = { id: string; name: string; type: 'USER' | 'CLUB' | 'GROUP'; club?: string; clubId?: string }

function SourceField({ value, select, user }: { value?: Source; select: (value?: Source) => void; user?: boolean }) {
  const [text, setText] = useState('')
  const term = useDebounce(text.trim(), 250)
  const query = useQuery({ queryKey: ['attendance-list-sources', term], enabled: term.length >= 2 && !value,
    queryFn: ({ signal }) => fetch(`/api/attendance/lists/sources?q=${encodeURIComponent(term)}`, { signal, cache: 'no-store' }).then(readJson<{ sources: Source[] }>) })
  const results = query.data?.sources.filter(({ type }) => user ? type === 'USER' : type !== 'USER') ?? []
  return <div className="space-y-1">
    <label className="block text-sm">{user ? 'جست‌وجوی عضو' : 'جست‌وجوی باشگاه یا گروه'}
      <Input value={value?.name ?? text} onChange={(event) => { select(undefined); setText(event.target.value) }} />
    </label>
    {!value && term.length >= 2 && query.isSuccess && !results.length && <p className="text-sm text-muted-foreground">نتیجه‌ای یافت نشد.</p>}
    {query.error && !value && <p role="alert" className="text-sm text-destructive">{query.error.message}</p>}
    {value ? <Button type="button" size="sm" variant="outline" onClick={() => { select(undefined); setText('') }}>پاک‌کردن انتخاب</Button>
      : results.map((item) => <Button key={item.id} type="button" size="sm" variant="ghost" className="flex" onClick={() => select(item)}>
        {item.name}{item.club ? ` · ${item.club}` : ''}
      </Button>)}
  </div>
}

function Definition({ save, busy }: { save: Save; busy: boolean }) {
  const [kind, setKind] = useState<'role' | 'position'>('role')
  const [rules, setRules] = useState<ScopedRule[]>([])
  return <form className="space-y-3" onSubmit={async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const name = new FormData(form).get('name')
    const result = await save(kind === 'role' ? { action: 'createRole', name, rules } : { action: 'createPosition', name })
    if (result) { form.reset(); setRules([]) }
  }}>
    <h2 className="font-bold">تعریف نقش یا جایگاه</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">نوع تعریف<select className={control} value={kind} onChange={(e) => setKind(e.target.value === 'position' ? 'position' : 'role')}>
        <option value="role">نقش</option><option value="position">جایگاه</option>
      </select></label>
      <label className="text-sm">نام<Input required minLength={2} maxLength={100} name="name" /></label>
    </div>
    {kind === 'role' && <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">قواعد مجوز</legend>
      {Object.entries(scopedResources).flatMap(([resource, actions]) => actions.map((action) => {
        const rule = rules.find((r) => r.resource === resource && r.action === action)
        const label = `${resourceLabel[resource as ScopedRule['resource']]} · ${actionLabel[action]}`
        const set = (effect: string, delegable: boolean) => {
          const rest = rules.filter((r) => r.resource !== resource || r.action !== action)
          const next = scopedRule.safeParse({ resource, action, effect, delegable })
          setRules(next.success ? [...rest, next.data] : rest)
        }
        return <div key={label} className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex flex-wrap items-center gap-2"><span className="min-w-40">{label}</span>
            <select className={control} value={rule?.effect ?? ''} onChange={(e) => set(e.target.value, false)}>
              <option value="">بدون قاعده</option><option value="ALLOW">اجازه</option><option value="DENY">رد صریح</option>
            </select>
          </label>
          {rule?.effect === 'ALLOW' && <label className="flex items-center gap-1">
            <input type="checkbox" checked={rule.delegable} onChange={(e) => set('ALLOW', e.target.checked)} />قابل تفویض
          </label>}
        </div>
      }))}
    </fieldset>}
    <Button size="sm" disabled={busy || (kind === 'role' && !rules.length)}>ثبت تعریف</Button>
  </form>
}

function Assign({ data, save, busy, source, onDone }: { data: Data; save: Save; busy: boolean; source?: Assignment; onDone?: () => void }) {
  const [member, setMember] = useState<Source>()
  const [target, setTarget] = useState<Source>()
  const [restricted, restrict] = useState(false)
  const choices = [
    ...data.roles.filter(({ retiredAt }) => !retiredAt).map(({ id, name }) => ({ key: `role:${id}`, label: `نقش · ${name}` })),
    ...data.positions.filter(({ retiredAt }) => !retiredAt).map(({ id, name }) => ({ key: `position:${id}`, label: `جایگاه · ${name}` })),
  ]
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const [kind, id] = String(values.get('definition') ?? '').split(':')
    const alloc = source?.role ? { roleId: values.get('recipientRole'), delegatedFromId: source.id } : kind === 'role' ? { roleId: id } : { positionId: id }
    const starts = String(values.get('starts') || '')
    const expires = String(values.get('expires') || '')
    const scope = source ? { clubId: source.clubId ?? undefined, subdivisionId: source.subdivisionId ?? undefined }
      : !restricted || !target ? {} : target.type === 'CLUB' ? { clubId: target.id } : { clubId: target.clubId, subdivisionId: target.id }
    if (await save({ action: 'assign', ...alloc, ...scope, userId: source ? values.get('memberId') : member?.id,
      startsAt: starts ? new Date(starts).toISOString() : undefined, expiresAt: expires ? new Date(expires).toISOString() : source?.expiresAt ?? undefined })) {
      form.reset()
      setMember(undefined)
      setTarget(undefined)
      onDone?.()
    }
  }
  if (!source && !choices.length) return null
  return <form className="space-y-3" onSubmit={(event) => void submit(event)}>
    <h2 className="font-bold">{source ? `تفویض ${source.role?.name}` : 'تخصیص نقش یا جایگاه'}</h2>
    {source ? <>
      <label className="block text-sm">نقش مقصد<select className={control} name="recipientRole" required defaultValue="">
        <option value="" disabled>انتخاب کنید</option>
        {source.recipients.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label className="block text-sm">شناسهٔ عضو مقصد<Input name="memberId" required maxLength={100} /></label>
    </>
      : <>
        <label className="grid gap-1 text-sm">تعریف<select name="definition" className={control} required defaultValue=""><option value="" disabled>انتخاب کنید</option>
          {choices.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <SourceField value={member} select={setMember} user />
        <label className="grid gap-1 text-sm">دامنه<select className={control} value={restricted ? 'limited' : 'organization'} onChange={(event) => restrict(event.target.value === 'limited')}>
          <option value="organization">مجموعهٔ جاری</option><option value="limited">باشگاه یا گروه</option>
        </select></label>
        {restricted && <SourceField value={target} select={setTarget} />}
      </>}
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">شروع (اختیاری)<Input type="datetime-local" name="starts" /></label>
      <label className="text-sm">انقضا{source?.expiresAt ? ' (پیش‌فرض تا پایان تخصیص مبدأ)' : ' (الزامی)'}<Input type="datetime-local" name="expires" required={!source?.expiresAt} /></label>
    </div>
    <Button size="sm" disabled={busy || (!source && (!member || restricted && !target))}>{source ? 'ثبت تفویض' : 'ثبت تخصیص'}</Button>
  </form>
}

export default function ScopedGovernance() {
  const [offset, setOffset] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sourceId, setSourceId] = useState<string>()
  const cache = useQueryClient()
  const request = useReauthRequest()
  const query = useQuery({ queryKey: [...queryKey, offset], staleTime: 0, gcTime: 0, retry: false,
    queryFn: ({ signal }) => fetch(`${api}?offset=${offset}`, { signal, cache: 'no-store' }).then(readJson<Data>) })
  const data = query.data
  const source = data?.assignments.find(({ id, canDelegate }) => id === sourceId && canDelegate)
  const save: Save = async (body) => {
    setBusy(true)
    setError('')
    try {
      await readJson(await request(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }))
      await Promise.all([cache.invalidateQueries({ queryKey }), cache.invalidateQueries({ queryKey: governanceNavigationKey })])
      return true
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'ثبت تغییر انجام نشد.')
      return false
    } finally { setBusy(false) }
  }
  const next = data?.nextOffset
  return <main className="mx-auto max-w-5xl space-y-4 p-4 md:p-6" dir="rtl">
        <PageHeader title="نقش‌ها و جایگاه‌ها" backHref="/dashboard/roshdaneh" />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {query.error && <p role="alert" className="text-sm text-destructive">{query.error.message}</p>}
    {query.isPending && <p role="status" className="text-sm text-muted-foreground">در حال دریافت دسترسی‌ها…</p>}
    {data?.canManage && <>
      <SuperAdminPanel />
      <Card><CardContent className="p-4"><Definition busy={busy} save={save} /></CardContent></Card>
      {(data.roles.length > 0 || data.positions.length > 0) && <Card><CardContent className="space-y-3 p-4">
        <Assign data={data} busy={busy} save={save} />
        <h2 className="font-bold">تعریف‌های موجود</h2>
        <ul className="space-y-2 text-sm">
          {[...data.roles.map((item) => ({ ...item, type: 'Role', label: 'نقش' })), ...data.positions.map((item) => ({ ...item, type: 'Position', label: 'جایگاه' }))]
            .map(({ id, name, type, retiredAt, label }) => <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2">
              <span>{label} · {name}</span>{retiredAt ? <span className="text-muted-foreground">بازنشسته</span> : <Button size="sm" variant="outline" disabled={busy}
                onClick={() => { if (window.confirm('این تعریف و دسترسی وابسته بازنشسته شود؟')) void save({ action: `retire${type}`, id }) }}>بازنشستگی</Button>}
            </li>)}
        </ul>
      </CardContent></Card>}
    </>}
    {data && source && <Card><CardContent className="p-4"><Assign key={source.id} source={source} data={data} busy={busy} save={save} onDone={() => setSourceId(undefined)} /></CardContent></Card>}
    {data && <Card><CardContent className="space-y-3 p-4">
      <h2 className="font-bold">تاریخچهٔ تخصیص‌ها</h2>
      {!data.assignments.length && <p className="text-sm text-muted-foreground">تخصیصی برای نمایش وجود ندارد.</p>}
      <ul className="space-y-2">{data.assignments.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-2 rounded border p-3">
        <div className="min-w-0 space-y-1 text-sm">
          <p className="font-medium">{row.userName} · {row.role?.name ?? row.position?.name}</p>
          <p className="text-muted-foreground">{row.subdivisionName ?? row.clubName ?? 'مجموعهٔ جاری'} · {stateLabel[row.state]}</p>
          <p className="text-muted-foreground">از {dateLabel(row.startsAt)}{row.expiresAt ? ` تا ${dateLabel(row.expiresAt)}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.canManage && row.role && !row.delegatedFromId && row.state === 'active' && <form className="flex flex-wrap gap-2"
            onSubmit={event => {
              event.preventDefault()
              const roleId = new FormData(event.currentTarget).get('roleId')
              if (roleId) void save({ action: 'replaceRole', id: row.id, roleId })
            }}>
            <select className={control} aria-label="نقش جایگزین" name="roleId" required defaultValue="">
              <option value="" disabled>انتخاب نقش جایگزین</option>
              {data.roles.filter(r => !r.retiredAt && r.id !== row.role?.id).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <Button size="sm" disabled={busy}>تغییر نقش</Button>
          </form>}
          {row.canDelegate && <Button size="sm" variant="outline" onClick={() => setSourceId(row.id)}>تفویض</Button>}
          {row.canRevoke && <Button size="sm" variant="outline" disabled={busy}
            onClick={() => { if (window.confirm('این تخصیص لغو شود؟')) void save({ action: 'revoke', id: row.id }) }}>لغو تخصیص</Button>}
        </div>
      </li>)}</ul>
      <div className="flex gap-2">
        {offset > 0 && <Button size="sm" variant="outline" onClick={() => setOffset(offset - 100)}>قبلی</Button>}
        {next != null && <Button size="sm" variant="outline" onClick={() => setOffset(next)}>بعدی</Button>}
      </div>
    </CardContent></Card>}
  </main>
}
