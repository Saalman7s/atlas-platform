// Source: apps/etebar/app/dashboard/my-shares/complete-profile/_components/mobile-change-dialog.tsx
// برای الگوی دو مرحله‌ای + InputOTP — نه apps/mizban/app/login/page.tsx (آن
// تک‌مرحله‌ای رمز عبور بود). کارت ۷ب: ورود حالا رمز عبور ⇒ کد پیامکی ⇒ سشن.
// کارت ۸ب: نشان دادن کانال کد (via) و کادر اختیاری اتصال پیام‌رسان.
'use client'

import { useState, FormEvent, useRef, useEffect } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

// پیام‌های ?reason= — کارت ۷ب یکی اضافه کرد ('idle')؛ 'mobile-changed' از
// apps/etebar آمده، همان الگوی query-param.
const REASON_MESSAGES: Record<string, string> = {
  idle: 'به دلیل عدم فعالیت از سامانه خارج شدید — دوباره وارد شوید',
  'mobile-changed': 'شماره موبایل تغییر کرد — با شماره‌ی تازه وارد شوید',
}

// پیام کانال — کارت ۸ب
const VIA_MESSAGES: Record<string, string> = {
  SAFIR: 'کد در بله فرستاده شد (پیام سفیر بله)',
  BALE_BOT: 'کد در ربات بله فرستاده شد',
  RUBIKA_BOT: 'کد در روبیکا فرستاده شد',
  SMS: 'کد با پیامک فرستاده شد',
}

// نام نمایشی پلتفرم
const PLATFORM_LABELS: Record<string, string> = {
  BALE: 'بله',
  RUBIKA: 'روبیکا',
}

type LinkItem = { platform: 'BALE' | 'RUBIKA'; deepLink: string; payload: string }

// تنظیمات polling — کارت ۸ب
const POLL_INTERVAL_MS = 3000
const POLL_MAX_MS = 10 * 60 * 1000 // ۱۰ دقیقه

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<'password' | 'otp'>('password')
  const [mobile, setMobile] = useState('')
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  // کانال ارسال کد — کارت ۸ب
  const [via, setVia] = useState<string | null>(null)
  // پیوندهای اختیاری اتصال پیام‌رسان — کارت ۸ب
  const [links, setLinks] = useState<LinkItem[]>([])
  // وضعیت linked هر payload — کارت ۸ب
  const [linkedStatus, setLinkedStatus] = useState<Record<string, boolean>>({})
  // payloadهایی که کاربر روی آن‌ها کلیک کرده — کارت ۸ب
  const [clickedPayloads, setClickedPayloads] = useState<Set<string>>(new Set())
  // مقدار اولیهٔ lazy (نه useEffect+setState) — روی سرور window نیست (''),
  // روی کلاینت همان رندر اول پیام را دارد، بی cascade رندر اضافه.
  const [notice, setNotice] = useState(() => {
    if (typeof window === 'undefined') return ''
    const reason = new URLSearchParams(window.location.search).get('reason')
    return (reason && REASON_MESSAGES[reason]) || ''
  })
  const [loading, setLoading] = useState(false)
  const lastSubmittedCode = useRef<string>('')
  // رمز عبور نگه‌داشته می‌شود فقط برای «ارسال دوباره» — به state نمی‌رود
  const passwordRef = useRef<string>('')
  // challenge به ref هم می‌رود تا polling (closure) همیشه تازه‌ترین مقدار را ببیند
  const challengeRef = useRef<string>('')
  const pollingIntervals = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map())
  const pollingTimeouts = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  // هم‌زمان‌کردن challengeRef با state
  useEffect(() => {
    challengeRef.current = challenge
  }, [challenge])

  // پاک‌کردن همه‌ی polling‌ها هنگام unmount
  useEffect(() => {
    return () => { clearAllPolling() }
  }, [])

  function clearAllPolling() {
    pollingIntervals.current.forEach(id => clearInterval(id))
    pollingTimeouts.current.forEach(id => clearTimeout(id))
    pollingIntervals.current.clear()
    pollingTimeouts.current.clear()
  }

  function stopPolling(payload: string) {
    const iv = pollingIntervals.current.get(payload)
    if (iv !== undefined) { clearInterval(iv); pollingIntervals.current.delete(payload) }
    const to = pollingTimeouts.current.get(payload)
    if (to !== undefined) { clearTimeout(to); pollingTimeouts.current.delete(payload) }
  }

  // شروع polling برای یک payload — هر ۳ ثانیه تا ۱۰ دقیقه
  // ۴۲۹ بی‌صدا تحمل می‌شود؛ خطاهای دیگر polling را متوقف می‌کنند
  function startPolling(payload: string) {
    if (pollingIntervals.current.has(payload)) return

    const iv = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/auth/messenger/status?payload=${encodeURIComponent(payload)}`,
          { headers: { 'x-login-challenge': challengeRef.current } },
        )
        if (res.status === 429) return // tolerate silently, keep polling
        if (!res.ok) { stopPolling(payload); return }
        const data: { success: boolean; linked: boolean } = await res.json()
        if (data.linked) {
          setLinkedStatus(prev => ({ ...prev, [payload]: true }))
          stopPolling(payload)
        }
      } catch {
        // خطای شبکه — polling ادامه دارد
      }
    }, POLL_INTERVAL_MS)

    pollingIntervals.current.set(payload, iv)

    const to = setTimeout(() => stopPolling(payload), POLL_MAX_MS)
    pollingTimeouts.current.set(payload, to)
  }

  function handleConnectClick(item: LinkItem) {
    window.open(item.deepLink, '_blank', 'noopener,noreferrer')
    setClickedPayloads(prev => new Set(prev).add(item.payload))
    startPolling(item.payload)
  }

  // helper مشترک برای فراخوانی login/start
  async function callLoginStart(mobileValue: string, password: string) {
    const res = await fetch('/api/auth/login/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: mobileValue, password }),
    })
    const data = await res.json()
    // ok:false یعنی کد ارسال نشد (۴۲۹ یا خطای داخلی)
    if (!data.ok) throw new Error(data.error || 'ارسال کد ناموفق بود')
    if (!res.ok || !data.success) throw new Error(data.error || 'ورود ناموفق بود')
    return data as {
      success: boolean
      challenge: string
      ok: boolean
      via: string | null
      links?: LinkItem[]
    }
  }

  async function submitOtp(otpCode: string) {
    // Double-submit guard: if loading or same code was already sent
    if (loading || otpCode.length !== 6 || otpCode === lastSubmittedCode.current) {
      return
    }

    setError('')
    lastSubmittedCode.current = otpCode
    setLoading(true)

    const result = await signIn('otp', { challenge, code: otpCode, redirect: false })
    setLoading(false)

    if (result?.error) {
      // Wrong code: clear fields and refocus for new auto-submit
      setError(result.error)
      setCode('')
      lastSubmittedCode.current = ''
      return
    }

    // ورود موفق — polling پاک شود
    clearAllPolling()
    router.push('/dashboard')
    router.refresh()
  }

  async function handlePasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const mobileValue = (fd.get('mobile') as string) || ''
    const password = (fd.get('password') as string) || ''

    if (!mobileValue || !password) {
      setError('موبایل و رمز عبور الزامی است')
      setLoading(false)
      return
    }

    try {
      const data = await callLoginStart(mobileValue, password)
      // رمز فقط در ref نگه داشته می‌شود — برای «ارسال دوباره»
      passwordRef.current = password
      setMobile(mobileValue)
      setChallenge(data.challenge)
      setVia(data.via ?? null)
      setLinks(data.links ?? [])
      setLinkedStatus({})
      setClickedPayloads(new Set())
      clearAllPolling()
      setCode('')
      setNotice('')
      lastSubmittedCode.current = ''
      setStep('otp')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  // «ارسال دوباره» — کد دوباره ارسال می‌شود و متن کانال به‌روز می‌شود
  async function handleResend() {
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const data = await callLoginStart(mobile, passwordRef.current)
      setChallenge(data.challenge)
      setVia(data.via ?? null)
      // links تازه — linkedStatus قبلی حفظ می‌شود (قبلاً وصل‌شده‌ها ریست نمی‌شوند)
      setLinks(data.links ?? [])
      setCode('')
      lastSubmittedCode.current = ''
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال دوباره ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  async function handleOtpSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await submitOtp(code)
  }

  function backToPassword() {
    clearAllPolling()
    setStep('password')
    setChallenge('')
    setCode('')
    setError('')
    setVia(null)
    setLinks([])
    setLinkedStatus({})
    setClickedPayloads(new Set())
    lastSubmittedCode.current = ''
    passwordRef.current = ''
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">
          {step === 'password' ? 'ورود به سامانه' : 'تایید کد'}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          {step === 'password'
            ? 'موبایل و رمز عبور خود را وارد کنید'
            : via
              ? (VIA_MESSAGES[via] ?? `کد ۶ رقمی ارسال‌شده به ${mobile} را وارد کنید`)
              : `کد ۶ رقمی ارسال‌شده به ${mobile} را وارد کنید`}
        </p>
      </CardHeader>
      <CardContent>
        {notice && (
          <Alert variant="info" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === 'password' ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mobile" variant="primary">موبایل</Label>
              <Input
                id="mobile"
                name="mobile"
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder="09120000000"
                className="text-left"
                required
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" variant="primary">رمز عبور</Label>
              <Input
                id="password"
                name="password"
                type="password"
                dir="ltr"
                placeholder="••••••••"
                className="text-left"
                required
              />
            </div>

            <Button type="submit" variant="primary" className="w-full" disabled={loading}>
              {loading ? 'در حال بررسی...' : 'ادامه'}
            </Button>
          </form>
        ) : (
          <>
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div dir="ltr" className="flex flex-col items-center gap-3">
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={(v) => {
                    const newCode = v.replace(/\D/g, '')
                    setCode(newCode)
                    // Auto-submit when sixth digit is entered — کارت ۳ دست نخورد
                    if (newCode.length === 6) {
                      submitOtp(newCode)
                    }
                  }}
                  autoFocus
                  autoComplete="one-time-code"
                  inputMode="numeric"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button type="submit" variant="primary" className="w-full" disabled={loading || code.length !== 6}>
                {loading ? 'در حال ورود...' : 'ورود به سامانه'}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={handleResend} disabled={loading}>
                ارسال دوباره
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={backToPassword} disabled={loading}>
                بازگشت
              </Button>
            </form>

            {/* کادر اختیاری اتصال پیام‌رسان — فقط اگر links بیاید — کارت ۸ب */}
            {links.length > 0 && (
              <div className="mt-4 rounded-lg border border-border p-4 space-y-3">
                <p className="text-sm text-muted-foreground text-center">
                  برای اطمینان بیشتر، پیام‌رسان خود را وصل کنید
                </p>
                <div className="space-y-2">
                  {links.map((item) =>
                    linkedStatus[item.payload] ? (
                      <Alert key={item.payload} variant="success">
                        <AlertIcon>
                          <KeenIcon icon="check-circle" className="text-base" />
                        </AlertIcon>
                        <AlertDescription>
                          {PLATFORM_LABELS[item.platform] ?? item.platform} وصل شد ✅
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <Button
                        key={item.payload}
                        type="button"
                        variant="outline"
                        className="w-full"
                        disabled={loading}
                        onClick={() => handleConnectClick(item)}
                      >
                        {clickedPayloads.has(item.payload)
                          ? `در انتظار اتصال ${PLATFORM_LABELS[item.platform] ?? item.platform}...`
                          : `اتصال به ${PLATFORM_LABELS[item.platform] ?? item.platform}`}
                      </Button>
                    ),
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
