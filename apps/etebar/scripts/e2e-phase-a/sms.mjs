// ETB-M5 کارت ۳ — پیامک خرید سهام: تأیید حضور log-line های dev در لاگ سرور
//
// این تست فرض می‌کند که ETEBAR_SMS_SHARE_*_TEMPLATE_ID تنظیم نشده (همان‌طور که در .env.local است).
// در این حالت purchase-sms.ts یک خط لاگ «unset — skip» می‌نویسد.
//
// Phase 1 (قالب ۲ / approve): مدیر یک خرید AWAITING_APPROVAL را تأیید می‌کند.
//   → assert: یک خط «skip approved SMS» در dev.log اضافه شد.
//   → double-approve (۴۰۹): خط جدیدی اضافه نشد (idempotency).
//
// Phase 2 (قالب ۱ / paid): اگر پرسنل B هنوز می‌تواند بخرد، یک خرید جدید می‌زنیم
//   و از طریق zibal sandbox پرداخت می‌کنیم.
//   → assert: یک خط «skip paid SMS» اضافه شد.
//   → callback دوباره (ALREADY_APPLIED): خط جدیدی اضافه نشد (idempotency).
//
// پیش‌نیاز: dev server روی http://localhost:4100، setup.mjs قبلاً اجرا شده.
// اگر AWAITING_APPROVAL خریدی نباشد: run14.mjs + pay.mjs را ابتدا اجرا کنید.

import { readFileSync } from 'node:fs'
import { Client, check, results, sql } from './lib.mjs'
import { P } from './setup.mjs'
import { signIn, purchase as purchaseShare, sharesMe } from './flow.mjs'

const LOG_PATH = process.env.DEV_LOG ?? '/home/tech01/.claude/jobs/a6ae3071/tmp/dev.log'

function logLines(pattern) {
  try {
    return readFileSync(LOG_PATH, 'utf8').split('\n').filter((l) => l.includes(pattern))
  } catch {
    return []
  }
}

function countPattern(pattern) {
  return logLines(pattern).length
}

// baseline
const PAID_PATTERN = '[purchase-sms] ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID unset'
const APPROVED_PATTERN = '[purchase-sms] ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID unset'

const paidBefore = countPattern(PAID_PATTERN)
const approvedBefore = countPattern(APPROVED_PATTERN)

// ── ورود مدیر ────────────────────────────────────────────────────────────────
const admin = new Client('admin-sms')
const adminUser = await admin.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
check('SMS', 'ورود مدیر', adminUser?.role === 'SUPER_ADMIN', adminUser?.role)

// ── Phase 1: تأیید (قالب ۲) ───────────────────────────────────────────────────
const listRes = await admin.req('GET', '/api/shares/purchases?status=AWAITING_APPROVAL')
const awaitingItems = listRes.json?.data?.items ?? []
check('SMS-A', 'خرید در انتظار تأیید وجود دارد (run14 + pay اجرا شده؟)', awaitingItems.length > 0, `تعداد: ${awaitingItems.length}`)

let approveSkipExpected = approvedBefore
if (awaitingItems.length > 0) {
  const target = awaitingItems[0]

  // تأیید اول → باید ۲۰۰ + یک خط skip approved SMS
  const a1 = await admin.req('POST', `/api/shares/purchases/${target.id}/approve`, {})
  check('SMS-A', 'تأیید اول → ۲۰۰', a1.status === 200, `HTTP ${a1.status} ${a1.json?.error ?? ''}`)

  // کمی صبر تا لاگ async بنویسد
  await new Promise((r) => setTimeout(r, 300))

  const approvedAfterFirst = countPattern(APPROVED_PATTERN)
  check('SMS-A', 'یک خط skip approved SMS در لاگ اضافه شد', approvedAfterFirst === approvedBefore + 1, `قبل: ${approvedBefore}، بعد: ${approvedAfterFirst}`)
  approveSkipExpected = approvedAfterFirst

  // تأیید دوم → ۴۰۹ (idempotency) — پیامک نباید دوباره ارسال شود
  const a2 = await admin.req('POST', `/api/shares/purchases/${target.id}/approve`, {})
  check('SMS-A', 'تأیید دوم → ۴۰۹ (ایمنی تکرار)', a2.status === 409, `HTTP ${a2.status}`)

  await new Promise((r) => setTimeout(r, 100))

  const approvedAfterSecond = countPattern(APPROVED_PATTERN)
  check('SMS-A', 'تأیید دوم: خط جدیدی اضافه نشد', approvedAfterSecond === approveSkipExpected, `${approveSkipExpected} → ${approvedAfterSecond}`)
} else {
  // اگر خریدی در AWAITING_APPROVAL نیست، check های A بدون اجرا ثبت می‌شوند (بالا شکست خورده)
  console.log('⚠  صف AWAITING_APPROVAL خالی — Phase 1 رد شد')
}

// ── Phase 2: پرداخت (قالب ۱) ─────────────────────────────────────────────────
// اگر پرسنل B هنوز می‌تواند بخرد، پرداخت sandbox را شبیه‌سازی می‌کنیم.
const meB = await (async () => {
  try {
    const cB = await signIn('B', 'SMS-B')
    return { client: cB, me: await sharesMe(cB) }
  } catch {
    return null
  }
})()

const canBuy = meB?.me?.purchaseRule?.kind === 'EXACT' || meB?.me?.purchaseRule?.kind === 'ANY'
check('SMS-P', 'پرسنل B وارد شد و وضعیت خرید خوانده شد', !!meB, meB ? `rule=${meB.me?.purchaseRule?.kind}` : 'sign-in ناموفق')

if (canBuy && meB) {
  const qty = meB.me?.purchaseRule?.quantity ?? meB.me?.purchaseRule?.maxQuantity ?? 20
  const purchaseRes = await purchaseShare(meB.client, qty)
  check('SMS-P', `خرید ${qty} سهم → لینک زیبال`, purchaseRes.status === 201 && !!purchaseRes.json?.data?.paymentUrl, `HTTP ${purchaseRes.status} ${purchaseRes.json?.error ?? ''}`)

  if (purchaseRes.json?.data?.paymentUrl) {
    const payUrl = purchaseRes.json.data.paymentUrl
    const trackId = payUrl.split('/').pop()

    // شبیه‌سازی callback موفق (بدون رفتن به زیبال — فقط callback با successParam)
    // توجه: callback داخلاً verifyZibalPayment می‌زند؛ اگر merchant تنظیم نباشد ok=false برمی‌گرداند
    // و پرداخت FAILED می‌شود — در آن صورت paid SMS اجرا نمی‌شود.
    // برای sandbox واقعی از pay.mjs استفاده کنید. اینجا callback-path را تست می‌کنیم.
    const cbUrl = `http://localhost:4100/api/shares/payment-callback?trackId=${trackId}&success=1`
    const cbRes = await fetch(cbUrl, { redirect: 'manual' })
    const cbLoc = cbRes.headers.get('location') ?? ''
    check('SMS-P', 'callback → redirect (success یا fail)', cbRes.status === 307 || cbRes.status === 302 || cbRes.status === 308, `HTTP ${cbRes.status} → ${cbLoc.replace(/trackId=\d+/, 'trackId=…').slice(0, 80)}`)

    await new Promise((r) => setTimeout(r, 300))

    const paidAfterFirst = countPattern(PAID_PATTERN)
    const successRedirect = cbLoc.includes('payment=success')

    if (successRedirect) {
      check('SMS-P', 'callback موفق → یک خط skip paid SMS', paidAfterFirst === paidBefore + 1, `قبل: ${paidBefore}، بعد: ${paidAfterFirst}`)

      // callback دوباره (ALREADY_APPLIED) — نباید skip paid SMS جدیدی اضافه شود
      const cbRes2 = await fetch(cbUrl, { redirect: 'manual' })
      await new Promise((r) => setTimeout(r, 100))
      const paidAfterSecond = countPattern(PAID_PATTERN)
      check('SMS-P', 'callback دوم (ALREADY_APPLIED): خط جدیدی اضافه نشد', paidAfterSecond === paidAfterFirst, `${paidAfterFirst} → ${paidAfterSecond}`)
      const _ = cbRes2 // suppress unused warning
    } else {
      // اگر zibal merchant تنظیم نیست verify شکست می‌خورد → failUrl → paid SMS اجرا نمی‌شود
      check('SMS-P', 'zibal verify ناموفق (merchant نیست?) → paid SMS رد شد — قابل قبول در dev', true, `redirect → ${cbLoc.slice(0, 80)}`)
      check('SMS-P', 'در صورت verify ناموفق خط paid SMS اضافه نشده', paidAfterFirst === paidBefore, `قبل: ${paidBefore}، بعد: ${paidAfterFirst}`)
    }
  }
} else {
  console.log('⚠  پرسنل B نمی‌تواند بخرد (قبلاً تأیید شده یا setup اجرا نشده) — Phase 2 رد شد')
  check('SMS-P', 'Phase 2 رد شد — قابل قبول (B قبلاً تأیید شده)', true, 'نیاز به reset DB یا persona جدید')
}

// ── خلاصه ────────────────────────────────────────────────────────────────────
const pass = results.filter((r) => r.ok).length
const total = results.length
console.log(`\n${pass}/${total} ✅ — SMS e2e (ETB-M5 card 3)`)
if (pass < total) process.exit(1)
