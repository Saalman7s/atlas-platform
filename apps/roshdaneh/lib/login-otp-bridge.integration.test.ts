import { randomInt, randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/auth/register/verify-otp/route'
import { db as foundation } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'

vi.mock('@/bonyad/lib/account-bridge', () => ({ ensureMirroredAccount: vi.fn() }))

let mobile: string | undefined
let socialUserId: string | undefined
let foundationOtpId: string | undefined

afterEach(async () => {
  if (foundationOtpId) await foundation.oTP.deleteMany({ where: { id: foundationOtpId } })
  if (socialUserId) await social.user.deleteMany({ where: { id: socialUserId } })
  if (mobile) await social.oTP.deleteMany({ where: { mobile } })
})

describe('انتقال کد ورود به پایگاه حساب کاربری', () => {
  it('برای درخواست‌های هم‌زمان حداکثر یک کد ورود ایجاد می‌کند', async () => {
    mobile = `09${randomInt(100_000_000, 1_000_000_000)}`
    const username = `bridge-test-${randomUUID()}`
    const user = await social.user.create({ data: { phone: mobile, username, email: `${username}@example.com`, password: '!' } })
    socialUserId = user.id
    const code = '478135'
    const otp = await foundation.oTP.create({ data: { mobile, code, expiresAt: new Date(Date.now() + 60_000) } })
    foundationOtpId = otp.id
    const verify = () => POST(new Request('http://localhost/api/auth/register/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, code }),
    }))

    const results = await Promise.all([verify(), verify()])
    expect(results.map(({ status }) => status).sort()).toEqual([200, 400])
    expect(await social.oTP.count({ where: { mobile } })).toBe(1)
    expect(await foundation.oTP.findUnique({ where: { id: otp.id } })).toMatchObject({ isUsed: true })
  })
})
