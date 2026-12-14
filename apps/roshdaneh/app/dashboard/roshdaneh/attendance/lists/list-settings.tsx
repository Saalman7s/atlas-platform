'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Input } from '@atlas/ui'
import { useDebounce } from '@/hooks/use-debounce'

export const listApi = '/api/attendance/lists'
export const control = 'h-10 rounded-md border bg-background px-2 text-sm'

export async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error ?? 'دریافت اطلاعات انجام نشد.')
  return data as T
}

type Source = { id: string; name: string; type: 'USER' | 'CLUB' | 'GROUP'; club?: string }
type Rule = { id: string; sourceName: string; sourceType: Source['type']; effect: 'INCLUDE' | 'EXCLUDE'; mode: 'STATIC' | 'DYNAMIC' }
type Supervisor = { userId: string; name: string | null; access: 'VIEW' | 'EDIT' | 'EXPORT' | 'MANAGE'; expiresAt: string | null }
export type Status = { code: string; label: string; active: boolean }
type Mutation = (body: object) => Promise<boolean>
const accessNames = { VIEW: 'مشاهده', EDIT: 'ثبت و اصلاح', EXPORT: 'مشاهده و خروجی', MANAGE: 'مدیریت' }
const sourceNames = { USER: 'عضو', CLUB: 'باشگاه', GROUP: 'بخش یا گروه' }

function RosterSettings({ rules, save, busy }: { rules: Rule[]; save: Mutation; busy: boolean }) {
  const [query, setQuery] = useState('')
  const [source, setSource] = useState<Source | null>(null)
  const [effect, setEffect] = useState<Rule['effect']>('INCLUDE')
  const [mode, setMode] = useState<Rule['mode']>('DYNAMIC')
  const term = useDebounce(query.trim())
  const search = useQuery({
    queryKey: ['attendance-list-sources', term], enabled: term.length >= 2 && !source,
    queryFn: ({ signal }) => fetch(`${listApi}/sources?q=${encodeURIComponent(term)}`, { signal }).then(readJson<{ sources: Source[] }>),
  })
  return <section className="space-y-3" aria-label="عضویت فهرست">
    <h3 className="font-semibold">قواعد عضویت</h3>
    <ul className="space-y-2">{rules.map((rule) => <li key={rule.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
      <span>{rule.sourceName} ({sourceNames[rule.sourceType]}، {rule.effect === 'INCLUDE' ? 'افزودن' : 'استثنا'}، {rule.mode === 'STATIC' ? 'ثابت' : 'پویا'})</span>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void save({ action: 'revokeRule', id: rule.id })}>لغو قاعده</Button>
    </li>)}</ul>
    <label className="block text-sm">جست‌وجوی عضو، باشگاه یا گروه
      <Input value={query} onChange={(event) => { setSource(null); setQuery(event.target.value) }} placeholder="نام، شماره یا ایمیل عضو" />
    </label>
    {search.error && <p role="alert" className="text-sm text-destructive">{search.error.message}</p>}
    {!source && term.length >= 2 && search.data?.sources.length === 0 && <p className="text-sm text-muted-foreground">نتیجه‌ای پیدا نشد.</p>}
    {!source && search.data?.sources.map((item) => <button key={`${item.type}-${item.id}`} type="button" className="block rounded-md border px-3 py-1 text-start text-sm"
      onClick={() => setSource(item)}>{item.name} ({sourceNames[item.type]}{item.club ? `، ${item.club}` : ''})</button>)}
    {source && <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
      event.preventDefault()
      if (await save({ action: 'addRule', sourceId: source.id, sourceType: source.type, effect, mode: source.type === 'USER' ? 'STATIC' : mode })) {
        setSource(null)
        setQuery('')
      }
    }}>
      <span className="self-center text-sm font-medium">{source.name}</span>
      <label className="grid text-sm">قاعده<select className={control} value={effect} onChange={(event) => setEffect(event.target.value as Rule['effect'])}>
        <option value="INCLUDE">افزودن</option><option value="EXCLUDE">استثنا</option>
      </select></label>
      {source.type !== 'USER' && <label className="grid text-sm">شیوهٔ عضویت<select className={control} value={mode} onChange={(event) => setMode(event.target.value as Rule['mode'])}>
        <option value="DYNAMIC">پویا در هر جلسه</option><option value="STATIC">ثابت از اعضای فعلی</option>
      </select></label>}
      <Button type="submit" disabled={busy}>ثبت قاعده</Button>
    </form>}
  </section>
}

function StatusForm({ existing, save, busy }: { existing?: Status; save: Mutation; busy: boolean }) {
  const [code, setCode] = useState(existing?.code ?? '')
  const [label, setLabel] = useState(existing?.label ?? '')
  return <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
    event.preventDefault()
    if (await save({ action: 'setStatus', status: { code, label, active: existing?.active ?? true } }) && !existing) { setCode(''); setLabel('') }
  }}>
    {!existing && <label className="grid text-sm">کد انگلیسی<input className={control} dir="ltr" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} pattern="[A-Z][A-Z0-9_]{0,31}" required /></label>}
    <label className="grid text-sm">{existing ? `عنوان ${existing.code}` : 'عنوان وضعیت تازه'}<Input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={60} required /></label>
    <Button size="sm" type="submit" disabled={busy}>{existing ? 'ذخیرهٔ عنوان' : 'افزودن وضعیت'}</Button>
    {existing && <Button size="sm" type="button" variant="outline" disabled={busy} onClick={() => void save({ action: 'setStatus', status: { ...existing, active: !existing.active } })}>
      {existing.active ? 'غیرفعال‌کردن' : 'فعال‌کردن'}
    </Button>}
  </form>
}

export function ListSettings({ rules, supervisors, statuses, canConfigureRoster, canAssign, archived, ownId, save, busy }: {
  rules: Rule[]; supervisors: Supervisor[]; statuses: Status[]; canConfigureRoster: boolean; canAssign: boolean; archived: boolean; ownId: string; save: Mutation; busy: boolean
}) {
  const [contact, setContact] = useState('')
  const [access, setAccess] = useState<Supervisor['access']>('VIEW')
  const [expires, setExpires] = useState('')
  return <details className="space-y-5 rounded-xl border p-4">
    <summary className="cursor-pointer font-semibold">تنظیمات فهرست</summary>
    {canConfigureRoster && !archived && <RosterSettings rules={rules} save={save} busy={busy} />}
    <section className="space-y-3" aria-label="ناظران فهرست">
      <h3 className="font-semibold">ناظران</h3>
      <ul className="space-y-2">{supervisors.map((person) => <li key={person.userId} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
        <span>{person.name ?? person.userId} · {accessNames[person.access]}{person.expiresAt ? ` · تا ${new Date(person.expiresAt).toLocaleString('fa-IR')}` : ''}</span>
        {canAssign && person.userId !== ownId && <Button size="sm" variant="outline" disabled={busy} onClick={() => void save({ action: 'revokeSupervisor', userId: person.userId })}>لغو دسترسی</Button>}
      </li>)}</ul>
      {canAssign && <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
        event.preventDefault()
        if (await save({ action: 'setSupervisor', contact, access, expiresAt: expires ? new Date(expires).toISOString() : null })) { setContact(''); setExpires('') }
      }}>
        <label className="grid text-sm">شماره، ایمیل یا شناسهٔ ناظر<Input required dir="ltr" value={contact} onChange={(event) => setContact(event.target.value)} /></label>
        <label className="grid text-sm">مجوز<select className={control} value={access} onChange={(event) => setAccess(event.target.value as Supervisor['access'])}>
          {Object.entries(accessNames).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select></label>
        <label className="grid text-sm">انقضا (اختیاری)<input className={control} type="datetime-local" value={expires} onChange={(event) => setExpires(event.target.value)} /></label>
        <Button type="submit" disabled={busy}>ثبت مجوز</Button>
      </form>}
    </section>
    {!archived && <section className="space-y-3" aria-label="وضعیت‌های حضور">
      <h3 className="font-semibold">وضعیت‌های حضور</h3>
      {statuses.map((status) => <StatusForm key={`${status.code}-${status.label}-${status.active}`} existing={status} save={save} busy={busy} />)}
      <StatusForm save={save} busy={busy} />
    </section>}
  </details>
}
