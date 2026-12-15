import { createHmac } from 'node:crypto'

function config() {
  const { CENTRIFUGO_URL: url, CENTRIFUGO_API_KEY: api, CENTRIFUGO_TOKEN_SECRET: secret,
    CENTRIFUGO_SUBSCRIPTION_SECRET: sub, CENTRIFUGO_WS_URL: socket } = process.env
  if (!url || !socket || !api || !secret || !sub || Math.min(api.length, secret.length, sub.length) < 32 || new Set([secret, api, sub]).size < 3) return null
  if (!/^wss:\/\//.test(socket) && !/^ws:\/\/(localhost|127\.0\.0\.1):\d+\//.test(socket)) return null
  return { url, api, secret, sub, socket }
}

function sign(key: string, payload: object) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const data = encode({ typ: 'JWT', alg: 'HS256' }) + '.' + encode(payload)
  return data + '.' + createHmac('sha256', key).update(data).digest('base64url')
}

export const personal = (id: string) => 'user:' + Buffer.from(id).toString('base64url')
export const feed = (org: string, club?: string | null) => 'explore:' + Buffer.from(JSON.stringify([org, club || null])).toString('base64url')

export function credentials(id: string, channels: string[]) {
  const c = config()
  if (!c) return { enabled: false }
  const now = Math.floor(Date.now() / 1000)
  return { enabled: true, url: c.socket, token: sign(c.secret, { sub: id, exp: now + 300 }),
    subscriptions: channels.map(channel => ({ channel, token: sign(c.sub, { sub: id, channel, exp: now + 120 }) })) }
}

// Only a fixed invalidation marker crosses the transport. REST always checks current access.
export async function invalidate(channels: string[]) {
  const c = config()
  if (!c || !channels.length) return
  try {
    const response = await fetch(c.url + '/api/broadcast', { method: 'POST', cache: 'no-store',
      headers: { 'X-API-Key': c.api, 'Content-Type': 'application/json' },
      body: JSON.stringify({ channels: [...new Set(channels)], data: { type: 'changed' } }), signal: AbortSignal.timeout(800) })
    const data = await response.json()
    if (!response.ok || !data.result || data.result.responses?.some((item: { error?: unknown }) => item.error)) throw new Error()
  } catch { console.warn('[messaging] live broadcast unavailable, recover via REST') }
}
