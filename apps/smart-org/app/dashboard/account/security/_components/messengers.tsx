// کارت‌های «روش‌های ورود و پیام‌رسان‌ها» و «کانال دریافت کد ورود».
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/security/overview/
// components/authentification.tsx` — همان Card + جدول ردیفی «عنوان / وضعیت /
// کنش» و همان حلقه‌ی پیوند/قطع پیوند هویت‌ها.
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/security/overview.html
// (بلوک `Authentification`) و .../account/integrations.html (ردیف‌های اتصال).
//
// واقعی: هر دو کارت روی API های کارت ۱۴ کار می‌کنند
// (`/api/account/messengers*` و `/api/account/login-preference`).
//
// drift ها از شبک، همه آگاهانه:
//  1) axios + zustand ی شبک ⇒ `fetch` ی خود اپ (همان الگوی
//     `edit-profile/_components/personal-info.tsx`)، خطا از `error` ی بدنه.
//  2) شبک آیکون‌های گِرد پیوند را روی یک ردیف می‌چیند؛ این‌جا هر پیام‌رسان یک
//     ردیف کامل دارد، چون هر ردیف وضعیت، تاریخ پیوند، راهنما و دکمه‌ی کنش
//     دارد — روی موبایل هم خوانا می‌ماند.
//  3) کارت رمز عبور و SMS OTP ی شبک نیامد: تغییر رمز در این اپ API ندارد و
//     کانال پیامکی جای خود را به «سفیر» داده.
//     TODO(smart-org account): اگر API تغییر رمز آمد، ردیف رمز عبور همین‌جا.
//  4) واژه‌ی «ربات» هیچ‌جا نیامد — خواست سعید (SMO-M56): «دستیار سازمان».
//  5) یک کامپوننت، دو کارت: ترجیح کانال به همان `platforms` ی کارت پیام‌رسان
//     نیاز دارد (دو گزینه فقط با پیوند فعال‌اند). یک fetch و یک state مشترک
//     یعنی بعد از قطع پیوند، رادیو همان لحظه درست می‌شود — دو کامپوننت جدا
//     مجبور بودند همدیگر را خبر کنند.
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ComingSoonBadge,
  KeenIcon,
  RadioGroup,
  RadioGroupItem,
  SkeletonCard,
} from '@atlas/ui'

type Platform = 'BALE' | 'RUBIKA'
type Preference = 'AUTO' | 'SAFIR' | 'BALE_BOT' | 'RUBIKA_BOT'

interface PlatformState {
  platform: Platform
  available: boolean
  linked: boolean
  linkedAt?: string | null
}

interface MessengersResponse {
  platforms: PlatformState[]
  preference: Preference
}

const PLATFORM_LABEL: Record<Platform, string> = {
  BALE: 'دستیار سازمان در بله',
  RUBIKA: 'دستیار سازمان در روبیکا',
}

// راهنمای زیر هر ردیف — فقط روبیکا یکی دارد (نسخه‌ی وب ندارد).
const PLATFORM_HINT: Partial<Record<Platform, string>> = {
  RUBIKA: 'در اپ موبایل روبیکا باز کنید؛ نسخه‌ی وب پشتیبانی نمی‌کند.',
}

const PREFERENCE_OPTIONS: { value: Preference; label: string; description: string; needs?: Platform }[] = [
  {
    value: 'AUTO',
    label: 'خودکار',
    description: 'سامانه خودش بهترین کانال موجود را انتخاب می‌کند.',
  },
  {
    value: 'SAFIR',
    label: 'پیام بله (سفیر)',
    description: 'کد ورود مستقیم به شماره‌ی موبایل شما در بله می‌رسد؛ پیوند لازم ندارد.',
  },
  {
    value: 'BALE_BOT',
    label: 'دستیار سازمان در بله',
    description: 'کد ورود را دستیار سازمان در گفتگوی بله می‌فرستد.',
    needs: 'BALE',
  },
  {
    value: 'RUBIKA_BOT',
    label: 'دستیار سازمان در روبیکا',
    description: 'کد ورود را دستیار سازمان در گفتگوی روبیکا می‌فرستد.',
    needs: 'RUBIKA',
  },
]

const POLL_INTERVAL_MS = 3_000
const POLL_TIMEOUT_MS = 10 * 60 * 1_000

function formatLinkedAt(value?: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string }
    return body.error || fallback
  } catch {
    return fallback
  }
}

export function AccountMessengers() {
  const [state, setState] = useState<MessengersResponse | null>(null)
  const [loadError, setLoadError] = useState('')
  // پلتفرمی که همین حالا درگیر یک درخواست است (اتصال/قطع) — دکمه‌اش قفل می‌شود.
  const [busy, setBusy] = useState<Platform | null>(null)
  // پلتفرمی که در حال انتظار برای تأیید اتصال از سمت پیام‌رسان است.
  const [awaiting, setAwaiting] = useState<Platform | null>(null)
  const [confirmUnlink, setConfirmUnlink] = useState<Platform | null>(null)
  const [savingPreference, setSavingPreference] = useState(false)

  // تنها تایمر polling. در ref است تا رندر تازه آن را دوباره نسازد و
  // unmount بتواند همان را پاک کند (وگرنه تا ۱۰ دقیقه بعد از ترک صفحه
  // هر ۳ ثانیه یک درخواست می‌رفت).
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
    setAwaiting(null)
  }, [])

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/account/messengers', { cache: 'no-store' })
      if (!res.ok) {
        setLoadError(await readError(res, 'خواندن وضعیت پیام‌رسان‌ها ناموفق بود'))
        return
      }
      setState((await res.json()) as MessengersResponse)
      setLoadError('')
    } catch {
      setLoadError('خواندن وضعیت پیام‌رسان‌ها ناموفق بود')
    }
  }, [])

  useEffect(() => {
    load()
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [load])

  // هر ۳ ثانیه تا سقف ۱۰ دقیقه وضعیت همان payload را می‌پرسد.
  const startPolling = useCallback(
    (platform: Platform, payload: string) => {
      stopPolling()
      setAwaiting(platform)
      const deadline = Date.now() + POLL_TIMEOUT_MS

      pollRef.current = setInterval(async () => {
        if (Date.now() > deadline) {
          stopPolling()
          toast.info('زمان این اتصال به پایان رسید — دکمه‌ی «اتصال» را دوباره بزنید.')
          return
        }
        try {
          const res = await fetch(`/api/account/messengers/status?payload=${encodeURIComponent(payload)}`, {
            cache: 'no-store',
          })
          // ۴۰۴ = توکن منقضی یا پاک شده؛ ادامه‌ی پرسیدن بی‌فایده است.
          if (res.status === 404) {
            stopPolling()
            toast.error('این پیوند دیگر معتبر نیست — دوباره «اتصال» را بزنید.')
            return
          }
          // ۴۲۹ موقتی است: نوبت بعدی دوباره تلاش می‌کنیم.
          if (!res.ok) return
          const { linked } = (await res.json()) as { linked: boolean }
          if (linked) {
            stopPolling()
            toast.success(`${PLATFORM_LABEL[platform]} وصل شد.`)
            await load()
          }
        } catch {
          // قطعی شبکه‌ی لحظه‌ای — نوبت بعدی دوباره تلاش می‌شود.
        }
      }, POLL_INTERVAL_MS)
    },
    [load, stopPolling],
  )

  async function handleConnect(platform: Platform) {
    setBusy(platform)
    try {
      const res = await fetch('/api/account/messengers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform }),
      })
      if (!res.ok) {
        toast.error(await readError(res, 'ساختن پیوند اتصال ناموفق بود'))
        return
      }
      const { deepLink, payload } = (await res.json()) as { deepLink: string; payload: string }
      // تب تازه با noopener — صفحه‌ی باز شده به window ی ما دست ندارد.
      window.open(deepLink, '_blank', 'noopener,noreferrer')
      startPolling(platform, payload)
    } catch {
      toast.error('ساختن پیوند اتصال ناموفق بود')
    } finally {
      setBusy(null)
    }
  }

  async function handleUnlink(platform: Platform) {
    setConfirmUnlink(null)
    setBusy(platform)
    stopPolling()
    try {
      const res = await fetch(`/api/account/messengers?platform=${platform}`, { method: 'DELETE' })
      if (!res.ok) {
        toast.error(await readError(res, 'قطع اتصال ناموفق بود'))
        return
      }
      toast.success(`${PLATFORM_LABEL[platform]} قطع شد.`)
      // دوباره می‌خوانیم، نه فقط برای `linked`: اگر ترجیح کاربر همین پلتفرم
      // بود، سرور آن را به «خودکار» برگردانده و رادیو باید همان را نشان دهد.
      await load()
    } catch {
      toast.error('قطع اتصال ناموفق بود')
    } finally {
      setBusy(null)
    }
  }

  async function handlePreference(next: Preference) {
    if (!state || next === state.preference) return
    const previous = state.preference
    setSavingPreference(true)
    // خوش‌بینانه: رادیو فوری جابه‌جا می‌شود و با خطا به مقدار قبلی برمی‌گردد.
    setState({ ...state, preference: next })
    try {
      const res = await fetch('/api/account/login-preference', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preference: next }),
      })
      if (!res.ok) {
        setState((current) => (current ? { ...current, preference: previous } : current))
        toast.error(await readError(res, 'ذخیره‌ی کانال کد ورود ناموفق بود'))
        return
      }
      toast.success('کانال دریافت کد ورود ذخیره شد.')
    } catch {
      setState((current) => (current ? { ...current, preference: previous } : current))
      toast.error('ذخیره‌ی کانال کد ورود ناموفق بود')
    } finally {
      setSavingPreference(false)
    }
  }

  if (!state) {
    return (
      <>
        <SkeletonCard lines={3} />
        {loadError && <p className="text-sm text-destructive">{loadError}</p>}
      </>
    )
  }

  const linkedPlatforms = new Set(state.platforms.filter((p) => p.linked).map((p) => p.platform))

  return (
    <>
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>روش‌های ورود و پیام‌رسان‌ها</CardTitle>
          <span className="text-xs text-secondary-foreground">
            {linkedPlatforms.size > 0 ? `${linkedPlatforms.size.toLocaleString('fa-IR')} پیوند فعال` : 'بی پیوند'}
          </span>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border p-0">
          {state.platforms.map((item) => {
            const linkedAt = formatLinkedAt(item.linkedAt)
            const hint = PLATFORM_HINT[item.platform]
            const isAwaiting = awaiting === item.platform

            return (
              <div
                key={item.platform}
                className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:flex-nowrap ${
                  item.available ? '' : 'opacity-60'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-muted/30">
                    <KeenIcon icon="message-programming" className="text-base text-muted-foreground" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium leading-none text-mono">
                      {PLATFORM_LABEL[item.platform]}
                      {!item.available && <ComingSoonBadge />}
                      {item.available && item.linked && (
                        <Badge size="sm" variant="success" appearance="light">
                          وصل
                        </Badge>
                      )}
                    </span>
                    <span className="text-sm text-secondary-foreground">
                      {!item.available
                        ? 'این پیام‌رسان هنوز روی این سامانه فعال نشده است.'
                        : item.linked
                          ? linkedAt
                            ? `پیوند از ${linkedAt}`
                            : 'پیوند فعال است'
                          : 'کد ورود و اعلان‌ها را در این پیام‌رسان بگیرید.'}
                    </span>
                    {hint && <span className="text-xs text-secondary-foreground">{hint}</span>}
                    {isAwaiting && (
                      <span className="flex items-center gap-1.5 text-xs text-primary">
                        <KeenIcon icon="loading" className="animate-spin text-xs" />
                        در انتظار تأیید در پیام‌رسان… این صفحه را باز بگذارید.
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  {!item.available ? (
                    <Button variant="outline" size="sm" disabled>
                      اتصال
                    </Button>
                  ) : item.linked ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === item.platform}
                      onClick={() => setConfirmUnlink(item.platform)}
                    >
                      قطع اتصال
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busy === item.platform || isAwaiting}
                        onClick={() => handleConnect(item.platform)}
                      >
                        {isAwaiting ? 'در انتظار…' : 'اتصال'}
                      </Button>
                      {isAwaiting && (
                        <Button variant="ghost" size="sm" onClick={stopPolling}>
                          لغو
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>کانال دریافت کد ورود</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-secondary-foreground">
            کد یک‌بارمصرف ورود از این کانال برای شما فرستاده می‌شود. دو گزینه‌ی «دستیار سازمان» تا وقتی
            پیوند همان پیام‌رسان را نساخته‌اید فعال نیستند.
          </p>
          <RadioGroup
            value={state.preference}
            onValueChange={(value) => handlePreference(value as Preference)}
            className="gap-3"
            disabled={savingPreference}
          >
            {PREFERENCE_OPTIONS.map((option) => {
              const blocked = !!option.needs && !linkedPlatforms.has(option.needs)
              const id = `login-preference-${option.value}`
              return (
                <div
                  key={option.value}
                  className={`flex items-start gap-2.5 rounded-lg border border-input p-3 ${
                    blocked ? 'opacity-60' : ''
                  } ${state.preference === option.value ? 'border-primary bg-primary/5' : ''}`}
                >
                  <RadioGroupItem value={option.value} id={id} disabled={blocked} className="mt-0.5" />
                  <label htmlFor={id} className={`flex flex-col gap-0.5 ${blocked ? '' : 'cursor-pointer'}`}>
                    <span className="text-sm font-medium text-mono">{option.label}</span>
                    <span className="text-xs text-secondary-foreground">{option.description}</span>
                    {blocked && (
                      <span className="text-xs text-warning">
                        ابتدا {PLATFORM_LABEL[option.needs!]} را در کارت بالا وصل کنید.
                      </span>
                    )}
                  </label>
                </div>
              )
            })}
          </RadioGroup>
        </CardContent>
      </Card>

      <AlertDialog open={confirmUnlink !== null} onOpenChange={(open) => !open && setConfirmUnlink(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>قطع اتصال پیام‌رسان</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmUnlink
                ? `پیوند «${PLATFORM_LABEL[confirmUnlink]}» قطع می‌شود و کد ورود دیگر از این مسیر نمی‌آید. اگر کانال کد ورود شما همین بود، به «خودکار» برمی‌گردد.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmUnlink && handleUnlink(confirmUnlink)}>
              قطع اتصال
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
