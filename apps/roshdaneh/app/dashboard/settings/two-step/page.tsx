'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ChevronLeft, Shield, CheckCircle, Loader2 } from 'lucide-react'

export default function TwoStepPage() {
  const [enabled, setEnabled] = useState(false)
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const sendCode = async () => {
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error ?? 'خطا')
      setSent(true)
      setMessage('کد ارسال شد')
    } catch (e: any) {
      setMessage(e.message)
    } finally {
      setLoading(false)
    }
  }

  const verify = async () => {
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error ?? 'خطا')
      setEnabled(true)
      setMessage('احراز هویت دومرحله‌ای فعال شد')
    } catch (e: any) {
      setMessage(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/settings" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">احراز هویت دومرحله‌ای</h1>
        <Shield className="h-5 w-5 text-primary" />
      </div>

      <Card><CardContent className="p-4 space-y-3">
        <p className="text-sm text-muted-foreground">برای امنیت بیشتر، ورود با کد یکبار مصرف به موبایل شما ارسال می‌شود.</p>
        {enabled ? (
          <div className="flex items-center gap-2 text-emerald-500">
            <CheckCircle className="h-5 w-5" />
            <span className="font-bold">فعال</span>
          </div>
        ) : (
          <>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="شماره موبایل" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            {!sent ? (
              <Button onClick={sendCode} disabled={loading || !phone}>
                {loading && <Loader2 className="h-4 w-4 ml-1 animate-spin" />} ارسال کد
              </Button>
            ) : (
              <>
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="کد تأیید" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
                <Button onClick={verify} disabled={loading || !code}>
                  {loading && <Loader2 className="h-4 w-4 ml-1 animate-spin" />} تأیید و فعال‌سازی
                </Button>
              </>
            )}
          </>
        )}
        {message && <p className="text-sm text-muted-foreground">{message}</p>}
      </CardContent></Card>
    </div>
  )
}
