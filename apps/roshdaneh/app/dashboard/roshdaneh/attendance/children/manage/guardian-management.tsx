'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, CardContent, Input } from '@atlas/ui'
import { governanceNavigationKey } from '@/components/roshdaneh/governance-navigation'
import { useReauthRequest } from '@/app/reauth-provider'
import type { GuardianCapability } from '@/lib/governance/guardian'
import { readJson } from '../../lists/list-settings'

const path = '/api/governance/guardian-links'
const labels: Record<GuardianCapability, string> = {
  ATTENDANCE: 'سوابق حضور', SUMMARY: 'خلاصهٔ حضور', SCHEDULE: 'برنامهٔ پیش رو',
  REPORTS: 'گزارش ماهانه', ANNOUNCEMENTS: 'اطلاعیه‌ها', NOTIFICATIONS: 'اعلان حضور',
}
const historyLabels: Record<string, string> = {
  GUARDIAN_LINK_PROPOSE: 'ثبت درخواست', GUARDIAN_LINK_APPROVE: 'تأیید پیوند',
  GUARDIAN_LINK_PERMISSIONS: 'تغییر مجوزها', GUARDIAN_LINK_REVOKE: 'لغو پیوند', GUARDIAN_LINK_ANNOUNCE: 'ثبت اطلاعیه',
}
type LinkRow = {
  id: string; guardian: { name: string }; child: { name: string }; expiresAt: string | null; expired: boolean
  approvedAt: string | null; revokedAt: string | null; verificationRef: string | null; permissions: GuardianCapability[]
}
type Change = (method: 'POST' | 'PATCH', data: object) => Promise<boolean>
const formatDate = (date: string) => new Date(date).toLocaleString('fa-IR', { timeZone: 'Asia/Tehran' })
const asLocalInput = (date: string) => {
  const local = new Date(date)
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset())
  return local.toISOString().slice(0, 16)
}

function Permissions({ value, onChange }: { value: GuardianCapability[]; onChange: (value: GuardianCapability[]) => void }) {
  return <fieldset className="flex flex-wrap gap-3 text-sm">
    <legend className="mb-1 font-medium">مجوزها</legend>
    {(Object.keys(labels) as GuardianCapability[]).map((capability) => (
      <label key={capability} className="flex items-center gap-1">
        <input type="checkbox" checked={value.includes(capability)}
          onChange={(event) => onChange(event.target.checked ? [...value, capability] : value.filter((item) => item !== capability))} />
        {labels[capability]}
      </label>
    ))}
  </fieldset>
}

function Proposal({ send, busy }: { send: Change; busy: boolean }) {
  const [permissions, setPermissions] = useState<GuardianCapability[]>([])
  return <form className="space-y-3" onSubmit={async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const expiry = String(values.get('expires') || '')
    if (await send('POST', { guardian: values.get('guardian'), child: values.get('child'), permissions, expiresAt: expiry ? new Date(expiry).toISOString() : null })) {
      form.reset()
      setPermissions([])
    }
  }}>
    <h2 className="font-bold">ثبت درخواست پیوند</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">حساب سرپرست<Input name="guardian" placeholder="شماره، ایمیل یا شناسهٔ حساب" maxLength={200} required /></label>
      <label className="text-sm">حساب فرزند<Input name="child" placeholder="شماره، ایمیل یا شناسهٔ حساب" maxLength={200} required /></label>
    </div>
    <Permissions value={permissions} onChange={setPermissions} />
    <label className="block max-w-xs text-sm">انقضا (اختیاری)<Input name="expires" type="datetime-local" /></label>
    <Button size="sm" disabled={busy || !permissions.length}>ثبت درخواست</Button>
  </form>
}

function History({ id }: { id: string }) {
  const [offset, setOffset] = useState(0)
  const result = useQuery({ queryKey: ['guardian-management', 'history', id, offset], gcTime: 0,
    queryFn: ({ signal }) => fetch(`${path}?id=${encodeURIComponent(id)}&offset=${offset}`, { signal, cache: 'no-store' }).then(readJson<{
      nextOffset: number | null; history: { id: string; action: string; actorId: string; createdAt: string }[]
    }>) })
  return <section className="space-y-2 border-t pt-3">
    <h4 className="font-semibold">تاریخچهٔ تغییرات</h4>
    {result.isFetching && <p role="status" className="text-sm text-muted-foreground">در حال دریافت تاریخچه…</p>}
    {result.error && <p role="alert" className="text-sm text-destructive">{result.error.message}</p>}
    {result.data && <ul className="space-y-1 text-sm">{result.data.history.map((item) => (
      <li key={item.id} className="break-all">{historyLabels[item.action] ?? item.action} · {formatDate(item.createdAt)} · <bdi>{item.actorId}</bdi></li>
    ))}</ul>}
    <div className="flex gap-2">
      {offset > 0 && <Button size="sm" variant="outline" onClick={() => setOffset(offset - 50)}>قبلی</Button>}
      {result.data?.nextOffset != null && <Button size="sm" variant="outline" onClick={() => setOffset(result.data!.nextOffset!)}>بعدی</Button>}
    </div>
  </section>
}

function LinkSettings({ link, send, busy }: { link: LinkRow; send: Change; busy: boolean }) {
  const [permissions, setPermissions] = useState(link.permissions)
  const [history, setHistory] = useState(false)
  const { expired } = link
  const active = Boolean(link.approvedAt && !link.revokedAt && !expired)
  const pending = !link.approvedAt && !link.revokedAt && !expired
  const state = link.revokedAt ? 'لغوشده' : expired ? 'منقضی' : pending ? 'در انتظار تأیید' : 'تأییدشده'
  const mutate = (data: object) => send('PATCH', { id: link.id, ...data })
  return <Card><CardContent className="space-y-3 p-4">
    <h3 className="font-semibold">{link.guardian.name} / {link.child.name}</h3>
    <p className="text-sm text-muted-foreground">{state}{link.expiresAt && ` · انقضا ${formatDate(link.expiresAt)}`}</p>
    {link.verificationRef && <p className="break-words text-sm">مرجع بررسی <bdi>{link.verificationRef}</bdi></p>}
    {pending && <form className="space-y-2" onSubmit={(event) => {
      event.preventDefault()
      void mutate({ action: 'approve', verificationRef: new FormData(event.currentTarget).get('reference') })
    }}>
      <p className="text-sm">پس از بررسی هویت و مدرک سرپرستی، شناسهٔ پرونده یا مرجع بررسی را ثبت کنید.</p>
      <label className="block max-w-sm text-sm">مرجع بررسی<Input name="reference" minLength={3} maxLength={120} required /></label>
      <Button size="sm" disabled={busy}>تأیید پیوند</Button>
    </form>}
    {active && <form className="space-y-2" onSubmit={(event) => {
      event.preventDefault()
      const expiry = String(new FormData(event.currentTarget).get('expires') || '')
      void mutate({ action: 'permissions', permissions, expiresAt: expiry ? new Date(expiry).toISOString() : null })
    }}>
      <Permissions value={permissions} onChange={setPermissions} />
      <label className="block max-w-xs text-sm">انقضا (اختیاری)<Input name="expires" type="datetime-local" defaultValue={link.expiresAt ? asLocalInput(link.expiresAt) : ''} /></label>
      <Button size="sm" variant="outline" disabled={busy || !permissions.length}>ذخیرهٔ مجوزها</Button>
    </form>}
    {active && link.permissions.includes('ANNOUNCEMENTS') && <details className="space-y-2 border-t pt-3">
      <summary className="cursor-pointer text-sm font-medium">ثبت اطلاعیه برای فرزند</summary>
      <form className="space-y-2" onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const values = new FormData(form)
        if (await mutate({ action: 'announce', title: values.get('title'), body: values.get('body') })) form.reset()
      }}>
        <label className="block text-sm">عنوان<Input name="title" maxLength={120} required /></label>
        <label className="block text-sm">متن اطلاعیه<textarea name="body" rows={3} maxLength={1000} required className="block w-full rounded-md border bg-background p-2" /></label>
        <Button size="sm" disabled={busy}>ثبت اطلاعیه</Button>
      </form>
    </details>}
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" aria-expanded={history} onClick={() => setHistory(!history)}>{history ? 'بستن تاریخچه' : 'تاریخچه'}</Button>
      {!link.revokedAt && <Button size="sm" variant="destructive" disabled={busy}
        onClick={() => { if (window.confirm('این پیوند همین حالا لغو شود؟')) void mutate({ action: 'revoke' }) }}>لغو پیوند</Button>}
    </div>
    {history && <History id={link.id} />}
  </CardContent></Card>
}

export default function GuardianManagement() {
  const [offset, setOffset] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const privilegedRequest = useReauthRequest()
  const cache = useQueryClient()
  const directory = useQuery({ queryKey: ['guardian-management', 'directory', offset], gcTime: 0, retry: false,
    queryFn: ({ signal }) => fetch(`${path}?offset=${offset}`, { signal, cache: 'no-store' }).then(readJson<{ links: LinkRow[]; nextOffset: number | null }>) })
  const send: Change = async (method, data) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await readJson(await privilegedRequest(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }))
      if (method === 'POST') setOffset(0)
      await cache.invalidateQueries({ queryKey: ['guardian-management'] })
      await cache.invalidateQueries({ queryKey: governanceNavigationKey })
      setNotice('تغییر ثبت شد.')
      return true
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'ثبت تغییر انجام نشد.')
      return false
    } finally { setBusy(false) }
  }
  const next = directory.data?.nextOffset
  return <main className="mx-auto max-w-4xl space-y-4 p-4 md:p-6" dir="rtl">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-xl font-black">مدیریت پیوندهای سرپرستی</h1>
      <Link href="/dashboard/roshdaneh/attendance/children" className="text-sm text-primary underline">داشبورد سرپرست</Link>
    </header>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
    {directory.error ? <p role="alert" className="text-sm text-destructive">{directory.error.message}</p> : directory.isPending
      ? <p role="status" className="text-sm text-muted-foreground">در حال دریافت پیوندها…</p>
      : <>
        <Card><CardContent className="p-4"><Proposal busy={busy} send={send} /></CardContent></Card>
        {!directory.data?.links.length && <p className="text-sm text-muted-foreground">پیوندی ثبت نشده است.</p>}
        {directory.data?.links.map((link) => <LinkSettings key={link.id} link={link} send={send} busy={busy} />)}
        <div className="flex gap-2">
          {offset > 0 && <Button size="sm" variant="outline" onClick={() => setOffset(offset - 50)}>قبلی</Button>}
          {next != null && <Button size="sm" variant="outline" onClick={() => setOffset(next)}>بعدی</Button>}
        </div>
      </>}
  </main>
}
