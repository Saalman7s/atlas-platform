import crypto from 'crypto'

// Minimal Web Push sender (RFC 8291 aes128gcm + RFC 8292 VAPID), built on
// Node's crypto only, so the app needs no extra dependency.

export type PushSubscriptionKeys = { endpoint: string; p256dh: string; auth: string }
export type PushMessage = { title: string; body: string; url?: string }

const b64url = (buf: Buffer) => buf.toString('base64url')
const fromB64url = (value: string) => Buffer.from(value, 'base64url')

function vapidConfig() {
  return {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: process.env.VAPID_SUBJECT || 'mailto:admin@roshdaneh.local',
  }
}

export function hasVapidKeys() {
  const { publicKey, privateKey } = vapidConfig()
  return Boolean(publicKey && privateKey)
}

function vapidPrivateKey(privateB64: string) {
  const d = fromB64url(privateB64)
  const ecdh = crypto.createECDH('prime256v1')
  ecdh.setPrivateKey(d)
  const publicKey = ecdh.getPublicKey()
  return crypto.createPrivateKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      d: b64url(d),
      x: b64url(publicKey.subarray(1, 33)),
      y: b64url(publicKey.subarray(33, 65)),
    },
    format: 'jwk',
  })
}

function vapidAuthorization(endpoint: string) {
  const { publicKey, privateKey, subject } = vapidConfig()
  const header = b64url(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const payload = b64url(
    Buffer.from(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: Math.floor(Date.now() / 1000) + 6 * 60 * 60,
        sub: subject,
      }),
    ),
  )
  const signingInput = `${header}.${payload}`
  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: vapidPrivateKey(privateKey),
    dsaEncoding: 'ieee-p1363',
  })
  return `vapid t=${signingInput}.${b64url(signature)}, k=${publicKey}`
}

function hkdf(ikm: Buffer, salt: Buffer, info: Buffer, length: number) {
  return Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, length))
}

function encryptPayload(subscription: PushSubscriptionKeys, payload: Buffer) {
  const userAgentPublic = fromB64url(subscription.p256dh)
  const authSecret = fromB64url(subscription.auth)

  const ecdh = crypto.createECDH('prime256v1')
  ecdh.generateKeys()
  const ephemeralPublic = ecdh.getPublicKey()
  const sharedSecret = ecdh.computeSecret(userAgentPublic)

  const salt = crypto.randomBytes(16)
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), userAgentPublic, ephemeralPublic])
  const prk = hkdf(sharedSecret, authSecret, keyInfo, 32)
  const contentKey = hkdf(prk, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16)
  const nonce = hkdf(prk, salt, Buffer.from('Content-Encoding: nonce\0'), 12)

  const cipher = crypto.createCipheriv('aes-128-gcm', contentKey, nonce)
  const encrypted = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final()])
  const ciphertext = Buffer.concat([encrypted, cipher.getAuthTag()])

  const recordSize = Buffer.alloc(4)
  recordSize.writeUInt32BE(4096, 0)

  return Buffer.concat([salt, recordSize, Buffer.from([ephemeralPublic.length]), ephemeralPublic, ciphertext])
}

export async function sendWebPush(subscription: PushSubscriptionKeys, message: PushMessage) {
  if (!hasVapidKeys()) return { ok: false, gone: false, status: 0 }
  try {
    const body = encryptPayload(subscription, Buffer.from(JSON.stringify(message)))
    const res = await fetch(subscription.endpoint, {
      method: 'POST',
      headers: {
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '3600',
        Authorization: vapidAuthorization(subscription.endpoint),
      },
      body,
      signal: AbortSignal.timeout(5000),
    })
    return { ok: res.ok, gone: res.status === 404 || res.status === 410, status: res.status }
  } catch {
    return { ok: false, gone: false, status: 0 }
  }
}
