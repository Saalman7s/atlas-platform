// Source: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/authentication/classic/sign-in.html
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keen-icon'

export default function PortalLoginPage() {
  const [step, setStep] = useState<'mobile' | 'code'>('mobile')
  const [nationalCode, setNationalCode] = useState('')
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
      body: JSON.stringify({ nationalCode }),
    })
    
    const data = await res.json()
    
    if (!res.ok) {
      setError(data.error || 'خطا در ارسال کد')
      setLoading(false)
      return
    }
    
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
      body: JSON.stringify({ nationalCode, code }),
    })
    
    const data = await res.json()
    
    if (!res.ok) {
      setError(data.error || 'کد تأیید نامعتبر است')
      setLoading(false)
      return
    }
    
    router.push('/portal/payslips')
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-center bg-no-repeat bg-cover" 
         style={{ backgroundImage: 'url(/assets/media/images/2600x1200/bg-10.png)' }}>
      <Card className="max-w-[370px] w-full">
        <div className="flex flex-col gap-5 p-10">
          {/* Header */}
          <div className="text-center mb-2.5">
            <div className="flex items-center justify-center mb-5">
              <div className="flex items-center justify-center size-16 rounded-xl bg-primary">
                <KeenIcon icon="profile-circle" className="text-3xl text-primary-foreground" />
              </div>
            </div>
            <h3 className="text-lg font-medium text-mono leading-none mb-2.5">
              پرتال پرسنل
            </h3>
            <div className="text-sm text-secondary-foreground">
              مشاهده فیش‌های حقوقی
            </div>
          </div>

          {/* Mobile Step */}
          {step === 'mobile' && (
            <form onSubmit={sendOTP} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <label className="form-label font-normal text-mono">
                  کد ملی
                </label>
                <Input
                  type="text"
                  placeholder="کد ملی 10 رقمی"
                  value={nationalCode}
                  onChange={(e) => setNationalCode(e.target.value)}
                  disabled={loading}
                  className="text-left"
                  dir="ltr"
                />
              </div>

              {error && (
                <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                  {error}
                </div>
              )}

              <Button 
                type="submit" 
                variant="primary" 
                className="w-full justify-center"
                disabled={loading || !nationalCode || nationalCode.length !== 10}
              >
                {loading ? 'در حال ارسال...' : 'دریافت کد تأیید'}
              </Button>
            </form>
          )}

          {/* Code Step */}
          {step === 'code' && (
            <form onSubmit={verifyOTP} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <label className="form-label font-normal text-mono">
                  کد تأیید
                </label>
                <Input
                  type="text"
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={loading}
                  maxLength={6}
                  className="text-center text-2xl tracking-widest"
                  dir="ltr"
                />
                <div className="text-xs text-muted-foreground mt-1">
                  کد تأیید به شماره موبایل ثبت‌شده ارسال شد
                </div>
              </div>

              {error && (
                <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <Button 
                  type="submit" 
                  variant="primary" 
                  className="w-full justify-center"
                  disabled={loading || code.length !== 6}
                >
                  {loading ? 'در حال بررسی...' : 'تأیید و ورود'}
                </Button>
                
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-center"
                  onClick={() => {
                    setStep('mobile')
                    setCode('')
                    setError('')
                  }}
                  disabled={loading}
                >
                  تغییر کد ملی
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>
    </div>
  )
}
