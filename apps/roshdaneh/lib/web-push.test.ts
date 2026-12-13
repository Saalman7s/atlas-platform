import { createECDH, randomBytes } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { areValidPushKeys, isAllowedPushEndpoint, sendWebPush } from '@/lib/web-push'

function keys() {
  const device = createECDH('prime256v1')
  device.generateKeys()
  return { p256dh: device.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ارسال اعلان وب', () => {
  it('فقط مبدأهای مجاز پوش را می‌پذیرد', () => {
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/fixture')).toBe(true)
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com:444/fcm/send/fixture')).toBe(false)
    expect(isAllowedPushEndpoint('https://user@fcm.googleapis.com/fcm/send/fixture')).toBe(false)
    expect(isAllowedPushEndpoint('https://publisher.example/notifications')).toBe(false)
  })

  it('کلید منحنی و اندازهٔ استاندارد اشتراک را بررسی می‌کند', () => {
    const { p256dh, auth } = keys()
    expect(areValidPushKeys(p256dh, auth)).toBe(true)
    expect(areValidPushKeys(p256dh, 'invalid')).toBe(false)
    expect(areValidPushKeys(Buffer.concat([Buffer.from([4]), Buffer.alloc(64)]).toString('base64url'), auth)).toBe(false)
  })

  it('آدرس‌های ذخیره‌شده را دوباره بررسی می‌کند و فرستنده تغییر مسیر را دنبال نمی‌کند', async () => {
    const vapid = createECDH('prime256v1')
    vapid.generateKeys()
    vi.stubEnv('VAPID_PRIVATE_KEY', vapid.getPrivateKey().toString('base64url'))
    vi.stubEnv('VAPID_PUBLIC_KEY', vapid.getPublicKey().toString('base64url'))
    const fetch = vi.fn(async () => new Response(null, { status: 201 }))
    vi.stubGlobal('fetch', fetch)
    const device = keys()

    const result = await sendWebPush({ endpoint: 'https://publisher.example/fixture', ...device }, { title: 'آزمون', body: 'پیام' })
    expect(result.ok).toBe(false)
    expect(fetch).not.toHaveBeenCalled()

    await expect(sendWebPush({ endpoint: 'https://fcm.googleapis.com/fcm/send/fixture', ...device }, { title: 'آزمون', body: 'پیام' }))
      .resolves.toMatchObject({ ok: true })
    expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: 'error' }))
  })
})
