import assert from 'node:assert/strict'
import test from 'node:test'
import { createAuthOptions } from '@atlas/auth'

type OtpProvider = { options: { id: string; authorize: (credentials: Record<string, string>, request: unknown) => Promise<unknown> } }

function fixture() {
  const otp = { id: 'otp-1', mobile: '09123456789', code: '123456', expiresAt: new Date(Date.now() + 60_000), isUsed: false, attempts: 0 }
  const db = {
    oTP: {
      async findFirst() { return { ...otp } },
      async updateMany({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) {
        if (otp.isUsed || otp.expiresAt <= new Date() || otp.attempts >= 3 || where.id !== otp.id) return { count: 0 }
        if (data.isUsed === true) otp.isUsed = true
        if (data.attempts && typeof data.attempts === 'object') otp.attempts += 1
        return { count: 1 }
      },
    },
    user: {
      async findFirst() { return { id: 'user-1', name: 'Test', email: null, phone: otp.mobile, password: null, role: 'OPERATOR', organizationId: null, isActive: true } },
      async update() { return {} },
    },
  }
  const options = createAuthOptions({
    db: db as never,
    normalizeOtpCredentials(phone, code) {
      return phone === '۰۹۱۲۳۴۵۶۷۸۹' && code === '۱۲۳۴۵۶'
        ? { phone: '09123456789', code: '123456' }
        : { phone: phone.trim(), code: code.trim() }
    },
  })
  const provider = options.providers.find((item) => (item as unknown as OtpProvider).options.id === 'otp') as unknown as OtpProvider
  return { otp, authorize: provider.options.authorize }
}

test('OTP login counts wrong guesses and refuses attempts after the limit', async () => {
  const { otp, authorize } = fixture()
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await assert.rejects(authorize({ phone: otp.mobile, code: '000000' }, {}))
  }
  assert.equal(otp.attempts, 3)
  await assert.rejects(authorize({ phone: otp.mobile, code: otp.code }, {}))
  assert.equal(otp.isUsed, false)
})

test('OTP login consumes the code atomically so concurrent sign-ins cannot both succeed', async () => {
  const { otp, authorize } = fixture()
  const outcomes = await Promise.allSettled([
    authorize({ phone: '۰۹۱۲۳۴۵۶۷۸۹', code: '۱۲۳۴۵۶' }, {}),
    authorize({ phone: '۰۹۱۲۳۴۵۶۷۸۹', code: '۱۲۳۴۵۶' }, {}),
  ])
  assert.equal(outcomes.filter((result) => result.status === 'fulfilled').length, 1)
  assert.equal(otp.isUsed, true)
})
