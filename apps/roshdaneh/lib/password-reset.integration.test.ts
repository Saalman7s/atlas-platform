import { randomInt, randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as verifyOtp } from '@/app/api/auth/password/forgot/verify-otp/route'
import { POST as resetPassword } from '@/app/api/auth/password/forgot/reset/route'
import { db } from '@/lib/db'

const code = '374163'
let mobile: string
let userId: string | undefined
let otpId: string | undefined

function request(body: object) {
  return new Request('http://localhost/api/auth/password/forgot', { method: 'POST', body: JSON.stringify(body) })
}

beforeEach(async () => {
  userId = undefined
  otpId = undefined
  vi.stubEnv('NEXTAUTH_SECRET', 'local-verification-password-reset-test-fixture')
  mobile = `09${randomInt(100_000_000, 1_000_000_000)}`
  const username = `reset-test-${randomUUID()}`
  const user = await db.user.create({ data: { phone: mobile, username, email: `${username}@example.com`, password: '!' } })
  userId = user.id
  const otp = await db.oTP.create({ data: { mobile, code, expiresAt: new Date(Date.now() + 60_000) } })
  otpId = otp.id
})

afterEach(async () => {
  vi.unstubAllEnvs()
  if (userId) await db.user.deleteMany({ where: { id: userId } })
  if (otpId) await db.oTP.deleteMany({ where: { id: otpId } })
})

describe('تنظیم دوبارهٔ رمز عبور', () => {
  it('از هر کد فقط یک مجوز بازنشانی صادر می‌شود', async () => {
    const results = await Promise.all([verifyOtp(request({ mobile, code })), verifyOtp(request({ mobile, code }))])
    expect(results.map(({ status }) => status).sort()).toEqual([200, 400])
  })

  it('مصرف مجوز و تغییر رمز با هم انجام می‌شوند و درخواست دوم رد می‌شود', async () => {
    const issued = await verifyOtp(request({ mobile, code }))
    expect(issued.status).toBe(200)
    const { resetToken } = await issued.json()
    const passwords = ['independent-test-password-one', 'independent-test-password-two']
    const results = await Promise.all(passwords.map((password) => resetPassword(request({ mobile, resetToken, password }))))

    expect(results.map(({ status }) => status).sort()).toEqual([200, 400])
    const accepted = passwords[results.findIndex(({ status }) => status === 200)]!
    const user = await db.user.findUniqueOrThrow({ where: { phone: mobile }, select: { password: true } })
    expect(await bcrypt.compare(accepted, user.password)).toBe(true)
    expect((await resetPassword(request({ mobile, resetToken, password: 'different-retry-password' }))).status).toBe(400)
  })
})
