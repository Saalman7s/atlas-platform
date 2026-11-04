// lib/idle/__checks__/activity.check.ts — کارت ۷ب's own acceptance check:
// polling/SSE «فعالیت» حساب نمی‌شوند، تعامل واقعی می‌شود، throttle یک‌بار در
// دقیقه کار می‌کند. بی DOM، بی next-auth، بی HTTP — فقط توابع خالص.
//
//   node_modules/.bin/tsx lib/idle/__checks__/activity.check.ts
import {
  isQualifyingInteraction,
  isVisibleVisibilityChange,
  shouldHeartbeat,
  isSessionExpired,
  DEFAULT_HEARTBEAT_THROTTLE_MS,
} from '../activity'

let failed = false
let count = 0

function check(label: string, condition: boolean, detail?: string) {
  count += 1
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

// ── polling/SSE هرگز «فعالیت» حساب نمی‌شوند ─────────────────────
check("رویداد 'fetch' (polling هر ۳ ثانیه) ⇒ واجد شرط نیست", !isQualifyingInteraction('fetch'))
check("رویداد 'message' (SSE) ⇒ واجد شرط نیست", !isQualifyingInteraction('message'))
check("رویداد 'timeout' (setInterval) ⇒ واجد شرط نیست", !isQualifyingInteraction('timeout'))

// ── تعامل واقعی ⇒ واجد شرط ─────────────────────────────────────
for (const ev of ['keydown', 'mousedown', 'click', 'touchstart', 'scroll', 'wheel']) {
  check(`رویداد '${ev}' ⇒ واجد شرط`, isQualifyingInteraction(ev))
}

// ── visibilitychange: فقط برگشت به تب، نه ترک آن ────────────────
check("visibilityState='visible' ⇒ فعالیت", isVisibleVisibilityChange('visible'))
check("visibilityState='hidden' ⇒ فعالیت نیست", !isVisibleVisibilityChange('hidden'))

// ── throttle: حداکثر یک‌بار در دقیقه ─────────────────────────────
const t0 = 1_000_000
check('اولین heartbeat (lastSentAt=null) ⇒ همیشه بله', shouldHeartbeat(null, t0))
check(
  '۳۰ ثانیه بعد از heartbeat قبلی ⇒ هنوز خیر (throttle)',
  shouldHeartbeat(t0, t0 + 30_000, DEFAULT_HEARTBEAT_THROTTLE_MS) === false,
)
check(
  'دقیقاً ۶۰ ثانیه بعد ⇒ بله',
  shouldHeartbeat(t0, t0 + DEFAULT_HEARTBEAT_THROTTLE_MS, DEFAULT_HEARTBEAT_THROTTLE_MS) === true,
)
check(
  '۲ دقیقه بعد ⇒ بله',
  shouldHeartbeat(t0, t0 + 120_000, DEFAULT_HEARTBEAT_THROTTLE_MS) === true,
)

// ── انقضای سشن بر پایهٔ session.expires ──────────────────────────
const expiresAt = new Date(t0 + 60_000).toISOString()
check('۱۰ ثانیه قبل از انقضا ⇒ هنوز منقضی نیست', !isSessionExpired(expiresAt, t0 + 50_000))
check('دقیقاً لحظهٔ انقضا ⇒ منقضی', isSessionExpired(expiresAt, t0 + 60_000))
check('بعد از انقضا ⇒ منقضی', isSessionExpired(expiresAt, t0 + 90_000))
check('بی session.expires (هنوز لود نشده) ⇒ منقضی حساب نمی‌شود', !isSessionExpired(null, t0))
check('expires نامعتبر ⇒ منقضی حساب نمی‌شود (کرش نمی‌کند)', !isSessionExpired('not-a-date', t0))

if (failed) {
  console.error(`\nactivity.check.ts: at least one of ${count} cases FAILED`)
  process.exit(1)
}
console.log(`\nactivity.check.ts: all ${count} cases PASS`)
