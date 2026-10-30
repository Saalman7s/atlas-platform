// Per-persona flow: register (verify+KYC → OTP → register) → OTP sign-in → profile → shares/me → purchase
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { Client, check, latestOtp, sql } from './lib.mjs'
import { P } from './setup.mjs'

const STATE = process.env.E2E_STATE ?? '/tmp/etebar-e2e-state.json'
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {}
const save = () => writeFileSync(STATE, JSON.stringify(state, null, 2))

// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

export async function register(key, sc) {
  const p = P[key]
  const c = new Client(key)
  const v = await c.req('POST', '/api/auth/personnel/verify', {
    mode: 'CODE', personnelCode: p.code, nationalCode: p.nc, firstName: p.first, lastName: p.last,
    mobile: p.mobile, birthDate: p.bd, consent: true,
  })
  if (!check(sc, `${key}: مرحله‌ی ۱ ثبت‌نام + احراز (mock)`, v.status === 200, `HTTP ${v.status} ${v.json?.error ?? ''}`)) return { c, v }
  const otp = await c.req('POST', '/api/auth/personnel/send-otp', { personnelId: v.json.personnelId, mobile: p.mobile, nationalCode: p.nc, birthDate: p.bd })
  check(sc, `${key}: ارسال OTP (dev-mode، ردیف در جدول OTP)`, otp.status === 200, `HTTP ${otp.status}`)
  const code = latestOtp(p.mobile)
  const r = await c.req('POST', '/api/auth/personnel/register', {
    personnelId: v.json.personnelId, mobile: p.mobile, otpCode: code, password: 'Test-123456', nationalCode: p.nc, birthDate: p.bd,
  })
  check(sc, `${key}: ثبت‌نام با OTP از دیتابیس`, r.status === 201, `HTTP ${r.status} ${r.json?.error ?? ''}`)
  const snap = sql(`select "identityVerifiedAt" is not null, "mobileVerifiedAt" is not null from "Personnel" where "nationalCode"='${p.nc}'`)
  check(sc, `${key}: snapshot احراز (هویت|موبایل) روی پرسنل`, snap === 't|t', snap)
  return { c, v, r }
}

export async function signIn(key, sc) {
  const p = P[key]
  const c = new Client(key)
  const s = await c.req('POST', '/api/auth/login-otp/send', { phone: p.mobile })
  const u = await c.signIn('otp', { phone: p.mobile, code: latestOtp(p.mobile) })
  check(sc, `${key}: ورود با OTP`, s.status === 200 && u?.role === 'PERSONNEL', `send HTTP ${s.status}, role ${u?.role}`)
  return c
}

export async function completeProfile(c, key, sc) {
  const urls = []
  for (const name of ['id-booklet', 'national-card']) {
    const fd = new FormData()
    fd.set('file', new Blob([PNG], { type: 'image/png' }), `${name}.png`)
    fd.set('bucket', 'personnel')
    const up = await c.req('POST', '/api/upload', undefined, { form: fd })
    check(sc, `${key}: آپلود تصویر ${name} (MinIO)`, up.status === 200 && up.json?.success, `HTTP ${up.status} ${JSON.stringify(up.json).slice(0, 160)}`)
    urls.push(up.json?.data?.url ?? up.json?.url ?? up.json?.data?.path)
  }
  const patch = await c.req('PATCH', '/api/personnel/me', {
    fatherName: 'پدرآزمون', idBookletNumber: '12345', idIssuePlace: 'مشهد', workPlace: 'ستاد مشهد',
    address: 'نشانی آزمایشی', postalCode: '9100000000', emergencyPhone: '09990009999',
    idBookletImageUrl: urls[0], nationalCardImageUrl: urls[1],
  })
  check(sc, `${key}: تکمیل پروفایل عضویت`, patch.status === 200, `HTTP ${patch.status} ${JSON.stringify(patch.json).slice(0, 160)}`)
}

export async function sharesMe(c) {
  const m = await c.req('GET', '/api/shares/me')
  return m.json?.data
}

export async function purchase(c, quantity) {
  return c.req('POST', '/api/shares/purchase', { quantity })
}

export { state, save }
