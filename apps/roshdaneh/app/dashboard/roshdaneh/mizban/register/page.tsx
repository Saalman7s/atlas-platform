'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ClipboardList, ChevronLeft, CheckCircle } from 'lucide-react'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const submit = () => {
    if (!name.trim() || !phone.trim()) return
    setSubmitted(true)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">ثبت‌نام عمومی</h1>
      </div>

      {submitted ? (
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
            <p className="font-bold">ثبت‌نام با موفقیت انجام شد</p>
            <p className="text-sm text-muted-foreground">اطلاعات شما ثبت شد و پس از بررسی اطلاع‌رسانی می‌شود.</p>
            <Button variant="secondary" onClick={() => setSubmitted(false)}>
              ثبت‌نام جدید
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">نام و نام خانوادگی</label>
              <input
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">شماره تماس</label>
              <input
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={submit}>
              ثبت‌نام
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
