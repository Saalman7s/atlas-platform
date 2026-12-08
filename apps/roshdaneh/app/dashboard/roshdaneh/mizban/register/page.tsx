'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ClipboardList, ChevronLeft, UserPlus, CheckCircle } from 'lucide-react'

interface Registration {
  id: string
  name: string
  phone: string
  email: string
  event: string
  status: 'pending' | 'approved' | 'rejected'
  date: string
}

const initialRegs: Registration[] = [
  { id: '1', name: 'علی رضایی', phone: '09121234567', email: 'ali@example.com', event: 'اعتکاف رمضان', status: 'pending', date: '۱۶ تیر' },
  { id: '2', name: 'فاطمه محمدی', phone: '09129876543', email: 'fatemeh@example.com', event: 'اردوی تربیتی', status: 'approved', date: '۱۵ تیر' },
  { id: '3', name: 'حسین کریمی', phone: '09121112233', email: 'hossein@example.com', event: 'اعتکاف رمضان', status: 'pending', date: '۱۴ تیر' },
]

export default function RegisterPage() {
  const [regs, setRegs] = useState(initialRegs)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', event: 'اعتکاف رمضان' })
  const [submitted, setSubmitted] = useState(false)

  const approve = (id: string) => {
    setRegs((r) => r.map((x) => (x.id === id ? { ...x, status: 'approved' } : x)))
  }

  const reject = (id: string) => {
    setRegs((r) => r.map((x) => (x.id === id ? { ...x, status: 'rejected' } : x)))
  }

  const submit = () => {
    if (!form.name.trim() || !form.phone.trim()) return
    setRegs((r) => [
      { id: Date.now().toString(), name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), event: form.event, status: 'pending', date: 'امروز' },
      ...r,
    ])
    setForm({ name: '', phone: '', email: '', event: 'اعتکاف رمضان' })
    setShowForm(false)
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 3000)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">ثبت‌نام عمومی</h1>
      </div>

      {submitted && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 text-emerald-500 text-sm">
          <CheckCircle className="h-4 w-4" /> ثبت‌نام شما با موفقیت ارسال شد.
        </div>
      )}

      {/* Public Form */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-bold flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            فرم ثبت‌نام
          </h3>
          {showForm ? (
            <>
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام و نام خانوادگی *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره تماس *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="ایمیل" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <select className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" value={form.event} onChange={(e) => setForm({ ...form, event: e.target.value })}>
                <option>اعتکاف رمضان</option>
                <option>اردوی تربیتی</option>
                <option>کلاس قرآن</option>
              </select>
              <div className="flex gap-2">
                <Button size="sm" onClick={submit} disabled={!form.name.trim() || !form.phone.trim()}>ارسال</Button>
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

      {/* Admin List */}
      <h3 className="font-bold px-1">ثبت‌نام‌های اخیر</h3>
      <div className="space-y-2">
        {regs.map((r) => (
          <Card key={r.id} className={r.status === 'rejected' ? 'opacity-60' : ''}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500 text-sm font-bold">
                  {r.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.phone} • {r.event} • {r.date}
                  </p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                  r.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500' :
                  r.status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                  'bg-amber-500/10 text-amber-500'
                }`}>
                  {r.status === 'approved' ? 'تأیید شده' : r.status === 'rejected' ? 'رد شده' : 'در انتظار'}
                </span>
              </div>
              {r.status === 'pending' && (
                <div className="flex gap-2 pt-2 border-t border-border/50">
                  <Button size="sm" onClick={() => approve(r.id)}>
                    <CheckCircle className="h-4 w-4 ml-1" /> تأیید
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => reject(r.id)}>
                    رد
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
