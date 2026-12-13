'use client'

import { useState, type FormEvent } from 'react'
import { Button, Label } from '@atlas/ui'

type Subdivision = { id: string; name: string }
const selectClass = 'h-9 w-full rounded-md border bg-background px-2 text-sm'

export function MemberPlacements({ clubId, membershipId, subdivisions, current: initialPlacements }: {
  clubId: string; membershipId: string; subdivisions: Subdivision[]; current: Subdivision[]
}) {
  const [current, setCurrent] = useState(initialPlacements)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null)
  const assigned = new Set(current.map(({ id }) => id))
  const available = subdivisions.filter(({ id }) => !assigned.has(id))

  async function save(subdivisionId: string, method: 'POST' | 'DELETE', fromSubdivisionId?: string) {
    setBusy(true)
    setFeedback(null)
    try {
      const response = await fetch(`/api/organizations/clubs/${encodeURIComponent(clubId)}/subdivisions/memberships`, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ membershipId, subdivisionId, fromSubdivisionId }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error || 'تغییر تخصیص ذخیره نشد.')
      }
      setCurrent((previous) => {
        const retained = previous.filter(({ id }) => id !== subdivisionId && id !== fromSubdivisionId)
        const destination = subdivisions.find(({ id }) => id === subdivisionId)
        return method === 'POST' && destination ? [...retained, destination] : retained
      })
      setFeedback({ message: 'تخصیص به‌روز شد.', error: false })
    } catch (error) {
      setFeedback({ message: error instanceof Error ? error.message : 'تغییر تخصیص ذخیره نشد.', error: true })
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const destination = String(form.get('destination') || '')
    if (destination) void save(destination, 'POST', String(form.get('source') || '') || undefined)
  }

  return <div className="space-y-3">
    {current.length ? <ul className="flex flex-wrap gap-2" aria-label="تخصیص‌های جاری">
      {current.map((node) => <li key={node.id} className="flex items-center gap-2 rounded-md border px-2 py-1 text-sm">
        <span className="break-words">{node.name}</span>
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void save(node.id, 'DELETE')} aria-label={`لغو تخصیص به ${node.name}`}>لغو تخصیص</Button>
      </li>)}
    </ul> : <p className="text-sm text-muted-foreground">هنوز به بخشی تخصیص نیافته است.</p>}
    {available.length > 0 && <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      {current.length > 0 && <div className="min-w-32 space-y-1">
        <Label htmlFor={`placement-source-${membershipId}`}>نوع تغییر</Label>
        <select id={`placement-source-${membershipId}`} className={selectClass} name="source" disabled={busy}>
          <option value="">تخصیص جدید</option>
          {current.map((node) => <option value={node.id} key={node.id}>انتقال از {node.name}</option>)}
        </select>
      </div>}
      <div className="min-w-32 space-y-1">
        <Label htmlFor={`placement-destination-${membershipId}`}>بخش مقصد</Label>
        <select id={`placement-destination-${membershipId}`} name="destination" className={selectClass} required disabled={busy} defaultValue="">
          <option value="" disabled>انتخاب بخش</option>
          {available.map((node) => <option value={node.id} key={node.id}>{node.name}</option>)}
        </select>
      </div>
      <Button size="sm" disabled={busy}>{busy ? 'در حال ذخیره…' : 'ذخیرهٔ تخصیص'}</Button>
    </form>}
    {feedback && <p role={feedback.error ? 'alert' : 'status'} className={`text-sm ${feedback.error ? 'text-destructive' : 'text-muted-foreground'}`}>{feedback.message}</p>}
  </div>
}
