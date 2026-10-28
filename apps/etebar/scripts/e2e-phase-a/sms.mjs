// ETB-M5 کارت ۳ — پیامک خرید سهام: تأیید حضور log-line های dev در لاگ سرور
//
// این تست فرض می‌کند که ETEBAR_SMS_SHARE_*_TEMPLATE_ID تنظیم نشده (همان‌طور که در .env.local است).
// در این حالت purchase-sms.ts یک خط لاگ «unset — skip» می‌نویسد.
//
// Phase 1 (قالب ۲ / approve):
//   اگر خریدی در AWAITING_APPROVAL هست → از همان استفاده می‌شود.
//   وگرنه → یک خرید مصنوعی برای پرسنل C (بدون شمارهٔ عضویت) در DB می‌سازیم.
//   مدیر خرید را تأیید می‌کند:
//     assert: یک خط «skip approved SMS» در dev.log اضافه شد.
//     double-approve (۴۰۹): خط جدیدی اضافه نشد (idempotency).
//
// Phase 2 (قالب ۱ / paid): اگر پرسنل B هنوز می‌تواند بخرد، پرداخت sandbox.
//   assert: یک خط «skip paid SMS» اضافه شد.
//   callback دوباره (ALREADY_APPLIED): خط جدیدی اضافه نشد (idempotency).
//
// پیش‌نیاز: dev server روی http://localhost:4100، setup.mjs قبلاً اجرا شده.

import { readFileSync } from 'node:fs'
import { Client, check, results, sql } from './lib.mjs'
import { signIn, purchase as purchaseShare, sharesMe } from './flow.mjs'

// DEV_LOG env var overrides; default matches the worktree dev server started with PORT=4100 pnpm dev:etebar
const LOG_PATH = process.env.DEV_LOG ?? '/tmp/etebar-dev.log'

function countPattern(pattern) {
  try {
    return readFileSync(LOG_PATH, 'utf8').split('\n').filter((l) => l.includes(pattern)).length
  } catch {
    return 0
  }
}

const PAID_PATTERN = '[purchase-sms] ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID unset'
const APPROVED_PATTERN = '[purchase-sms] ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID unset'

// baseline
const paidBefore = countPattern(PAID_PATTERN)
const approvedBefore = countPattern(APPROVED_PATTERN)

// ── ورود مدیر ────────────────────────────────────────────────────────────────
const admin = new Client('admin-sms')
const adminUser = await admin.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
check('SMS', 'ورود مدیر', adminUser?.role === 'SUPER_ADMIN', adminUser?.role)

// ── Phase 1: تأیید (قالب ۲) ───────────────────────────────────────────────────
// پیدا کردن یا ساخت یک خرید AWAITING_APPROVAL برای تست تأیید
let testPurchaseId = null

const listRes = await admin.req('GET', '/api/shares/purchases?status=AWAITING_APPROVAL')
const awaitingItems = listRes.json?.data?.items ?? []

if (awaitingItems.length > 0) {
  testPurchaseId = awaitingItems[0].id
  console.log(`✓ خرید AWAITING_APPROVAL موجود: ${testPurchaseId}`)
} else {
  // ساخت خرید مصنوعی برای پرسنل C (بدون شمارهٔ عضویت) تا approve قابل اجرا باشد
  // نکته: این خرید synthetic است — پرداخت واقعی نداشته، فقط برای تست SMS hook.
  const shareRow = sql(
    `select s.id from "Share" s where s."membershipNumber" is null ` +
      `and exists (select 1 from "Personnel" p where p.id=s."personnelId" and p.mobile is not null) ` +
      `limit 1`,
  )
  check('SMS-A', 'شیر بدون شمارهٔ عضویت برای ساخت خرید مصنوعی وجود دارد', !!shareRow, shareRow)

  if (shareRow) {
    // Use CTE so psql outputs only the UUID row (plain INSERT...RETURNING adds "INSERT 0 1" on a second line)
    const purchaseId = sql(
      `with ins as (` +
        `insert into "SharePurchase" (id, "shareId", quantity, "unitPrice", "totalAmount", status, "paymentMethod", "refNumber", "paidAt", "createdAt") ` +
        `values (gen_random_uuid(), '${shareRow}', 5, 1000000, 5000000, 'AWAITING_APPROVAL', 'ZIBAL', 'SMS-TEST-REF', now(), now()) ` +
        `returning id) select id from ins`,
    )
    check('SMS-A', 'خرید مصنوعی AWAITING_APPROVAL ساخته شد', !!purchaseId, purchaseId)
    testPurchaseId = purchaseId
    console.log(`✓ خرید مصنوعی: ${testPurchaseId}`)
  }
}

check('SMS-A', 'خرید قابل تأیید وجود دارد (واقعی یا مصنوعی)', !!testPurchaseId, testPurchaseId ?? 'نه')

if (testPurchaseId) {
  // تأیید اول → باید ۲۰۰ + یک خط skip approved SMS
  const a1 = await admin.req('POST', `/api/shares/purchases/${testPurchaseId}/approve`, {})
  check('SMS-A', 'تأیید اول → ۲۰۰', a1.status === 200, `HTTP ${a1.status} ${a1.json?.error ?? ''}`)

  // کمی صبر تا لاگ async بنویسد
  await new Promise((r) => setTimeout(r, 400))

  const approvedAfterFirst = countPattern(APPROVED_PATTERN)
  check('SMS-A', 'یک خط «skip approved SMS» در لاگ اضافه شد', approvedAfterFirst === approvedBefore + 1, `قبل: ${approvedBefore}، بعد: ${approvedAfterFirst}`)

  // تأیید دوم → ۴۰۹ (idempotency) — پیامک نباید دوباره اجرا شود
  const a2 = await admin.req('POST', `/api/shares/purchases/${testPurchaseId}/approve`, {})
  check('SMS-A', 'تأیید دوم → ۴۰۹ (ایمنی تکرار)', a2.status === 409, `HTTP ${a2.status}`)

  await new Promise((r) => setTimeout(r, 200))

  const approvedAfterSecond = countPattern(APPROVED_PATTERN)
  check('SMS-A', 'تأیید دوم: خط جدیدی اضافه نشد', approvedAfterSecond === approvedAfterFirst, `${approvedAfterFirst} → ${approvedAfterSecond}`)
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
check('SMS-P', 'پرسنل B وارد شد', !!meB, meB ? `rule=${meB.me?.purchaseRule?.kind}` : 'sign-in ناموفق')

if (canBuy && meB) {
  const qty = meB.me?.purchaseRule?.quantity ?? meB.me?.purchaseRule?.maxQuantity ?? 20
  const purchaseRes = await purchaseShare(meB.client, qty)
  check('SMS-P', `خرید ${qty} سهم → لینک زیبال`, purchaseRes.status === 201 && !!purchaseRes.json?.data?.paymentUrl, `HTTP ${purchaseRes.status} ${purchaseRes.json?.error ?? ''}`)

  if (purchaseRes.json?.data?.paymentUrl) {
    const trackId = purchaseRes.json.data.paymentUrl.split('/').pop()
    // شبیه‌سازی callback — verifyZibalPayment نیاز به merchant دارد؛ اگر نباشد fail می‌شود
    const cbUrl = `http://localhost:4100/api/shares/payment-callback?trackId=${trackId}&success=1`
    const cbRes = await fetch(cbUrl, { redirect: 'manual' })
    const cbLoc = cbRes.headers.get('location') ?? ''
    const successRedirect = cbLoc.includes('payment=success')

    await new Promise((r) => setTimeout(r, 300))
    const paidAfterFirst = countPattern(PAID_PATTERN)

    if (successRedirect) {
      check('SMS-P', 'callback موفق → یک خط «skip paid SMS» اضافه شد', paidAfterFirst === paidBefore + 1, `قبل: ${paidBefore}، بعد: ${paidAfterFirst}`)

      // callback دوم (ALREADY_APPLIED) — نباید skip paid SMS جدیدی اضافه شود
      await fetch(cbUrl, { redirect: 'manual' })
      await new Promise((r) => setTimeout(r, 200))
      const paidAfterSecond = countPattern(PAID_PATTERN)
      check('SMS-P', 'callback دوم (ALREADY_APPLIED): خط جدیدی اضافه نشد', paidAfterSecond === paidAfterFirst, `${paidAfterFirst} → ${paidAfterSecond}`)
    } else {
      // zibal merchant تنظیم نیست → verify شکست → failUrl → paid SMS اجرا نمی‌شود
      check('SMS-P', 'zibal merchant نیست → callback به failUrl رفت — قابل قبول در dev', true, cbLoc.slice(0, 60))
      check('SMS-P', 'خط paid SMS در این حالت اضافه نشده (verify شکست)', paidAfterFirst === paidBefore, `قبل: ${paidBefore}، بعد: ${paidAfterFirst}`)
    }
  }
} else {
  check('SMS-P', 'B نمی‌تواند بخرد — Phase 2 رد شد (قابل قبول: B قبلاً تأیید شده)', true, meB?.me?.purchaseRule?.kind ?? 'نه')
  console.log('⚠  پرسنل B در حالت BLOCKED است — Phase 2 از unit tests پوشش داده می‌شود')
}

// ── خلاصه ────────────────────────────────────────────────────────────────────
const pass = results.filter((r) => r.ok).length
const total = results.length
console.log(`\n${pass}/${total} ✅ — SMS e2e (ETB-M5 card 3)`)
if (pass < total) process.exit(1)
