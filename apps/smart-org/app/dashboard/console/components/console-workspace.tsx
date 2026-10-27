'use client'

// کارت ۴۶ — جایگزینِ ConsoleWorkspace ی کارت ۲۸.
// فهرستِ سشن‌ها به کارگاهِ یکپارچه‌ی /dashboard/chat رفته (ریل چپ، کارت ۴۵).
// این صفحه فقط یک کار می‌کند:
//   • دستگاه pin نشده (404) ⇒ DeviceEnrollCard — این مسیر باید زنده بماند؛
//     بی آن هیچ‌کس نمی‌تواند دستگاهش را ثبت کند و بخش سشن‌های ریل
//     برای همیشه پنهان می‌ماند.
//   • configured:false ⇒ پیام «کنسول تنظیم نشده» (نه ۵۰۰).
//   • گیت باز است (200 + success:true) ⇒ redirect به /dashboard/chat
//     (با ?s=… اگر ?sel=… در URL بود — لینک‌های کارت ۴۵ را بی‌خطا ادامه
//     می‌دهد).
//
// دو تفاوت با ConsoleWorkspace ی قبلی:
//   1. هیچ حلقه‌ی poll ندارد — یک fetch ی یک‌باره کافی است چون به محض
//      تشخیصِ «باز بودن گیت» به /dashboard/chat می‌رویم (که ریل آن صفحه
//      poll می‌کند).
//   2. هیچ فهرست یا SessionDetail ندارد — آن‌ها در chat-workspace.tsx هستند.
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, KeenIcon } from '@atlas/ui'
import { consoleStrings } from '../strings'
import { DeviceEnrollCard } from './device-enroll-card'

type Phase = 'checking' | 'needs-enroll' | 'not-configured' | 'redirecting'

export function ConsoleWorkspace() {
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>('checking')

  useEffect(() => {
    let cancelled = false

    async function check() {
      try {
        const res = await fetch('/api/console/sessions', { cache: 'no-store' })
        if (cancelled) return

        if (res.status === 404) {
          setPhase('needs-enroll')
          return
        }

        const data = (await res.json().catch(() => null)) as
          | { success?: boolean; configured?: boolean }
          | null

        if (cancelled) return

        if (!data || data.configured === false) {
          setPhase('not-configured')
          return
        }

        if (!data.success) {
          // خطای گذرا — بازهم می‌توان ثبت‌نام کرد؛ از DeviceEnrollCard استفاده
          // نکن (احتمال دارد دستگاه pin شده باشد)، کاربر را به /dashboard/chat
          // بفرست تا ریل خودش وضعیت را بسازد.
          setPhase('redirecting')
          redirectToChat()
          return
        }

        // گیت باز است — redirect
        setPhase('redirecting')
        redirectToChat()
      } catch {
        if (cancelled) return
        // خطای شبکه: نمی‌دانیم وضع چیست؛ به /dashboard/chat برو تا ریل خودش
        // بسنجد.
        setPhase('redirecting')
        redirectToChat()
      }
    }

    function redirectToChat() {
      // ?sel=<station>:<short> ← کارت ۴۵ اینجا ارسال می‌کرد.
      // ?s=<station>:<short>   ← کارت ۴۶ اینجا می‌خواند.
      const sel = new URLSearchParams(window.location.search).get('sel')
      const target = sel ? `/dashboard/chat?s=${encodeURIComponent(sel)}` : '/dashboard/chat'
      router.replace(target)
    }

    void check()
    return () => { cancelled = true }
  }, [router])

  if (phase === 'not-configured') {
    return (
      <Alert variant="warning" appearance="light" size="md">
        <AlertIcon>
          <KeenIcon icon="information-2" className="text-base" />
        </AlertIcon>
        <AlertDescription dir="auto">{consoleStrings.notConfigured}</AlertDescription>
      </Alert>
    )
  }

  if (phase === 'needs-enroll') {
    return (
      <DeviceEnrollCard
        onEnrolled={() => {
          // پس از ثبت موفق، به /dashboard/chat برو (ریل آن‌جا session را نشان می‌دهد).
          router.replace('/dashboard/chat')
        }}
      />
    )
  }

  // checking | redirecting — spinner ساده
  return (
    <div className="flex items-center justify-center py-12">
      <span className="text-sm text-muted-foreground">{consoleStrings.redirecting}</span>
    </div>
  )
}
