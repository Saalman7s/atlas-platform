'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PortalLoginPage() {
  const [step, setStep] = useState<'mobile' | 'code'>('mobile')
  const [mobile, setMobile] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function sendOTP(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'خطا'); setLoading(false); return }
    setStep('code')
    setLoading(false)
  }

  async function verifyOTP(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile, code }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'خطا'); setLoading(false); return }
    router.push('/portal/payslips')
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-sm p-8 rounded-2xl shadow-lg bg-card border border-border">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-3">
            <span className="text-primary-foreground font-bold text-xl">ف</span>
          </div>
          <h1 className="text-xl font-bold">پرتال پرسنل</h1>
          <p className="text-sm text-muted-foreground">مشاهده فیش حقوقی</p>
        </div>
        {error && (
          <div className="mb-4 p-3 rounded bg-destructive/10 text-destructive text-sm text-center">{error}</div>
        )}
        {step === 'mobile' ? (
          <form onSubmit={sendOTP} className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium">شماره موبایل</label>
              <input
                type="tel"
                className="input input-bordered w-full mt-1"
                placeholder="09xxxxxxxxx"
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? '...' : 'ارسال کد'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOTP} className="flex flex-col gap-4">
            <p className="text-sm text-center text-muted-foreground">کد ارسال‌شده به {mobile} را وارد کنید</p>
            <input
              type="text"
              className="input input-bordered w-full text-center text-2xl tracking-widest"
              maxLength={6}
              placeholder="------"
              value={code}
              onChange={e => setCode(e.target.value)}
              required
            />
            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? '...' : 'ورود'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep('mobile')}>
              تغییر شماره
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
