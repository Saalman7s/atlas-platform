// lib/__checks__/login-challenge.check.ts — کارت ۷ب's own acceptance check
// برای «نشست ورود» (رمز عبور ⇒ کد پیامکی ⇒ سشن): خودِ حلقهٔ واسط بین مرحلهٔ
// ۱ و ۲ — نه بررسی رمز عبور/OTP که قبلاً جای خودش تست دارند. بی DB، بی HTTP —
// secret صریح پاس می‌شود، به NEXTAUTH_SECRET محیط وابسته نیست.
//
//   node_modules/.bin/tsx lib/__checks__/login-challenge.check.ts
import { encode } from 'next-auth/jwt'
import { createLoginChallenge, verifyLoginChallenge } from '../auth-login-challenge'

const TEST_SECRET = 'test-secret-at-least-32-characters-long-xx'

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

async function main() {
  // ── مسیر خوب: رمز عبور درست ⇒ نشست ⇒ کد درست ⇒ همان mobile/userId ───
  const token = await createLoginChallenge({ mobile: '09120000001', userId: 'user-1' }, TEST_SECRET)
  const payload = await verifyLoginChallenge(token, TEST_SECRET)
  check(
    'نشست سالم ⇒ همان mobile/userی که createLoginChallenge گرفت',
    payload?.mobile === '09120000001' && payload?.userId === 'user-1',
    JSON.stringify(payload),
  )

  // ── دست‌کاری‌شده ⇒ رد (نه throw) ──────────────────────────────────
  const tampered = token.slice(0, -2) + (token.slice(-2) === 'aa' ? 'bb' : 'aa')
  check('توکن دست‌کاری‌شده ⇒ null (نه کرش)', (await verifyLoginChallenge(tampered, TEST_SECRET)) === null)

  // ── راز غلط ⇒ رد ───────────────────────────────────────────────────
  const wrongSecret = 'a-completely-different-secret-value-xxxxx'
  check('راز غلط ⇒ null', (await verifyLoginChallenge(token, wrongSecret)) === null)

  // ── منقضی (بیش از clockTolerance ی ۱۵ ثانیه‌ی next-auth) ⇒ رد ────────
  const expired = await encode({
    token: { id: 'user-1', mobile: '09120000001', purpose: 'smart-org-login-otp' },
    secret: TEST_SECRET,
    maxAge: -20,
  })
  check('نشست منقضی ⇒ null', (await verifyLoginChallenge(expired, TEST_SECRET)) === null)

  // ── purpose نامربوط (مثلاً توکن سشن اصلی next-auth) ⇒ رد ─────────────
  const wrongPurpose = await encode({
    token: { id: 'user-1', mobile: '09120000001' },
    secret: TEST_SECRET,
    maxAge: 300,
  })
  check('توکن بی purpose درست ⇒ null', (await verifyLoginChallenge(wrongPurpose, TEST_SECRET)) === null)

  if (failed) {
    console.error(`\nlogin-challenge.check.ts: at least one of ${count} cases FAILED`)
    process.exit(1)
  }
  console.log(`\nlogin-challenge.check.ts: all ${count} cases PASS`)
}

main()
