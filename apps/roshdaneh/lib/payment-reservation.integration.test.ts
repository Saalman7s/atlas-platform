import { randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestZibalPayment, type ZibalRequestResult } from '@aatilis/zibal'
import { db } from '@/bonyad/lib/db'
import { startPayment } from '@/bonyad/lib/payments/service'

vi.mock('@aatilis/zibal', () => ({ requestZibalPayment: vi.fn() }))
vi.mock('@/bonyad/lib/payment-config', () => ({ isZibalConfigured: () => true }))

let organizationId: string | undefined
let userId: string | undefined

afterEach(async () => {
  if (organizationId) await db.organization.deleteMany({ where: { id: organizationId } })
  if (userId) await db.user.deleteMany({ where: { id: userId } })
})

describe('رزرو درگاه برای ثبت‌نام اعتکاف', () => {
  it('تا پایان ساخت یا تعیین وضعیت تراکنش قبلی لینک تازه نمی‌سازد', async () => {
    const key = randomUUID()
    const organization = await db.organization.create({ data: { name: 'سازمان آزمایشی پرداخت', slug: key } })
    organizationId = organization.id
    const user = await db.user.create({ data: { name: 'عضو آزمایشی', email: `${key}@example.com`, password: '!', organizationId } })
    userId = user.id
    const now = new Date()
    const program = await db.itekafProgram.create({
      data: {
        organizationId, slug: key, title: 'برنامهٔ آزمایشی',
        startsAt: new Date(now.getTime() + 86_400_000), endsAt: new Date(now.getTime() + 172_800_000),
        registrationOpensAt: now, registrationClosesAt: new Date(now.getTime() + 43_200_000),
      },
    })
    const application = await db.itekafApplication.create({
      data: { organizationId, programId: program.id, userId, status: 'APPROVED' },
    })
    const trackId = `fixture-${key}`
    const paymentUrl = `https://gateway.zibal.ir/start/${trackId}`
    const gateway = Promise.withResolvers<ZibalRequestResult>()
    vi.mocked(requestZibalPayment).mockReturnValueOnce(gateway.promise)
    const input = {
      organizationId, userId, amountRial: 1200, description: 'پرداخت آزمایشی', purpose: 'ITEKAF',
      programId: program.id, applicationId: application.id,
      callbackPath: '/api/itekaf/payment-callback', requestUrl: 'http://localhost/api/itekaf/payments',
    }

    const first = startPayment(input)
    try {
      await vi.waitFor(() => expect(requestZibalPayment).toHaveBeenCalledTimes(1))
      await expect(startPayment(input)).resolves.toMatchObject({ ok: false, status: 409 })
    } finally {
      gateway.resolve({ ok: true, trackId, paymentUrl })
      await expect(first).resolves.toMatchObject({ ok: true, paymentUrl, reused: false })
    }
    await expect(startPayment(input)).resolves.toMatchObject({ ok: true, paymentUrl, reused: true })
    await expect(startPayment({ ...input, amountRial: 1300 })).resolves.toMatchObject({ ok: false, status: 409 })
    expect(await db.paymentTransaction.count({ where: { applicationId: application.id } })).toBe(1)
    expect(requestZibalPayment).toHaveBeenCalledTimes(1)
  })
})
