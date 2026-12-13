'use client'

import { useState, type FormEvent } from 'react'
import { Button, Input, Label } from '@atlas/ui'

const kindLabels = { DEPARTMENT: 'بخش', SUB_CLUB: 'زیرباشگاه', TEAM: 'تیم', GROUP: 'گروه', PROGRAM: 'برنامه' } as const
export type ClubSubdivision = { id: string; name: string; kind: keyof typeof kindLabels; parentId: string | null }

export function ClubSubdivisionTree({ clubId, nodes: initialNodes, canManage }: { clubId: string; nodes: ClubSubdivision[]; canManage: boolean }) {
  const [nodes, setNodes] = useState(initialNodes)
  const [editing, setEditing] = useState<ClubSubdivision | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const children = new Map<string | null, ClubSubdivision[]>()
  for (const node of nodes) {
    const group = children.get(node.parentId)
    if (group) group.push(node)
    else children.set(node.parentId, [node])
  }

  function renderBranch(parentId: string | null) {
    const branch = children.get(parentId)
    if (!branch?.length) return null
    return <ul className={parentId ? 'ms-3 mt-2 space-y-2 border-s ps-3' : 'space-y-2'}>
      {branch.map((node) => <li key={node.id}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
          <div className="min-w-0 break-words"><span className="font-medium">{node.name}</span> <span className="text-sm text-muted-foreground">{kindLabels[node.kind]}</span></div>
          {canManage && <Button size="sm" variant="outline" onClick={() => { setEditing(node); setMessage(null) }} aria-label={`ویرایش ${node.name}`}>ویرایش</Button>}
        </div>
        {renderBranch(node.id)}
      </li>)}
    </ul>
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/organizations/clubs/${encodeURIComponent(clubId)}/subdivisions`, {
        method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...(editing ? { id: editing.id } : {}), name: data.get('name'), kind: data.get('kind'), parentId: data.get('parentId') || null }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error || 'ذخیرهٔ بخش انجام نشد.')
      }
      const { subdivision } = await response.json() as { subdivision: ClubSubdivision }
      setNodes((current) => [...current.filter((node) => node.id !== subdivision.id), subdivision]
        .sort((first, second) => first.name.localeCompare(second.name, 'fa') || first.id.localeCompare(second.id)))
      form.reset()
      setEditing(null)
      setMessage({ text: 'بخش ذخیره شد.', error: false })
    } catch (issue) {
      setMessage({ text: issue instanceof Error ? issue.message : 'ذخیرهٔ بخش انجام نشد.', error: true })
    } finally {
      setBusy(false)
    }
  }

  return <section className="space-y-4 rounded-2xl border bg-background p-5" aria-labelledby="club-tree-title">
    <h2 id="club-tree-title" className="text-base font-bold">ساختار باشگاه</h2>
    {nodes.length ? renderBranch(null) : <p className="text-sm text-muted-foreground">هنوز بخشی ثبت نشده است.</p>}
    {canManage && <form key={editing?.id ?? 'new'} onSubmit={save} className="space-y-3 rounded-lg border p-3">
      <h3 className="font-medium">{editing ? `ویرایش ${editing.name}` : 'افزودن بخش'}</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1"><Label htmlFor="subdivision-name">نام بخش</Label><Input id="subdivision-name" name="name" required minLength={2} maxLength={100} defaultValue={editing?.name} /></div>
        <div className="space-y-1"><Label htmlFor="subdivision-kind">نوع</Label><select id="subdivision-kind" name="kind" defaultValue={editing?.kind ?? 'DEPARTMENT'} className="block h-9 w-full rounded-md border bg-background px-2 text-sm">{Object.entries(kindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="subdivision-parent">زیرمجموعهٔ</Label><select id="subdivision-parent" name="parentId" defaultValue={editing?.parentId ?? ''} className="block h-9 w-full rounded-md border bg-background px-2 text-sm"><option value="">باشگاه اصلی</option>{nodes.filter(({ id }) => id !== editing?.id).map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}</select></div>
      </div>
      <div className="flex gap-2"><Button size="sm" disabled={busy}>{busy ? 'در حال ذخیره…' : editing ? 'ذخیرهٔ تغییرات' : 'افزودن'}</Button>{editing && <Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)}>انصراف</Button>}</div>
    </form>}
    {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>{message.text}</p>}
  </section>
}
