'use client'

import { useEffect, useState } from 'react'
import { Button, Checkbox, Input } from '@atlas/ui'
import { useRouter } from 'next/navigation'
import { api, errorText } from '@/lib/messaging/client'

type Directory = { clubs: { id: string; name: string }[]; channels: { id: string; title: string }[]
  users: { id: string; name: string }[]; admin: boolean }
const select = 'min-w-0 w-full rounded-lg border bg-background p-2 text-sm'
const base = '/api/conversations'

export function ManageRooms({ refresh }: { refresh: () => void }) {
  const router = useRouter()
  const [data, setData] = useState<Directory>()
  const [club, setClub] = useState('')
  const [channel, setChannel] = useState('')
  const [member, setMember] = useState('')
  const [title, setTitle] = useState('')
  const [term, setTerm] = useState('')
  const [official, setOfficial] = useState(false)
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ club, q: term })
      api<Directory>(base + '/directory?' + query).then(d => {
        if (active) { setData(d); setMember('') }
      }).catch(() => { if (active) setData(undefined) })
    }, 200)
    return () => { active = false; clearTimeout(timer) }
  }, [club, term])
  if (!data) return null

  async function update(action: 'open' | 'create' | 'add' | 'remove') {
    setBusy(true)
    setStatus('')
    try {
      let id = channel
      if (action === 'create' || !id) {
        const result = await api<{ id: string }>(base, action === 'create' ? { kind: 'CHANNEL', title, official } : { kind: 'GROUP', growthClubId: club })
        id = result.id
      }
      if (action === 'create' || action === 'open') return router.push('/dashboard/messages/chat/' + id)
      const grant = club ? { clubId: club } : { role: 'ADMIN', reauthPassword: password }
      const path = base + '/' + id + '/members'
      if (action === 'remove') await api(path + '/' + encodeURIComponent(member), grant, 'DELETE')
      else await api(path, { userId: member, ...grant })
      setStatus(action === 'add' ? 'عضویت ثبت شد.' : 'عضویت لغو شد.')
      refresh()
    } catch (e) { setStatus(errorText(e)) } finally { setBusy(false); setPassword('') }
  }

  return <details className="rounded-xl border bg-card p-3">
    <summary className="cursor-pointer text-sm font-bold">مدیریت گروه‌ها و کانال‌ها</summary>
    <div className="mt-4 grid gap-3">
      {data.admin && <div className="flex flex-wrap items-center gap-3 border-b pb-3">
        <Input className="min-w-32 flex-1" placeholder="نام کانال" aria-label="نام کانال" maxLength={100} value={title} onChange={e => setTitle(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={official} onCheckedChange={v => setOfficial(v === true)} />کانال رسمی</label>
        <Button disabled={busy || !title.trim()} onClick={() => update('create')}>ساخت کانال</Button>
      </div>}
      <select aria-label="باشگاه مبدأ" className={select} value={club} onChange={e => { setClub(e.target.value); setMember(''); setChannel(''); setPassword('') }}>
        <option value="">{data.admin ? 'تعیین مدیر کانال' : 'انتخاب باشگاه'}</option>
        {data.clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select aria-label="مقصد عضویت" className={select} value={channel} onChange={e => setChannel(e.target.value)}>
        <option value="">{club ? 'گروه همین باشگاه' : 'انتخاب کانال'}</option>
        {data.channels.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
      {club && !channel && <Button variant="outline" disabled={busy} onClick={() => update('open')}>ورود به گروه باشگاه</Button>}
      {(club || (data.admin && channel)) && <>
        <Input aria-label="جست‌وجوی عضو" placeholder="جست‌وجوی عضو" value={term} onChange={e => { setMember(''); setTerm(e.target.value) }} />
        <select className={select} aria-label="انتخاب عضو" value={member} onChange={e => setMember(e.target.value)}>
          <option value="">انتخاب عضو</option>
          {data.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        {!club && <Input type="password" autoComplete="current-password" aria-label="رمز فعلی مدیر" placeholder="رمز فعلی برای تأیید تغییر مدیر" value={password} onChange={e => setPassword(e.target.value)} />}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !member} onClick={() => update('add')}>{club ? 'افزودن عضو' : 'تعیین مدیر'}</Button>
          <Button variant="outline" disabled={busy || !member} onClick={() => update('remove')}>لغو عضویت</Button>
        </div>
      </>}
      <p role="status" className="text-sm">{status}</p>
    </div>
  </details>
}
