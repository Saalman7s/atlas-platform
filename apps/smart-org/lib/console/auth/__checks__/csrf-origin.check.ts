// lib/console/auth/__checks__/csrf-origin.check.ts — card ۳۹'s acceptance
// check (یافته‌ی verify ی ۲۸): `isAllowedOrigin()` باید GET هم‌مبدأ یک مرورگر
// واقعی را بپذیرد، بی اینکه رد cross-site/same-site سست شود.
//
// بدون HTTP، بدون دیتابیس: مستقیم روی `isAllowedOrigin` با یک شیء سبک که
// فقط `headers.get()` دارد (دقیقاً همان سطح API که تابع از `NextRequest`
// مصرف می‌کند) — پس وابسته به `next/server` نیست و با tsx تنها اجرا می‌شود.
//
//   SESSION_CONSOLE_ORIGINS=https://good.example node_modules/.bin/tsx lib/console/auth/__checks__/csrf-origin.check.ts
import type { NextRequest } from 'next/server'
import { isAllowedOrigin } from '../csrf'

process.env.SESSION_CONSOLE_ORIGINS = 'https://good.example'

function fakeReq(headers: Record<string, string>): NextRequest {
  const map = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
  return { headers: { get: (k: string) => map.get(k.toLowerCase()) ?? null } } as unknown as NextRequest
}

let failed = false
function check(label: string, condition: boolean) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}`)
  }
}

// ۱. بی Origin، با Sec-Fetch-Site: same-origin ⇒ پذیرش (اصل یافته‌ی verify ی ۲۸)
check(
  'same-origin browser GET (no Origin, Sec-Fetch-Site: same-origin) ⇒ allowed',
  isAllowedOrigin(fakeReq({ 'sec-fetch-site': 'same-origin' })) === true,
)

// ۲. بی هیچ‌کدام ⇒ رد
check('no Origin, no Sec-Fetch-Site, no Referer ⇒ denied', isAllowedOrigin(fakeReq({})) === false)

// ۳. Origin بیگانه ⇒ رد، حتی اگر Sec-Fetch-Site جور دربیاید (نباید fallback کند)
check(
  'foreign Origin ⇒ denied even with same-origin Sec-Fetch-Site',
  isAllowedOrigin(fakeReq({ origin: 'https://evil.example', 'sec-fetch-site': 'same-origin' })) === false,
)

// ۴. Sec-Fetch-Site: cross-site ⇒ رد قطعی، حتی با Referer هم‌مبدأ (باید رد قبل از fallback باشد)
check(
  'Sec-Fetch-Site: cross-site ⇒ denied even with a same-origin-looking Referer',
  isAllowedOrigin(
    fakeReq({ 'sec-fetch-site': 'cross-site', referer: 'https://good.example/evil-iframe' }),
  ) === false,
)

// ۴ب. Sec-Fetch-Site: same-site ⇒ رد قطعی
check('Sec-Fetch-Site: same-site ⇒ denied', isAllowedOrigin(fakeReq({ 'sec-fetch-site': 'same-site' })) === false)

// ۵. Origin معتبر ⇒ پذیرش (رفتار قبلی دست‌نخورده، برای unlock/unlock-send)
check('valid Origin ⇒ allowed (unchanged)', isAllowedOrigin(fakeReq({ origin: 'https://good.example' })) === true)

// ۶. مرورگر قدیمی بی Fetch Metadata، فقط Referer هم‌مبدأ ⇒ آخرین fallback می‌پذیرد
check(
  'no Origin, no Sec-Fetch-Site, matching Referer origin ⇒ allowed (last-resort fallback)',
  isAllowedOrigin(fakeReq({ referer: 'https://good.example/dashboard/console' })) === true,
)

// ۷. Referer با مبدأ متفاوت ⇒ رد (تطبیق باید مبدأ کامل باشد، نه prefix)
check(
  'Referer with a different origin (prefix-looking) ⇒ denied, not prefix-matched',
  isAllowedOrigin(fakeReq({ referer: 'https://good.example.evil.com/x' })) === false,
)

if (failed) {
  console.error('\ncsrf-origin.check.ts: at least one case FAILED')
  process.exit(1)
}
console.log('\ncsrf-origin.check.ts: all cases PASS')
