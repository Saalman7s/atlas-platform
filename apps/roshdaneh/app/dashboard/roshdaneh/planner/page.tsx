'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, Input } from '@atlas/ui'
import { usePersonalList } from '@/components/activities/use-personal-list'

type Plan = { date: string; tasks: { id: string; title: string; doneAt: string | null }[] }

export default function PlannerPage() {
  const [date, setDate] = useState('')
  const [title, setTitle] = useState('')
  const { query, change } = usePersonalList<Plan>('planner', date ? '?date=' + date : '')
  const plan = query.data
  return <main className="mx-auto max-w-xl space-y-4 p-4" dir="rtl">
    <Link href="/dashboard/roshdaneh" className="text-sm text-primary">بازگشت به رشدانه+</Link>
    <h1 className="text-xl font-bold">برنامه‌ریز شخصی</h1>
    <label className="block">تاریخ برنامه<Input type="date" disabled={change.isPending} value={date || plan?.date || ''} onChange={event => setDate(event.target.value)} /></label>
    {query.isPending && <p role="status">در حال دریافت برنامه…</p>}
    {query.isError && <Button onClick={() => void query.refetch()}>دریافت دوبارهٔ برنامه</Button>}
    {change.isError && <p role="alert">{change.error.message}</p>}
    {plan && <>
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault()
        if (title.trim()) change.mutate({ action: 'add', title, date: plan.date }, { onSuccess: () => setTitle('') })
      }}>
        <Input aria-label="کار جدید" placeholder="کار جدید" maxLength={160} value={title} disabled={change.isPending} onChange={e => setTitle(e.target.value)} />
        <Button type="submit" disabled={!title.trim() || change.isPending}>افزودن</Button>
      </form>
      <p role="status">{plan.tasks.filter(t => t.doneAt).length.toLocaleString('fa-IR')} از {plan.tasks.length.toLocaleString('fa-IR')} کار انجام شده</p>
      <ul className="divide-y">{plan.tasks.map(task => <li className="flex items-center justify-between gap-3 py-3" key={task.id}>
        <label className="flex min-h-11 min-w-11 flex-1 items-center gap-3">
          <input className="size-5 shrink-0" type="checkbox" checked={!!task.doneAt} disabled={change.isPending} onChange={e => change.mutate({ action: 'set', id: task.id, done: e.target.checked })} />
          <span className={'min-w-0 [overflow-wrap:anywhere] ' + (task.doneAt ? 'line-through' : '')}>{task.title}</span>
        </label>
        <Button className="min-h-11 min-w-11 shrink-0" variant="outline" disabled={change.isPending} onClick={() => { if (window.confirm('این کار حذف شود؟')) change.mutate({ action: 'remove', id: task.id }) }}>حذف</Button>
      </li>)}</ul>
    </>}
    <Link className="block text-primary" href="/dashboard/profile/growth">مشاهدهٔ مسیر رشد</Link>
  </main>
}

