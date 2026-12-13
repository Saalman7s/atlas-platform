import { createECDH, randomBytes, randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/push/subscribe/route'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

const endpoint = `https://fcm.googleapis.com/fcm/send/test-${randomUUID()}`

function fixtureKeys() {
  const device = createECDH('prime256v1')
  device.generateKeys()
  return { p256dh: device.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') }
}

function sessionFor(id: string) {
  vi.mocked(getServerSession).mockResolvedValue({
    expires: new Date(Date.now() + 60_000).toISOString(),
    user: { id, name: 'Test', email: 'test@example.com', role: 'OPERATOR' },
  })
}

function request(keys: ReturnType<typeof fixtureKeys>) {
  return new NextRequest('http://localhost/api/push/subscribe', { method: 'POST', body: JSON.stringify({ endpoint, keys }) })
}

afterEach(async () => {
  await db.pushSubscription.deleteMany({ where: { endpoint } })
})

describe('دسترسی به اشتراک پوش', () => {
  it('جابجایی حساب روی همان مرورگر به کلیدهای اشتراک نیاز دارد', async () => {
    const owner = randomUUID()
    const secondUser = randomUUID()
    const device = fixtureKeys()
    sessionFor(owner)
    expect((await POST(request(device))).status).toBe(200)

    sessionFor(secondUser)
    expect((await POST(request(fixtureKeys()))).status).toBe(409)
    await expect(db.pushSubscription.findUnique({ where: { endpoint } })).resolves.toMatchObject({ userId: owner })

    expect((await POST(request(device))).status).toBe(200)
    await expect(db.pushSubscription.findUnique({ where: { endpoint } })).resolves.toMatchObject({ userId: secondUser })
  })
})
