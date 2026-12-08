'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ClipboardList, ChevronLeft, UserPlus, CheckCircle } from 'lucide-react'

interface Registration { id: string; name: string; mobile?: string | null; gender: string; status: string }

export default function RegisterPage() {
  const [regs, setRegs] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ firstName: '', lastName: '', gender: 'MALE', mobile: '' })
  const [submitted, setSubmitted] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/mizban/register')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setRegs(data.pending ?? [])
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const submit = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) return
    try {
      await fetch('/api/mizban/mizban/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), gender: form.gender, mobile: form.mobile.trim() }),
      })
      setForm({ firstName: '', lastName: '', gender: 'MALE', mobile: '' })
      setShowForm(false)
      setSubmitted(true)
      setTimeout(() => setSubmitted(false), 3000)
      load()
    } catch {}
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">ثبت‌نام عمومی</h1>
      </div>

      {submitted && <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 text-emerald-500 text-sm"><CheckCircle className="h-4 w-4" /> ثبت‌نام شما با موفقیت ارسال شد.</div>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-bold flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" /> فرم ثبت‌نام
          </h3>
          {showForm ? (
            <>
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام *" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام خانوادگی *" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              <select className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="MALE">مرد</option>
                <option value="FEMALE">زن</option>
              </select>
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره تماس" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
              <div className="flex gap-2">
                <Button size="sm" onClick={submit} disabled={!form.firstName.trim() || !form.lastName.trim()}>ارسال</Button>
                <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>انصراف</Button>
              </div>
            </>
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setShowForm(true)}>
              <ClipboardList className="h-4 w-4 ml-1" /> ثبت‌نام جدید
            </Button>
          )}
        </CardContent>
      </Card>

      <h3 className="font-bold px-1">ثبت‌نام‌های اخیر</h3>
      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {!loading && (
        <div className="space-y-2">
          {regs.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500 text-sm font-bold">
                    {r.name?.charAt(0) ?? '?'}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.mobile ?? ''} • {r.status}</p>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 rounded-full bg-amber-500/10 text-amber-500">در انتظار</span>
                </div>
              </CardContent>
            </Card>
          ))}
          {regs.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">هیچ ثبت‌نامی یافت نشد.</p>}
        </div>
      )}
    </div>
  )
}