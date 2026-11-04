// IdleSessionGuard (کارت ۷ب) — بی‌کاری ۳۰ دقیقه‌ای. منطق تصمیم‌گیری خالص در
// lib/idle/activity.ts؛ این فایل فقط سیم‌کشی DOM + next-auth است.
//
// تمدید سشن: useSession().update() همان مسیر next-auth برای POST
// /api/auth/session است — هر بار صدا زده شود، سرور توکن را از نو encode
// می‌کند و exp می‌شود now+maxAge (lib/auth.ts). این‌جا throttled به حداکثر
// یک‌بار در دقیقه و فقط پس از رویداد تعامل واقعی صدا زده می‌شود — polling/SSE
// اصلاً این تابع را نمی‌بینند.
//
// چندتبی: next-auth خودش cross-tab sync دارد (BroadcastChannel با افتادن به
// localStorage+storage event — next-auth/client/_utils.js). یعنی وقتی یک تب
// update() می‌زند، تب‌های دیگر همان session.expires تازه را خودکار می‌گیرند —
// کد تکراری BroadcastChannel این‌جا لازم نیست.
'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  IDLE_QUALIFYING_DOM_EVENTS,
  isQualifyingInteraction,
  isVisibleVisibilityChange,
  isSessionExpired,
  shouldHeartbeat,
  DEFAULT_HEARTBEAT_THROTTLE_MS,
} from '@/lib/idle/activity'

const EXPIRY_CHECK_INTERVAL_MS = 5_000

export function IdleSessionGuard() {
  const { data: session, status, update } = useSession()
  const router = useRouter()
  const lastHeartbeatAt = useRef<number | null>(null)
  const loggingOut = useRef(false)

  const heartbeat = useCallback(() => {
    const now = Date.now()
    if (!shouldHeartbeat(lastHeartbeatAt.current, now, DEFAULT_HEARTBEAT_THROTTLE_MS)) return
    lastHeartbeatAt.current = now
    update().catch(() => {
      // شکست موقت شبکه — تایمر انقضا پایین خودش تصمیم نهایی را می‌گیرد، این‌جا
      // لازم نیست کاربر را بیرون بیندازد.
    })
  }, [update])

  // گوش‌دادن به تعامل واقعی.
  useEffect(() => {
    if (status !== 'authenticated') return

    function onInteraction(e: Event) {
      if (isQualifyingInteraction(e.type)) heartbeat()
    }
    function onVisibility() {
      if (isVisibleVisibilityChange(document.visibilityState)) heartbeat()
    }

    IDLE_QUALIFYING_DOM_EVENTS.forEach((ev) => window.addEventListener(ev, onInteraction, { passive: true }))
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      IDLE_QUALIFYING_DOM_EVENTS.forEach((ev) => window.removeEventListener(ev, onInteraction))
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [status, heartbeat])

  // چک دوره‌ایِ محلی انقضا — صرفاً UX (ریدایرکت فوری بی‌نیاز به یک درخواست
  // ناموفق)؛ مرز واقعی همیشه سمت سرور است (exp ی JWT).
  useEffect(() => {
    if (status !== 'authenticated' || !session?.expires) return

    const interval = setInterval(() => {
      if (loggingOut.current) return
      if (isSessionExpired(session.expires, Date.now())) {
        loggingOut.current = true
        signOut({ redirect: false }).finally(() => {
          router.push('/login?reason=idle')
        })
      }
    }, EXPIRY_CHECK_INTERVAL_MS)

    return () => clearInterval(interval)
  }, [status, session?.expires, router])

  return null
}
