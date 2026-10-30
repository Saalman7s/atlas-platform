// Scenarios 1–4 (mock KYC) up to the Zibal gateway URL; payments finished separately in the browser.
// Scenarios OR-1–OR-3: off-roster registration + admin approval flow.
import { Client, check, nationalCode, latestOtp, results, sql } from './lib.mjs'
import { P } from './setup.mjs'
import { register, signIn, completeProfile, sharesMe, purchase, state, save } from './flow.mjs'

const fmt = (r) => JSON.stringify(r)

// ── KYC negative (mock 0010000011 = شاهکار NOT_MATCHED) ─────────────
if (!process.env.SKIP_REG) {
  const { v } = await register('K', 'K')
  check('K', 'K: شاهکار ناموفق ⇒ ثبت‌نام رد (همیشه enforce)', v.status !== 200, `HTTP ${v.status} ${v.json?.error}`)
  const checks = sql(`select count(*) from "IdentityCheck" ic join "Personnel" p on p.id=ic."personnelId" where p."nationalCode"='${P.K.nc}'`)
  check('K', 'K: IdentityCheck ثبت شد', Number(checks) > 0, `ردیف‌ها: ${checks}`)
}

for (const [key, sc] of [['A', '1'], ['B', '2'], ['C', '3'], ['D', '4']]) {
  if (!process.env.SKIP_REG) await register(key, sc)
  const c = await signIn(key, sc)
  let me = await sharesMe(c)
  check(sc, `${key}: پیش از پروفایل، خرید بسته (PROFILE_INCOMPLETE)`, me?.shareEligibility?.reason === 'PROFILE_INCOMPLETE', me?.shareEligibility?.reason)
  await completeProfile(c, key, sc)
  me = await sharesMe(c)
  console.log(`   ${key}: quantity=${me?.quantity} rule=${fmt(me?.purchaseRule)} eligibility=${fmt(me?.shareEligibility)}`)
  state[key] = { cookies: [...c.jar] }

  if (key === 'A') {
    check('1', 'A: ۱۰ سهم پس از دو برابرسازی ⇒ باید دقیقاً ۱۰ بخرد', me?.purchaseRule?.kind === 'EXACT' && me.purchaseRule.quantity === 10, fmt(me?.purchaseRule))
    const wrong = await purchase(c, 20)
    check('1', 'A: خرید ۲۰ (بیش از مابه‌التفاوت) رد', wrong.status === 400, `HTTP ${wrong.status} ${wrong.json?.error}`)
    const ok = await purchase(c, 10)
    check('1', 'A: خرید ۱۰ ⇒ لینک درگاه زیبال', ok.status === 201 && !!ok.json?.data?.paymentUrl, `HTTP ${ok.status} ${ok.json?.error ?? ''}`)
    state.A.paymentUrl = ok.json?.data?.paymentUrl
  }
  if (key === 'B') {
    check('2', 'B: عضو جدید ⇒ باید دقیقاً ۲۰ بخرد', me?.purchaseRule?.kind === 'EXACT' && me.purchaseRule.quantity === 20, fmt(me?.purchaseRule))
    const ok = await purchase(c, 20)
    check('2', 'B: خرید ۲۰ ⇒ لینک درگاه زیبال', ok.status === 201 && !!ok.json?.data?.paymentUrl, `HTTP ${ok.status} ${ok.json?.error ?? ''}`)
    state.B.paymentUrl = ok.json?.data?.paymentUrl
    const dup = await purchase(c, 20)
    check('2', 'B: خرید دوم هم‌زمان (خرید باز) رد', dup.status === 400, `HTTP ${dup.status} ${dup.json?.error}`)
  }
  if (key === 'C') {
    check('3', 'C: ۲۰ سهم پس از دو برابرسازی ⇒ خرید بسته (BLOCKED)', me?.purchaseRule?.kind === 'BLOCKED', fmt(me?.purchaseRule))
    const no = await purchase(c, 1)
    check('3', 'C: خرید ۱ سهم رد', no.status === 400, `HTTP ${no.status} ${no.json?.error}`)
    check('3', 'C: ثبت‌نام و احراز کامل', me?.shareEligibility?.ok === true, fmt(me?.shareEligibility))
  }
  if (key === 'D') {
    check('4', 'D: ۳۰ سهم ⇒ خرید بسته (BLOCKED)', me?.purchaseRule?.kind === 'BLOCKED', fmt(me?.purchaseRule))
    const no = await purchase(c, 1)
    check('4', 'D: خرید آنلاین بالای ۲۰ رد', no.status === 400, `HTTP ${no.status} ${no.json?.error}`)
  }
}
save()

// ── سناریوهای خارج از فهرست (OR-1 تا OR-3) ──────────────────────────────
// پرسونای OR: کد ملی خارج از فهرست پرسنل، داده‌ی ساختگی
const OR = { nc: nationalCode('990000006'), mobile: '09990000006', bd: '1375/06/15' }

// OR-1: تنظیم خاموش (پیش‌فرض setup) ⇒ verify باید 404 + NOT_IN_ROSTER برگرداند
{
  const c = new Client('OR-1')
  const v = await c.req('POST', '/api/auth/personnel/verify', {
    nationalCode: OR.nc, birthDate: OR.bd, mobile: OR.mobile, consent: true,
  })
  check('OR-1', 'خارج از فهرست + تنظیم خاموش ⇒ 404 NOT_IN_ROSTER', v.status === 404 && v.json?.error === 'NOT_IN_ROSTER', `HTTP ${v.status} error=${v.json?.error}`)
}

// OR-2: تنظیم روشن + ADMIN ⇒ ثبت‌نام کامل، وضعیت PENDING، identify ⇒ 423
const admin2 = new Client('admin-or')
await admin2.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
const putOn = await admin2.req('PUT', '/api/settings', {
  settings: [
    { key: 'registration.allowOffRoster', value: 'true' },
    { key: 'registration.offRosterApproval', value: 'ADMIN' },
  ],
})
check('OR-2', 'روشن کردن ثبت‌نام خارج از فهرست با ADMIN', putOn.status === 200, `HTTP ${putOn.status}`)

let orPersonnelId = null
{
  const c = new Client('OR-2-reg')
  const v = await c.req('POST', '/api/auth/personnel/verify', {
    nationalCode: OR.nc, birthDate: OR.bd, mobile: OR.mobile, consent: true,
  })
  check('OR-2', 'خارج از فهرست + تنظیم روشن ⇒ verify 200', v.status === 200, `HTTP ${v.status} error=${v.json?.error ?? ''}`)
  orPersonnelId = v.json?.personnelId
  if (orPersonnelId) {
    const otp = await c.req('POST', '/api/auth/personnel/send-otp', {
      personnelId: orPersonnelId, mobile: OR.mobile, nationalCode: OR.nc, birthDate: OR.bd,
    })
    check('OR-2', 'send-otp برای خارج از فهرست', otp.status === 200, `HTTP ${otp.status}`)
    const code = latestOtp(OR.mobile)
    const r = await c.req('POST', '/api/auth/personnel/register', {
      personnelId: orPersonnelId, mobile: OR.mobile, otpCode: code, password: 'Test-123456',
      nationalCode: OR.nc, birthDate: OR.bd,
    })
    check('OR-2', 'ثبت‌نام خارج از فهرست کامل شد (201)', r.status === 201, `HTTP ${r.status} error=${r.json?.error ?? ''}`)
  }
  const status = sql(`select "registrationApprovalStatus" from "Personnel" where "nationalCode"='${OR.nc}'`)
  check('OR-2', 'registrationApprovalStatus = PENDING', status === 'PENDING', `status: ${status}`)

  // identify باید 423 برگرداند (گیت ورود)
  const id = await c.req('POST', '/api/auth/identify', { phone: OR.mobile })
  check('OR-2', 'identify برای PENDING ⇒ 423', id.status === 423, `HTTP ${id.status} reason=${id.json?.reason ?? id.json?.error ?? ''}`)
}

// OR-3: تأیید مدیر ⇒ identify ⇒ 200 ⇒ ورود با رمز موفق
if (orPersonnelId) {
  const patchRes = await admin2.req('PATCH', `/api/personnel/registration-approvals/${orPersonnelId}`, {
    action: 'APPROVE',
  })
  check('OR-3', 'تأیید مدیر ⇒ 200', patchRes.status === 200, `HTTP ${patchRes.status} error=${patchRes.json?.error ?? ''}`)

  const idAfter = await new Client('OR-3-id').req('POST', '/api/auth/identify', { phone: OR.mobile })
  check('OR-3', 'identify پس از تأیید ⇒ 200 + exists=true', idAfter.status === 200 && idAfter.json?.exists === true, `HTTP ${idAfter.status} exists=${idAfter.json?.exists}`)

  const cSignIn = new Client('OR-3-signin')
  const u = await cSignIn.signIn('password', { identifier: OR.mobile, password: 'Test-123456' })
  check('OR-3', 'ورود با رمز پس از تأیید ⇒ role=PERSONNEL', u?.role === 'PERSONNEL', `role: ${u?.role}`)
}

// بازگرداندن تنظیم خارج از فهرست به پیش‌فرض
const putOff = await admin2.req('PUT', '/api/settings', {
  settings: [{ key: 'registration.allowOffRoster', value: 'false' }],
})
check('OR-3', 'بازگرداندن registration.allowOffRoster به false', putOff.status === 200, `HTTP ${putOff.status}`)

console.log(`\n${results.filter((r) => r.ok).length}/${results.length} ✅`)
