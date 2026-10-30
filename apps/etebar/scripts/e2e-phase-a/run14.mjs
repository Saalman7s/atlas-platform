// Scenarios 1–4 (mock KYC) up to the Zibal gateway URL; payments finished separately in the browser.
import { check, results, sql } from './lib.mjs'
import { P } from './setup.mjs'
import { register, signIn, completeProfile, sharesMe, purchase, state, save } from './flow.mjs'

const fmt = (r) => JSON.stringify(r)

// ── KYC negative (mock 0010000011 = شاهکار NOT_MATCHED) ─────────────
if (!process.env.SKIP_REG) {
  const { v } = await register('K', 'K')
  check('K', 'K: شاهکار ناموفق ⇒ ثبت‌نام رد (enforce)', v.status !== 200, `HTTP ${v.status} ${v.json?.error}`)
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
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} ✅`)
