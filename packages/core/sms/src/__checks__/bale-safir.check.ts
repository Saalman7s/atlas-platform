import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { BaleSafirProvider, normalizeMobile } from '../providers/bale-safir'
import type { BulkSMSParams } from '../types'

function listen(server: Server): Promise<number> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (address && typeof address === 'object') resolve(address.port)
    })
  })
}

function close(server: Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()))
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let data = ''
    req.on('data', (chunk) => (data += chunk))
    req.on('end', () => resolve(data))
  })
}

async function main(): Promise<void> {
  // --- fake safir.bale.ai server -----------------------------------------------

  let tokenRequests = 0
  let lastSendPhone: string | undefined
  let lastSendOtp: number | undefined
  let lastAuthHeader: string | undefined
  let sendShouldFail = false

  let lastV3ApiAccessKeyHeader: string | undefined
  let lastV3Body: { bot_id?: unknown; phone_number?: unknown; message_data?: unknown } | undefined
  let v3SendShouldFail = false

  const server = createServer(async (req, res) => {
    const body = await readBody(req)

    if (req.url === '/auth/token') {
      tokenRequests++
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ access_token: 'tok-abc-123', expires_in: 3600 }))
      return
    }

    if (req.url === '/send_otp') {
      lastAuthHeader = req.headers.authorization
      const parsed = JSON.parse(body) as { phone: string; otp: number }
      lastSendPhone = parsed.phone
      lastSendOtp = parsed.otp
      if (sendShouldFail) {
        res.writeHead(429, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ message: 'سهمیه روزانه تمام شده' }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ balance: 1000 }))
      return
    }

    if (req.url === '/send_message') {
      lastV3ApiAccessKeyHeader = req.headers['api-access-key'] as string | undefined
      lastV3Body = JSON.parse(body) as typeof lastV3Body
      if (v3SendShouldFail) {
        res.writeHead(401, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ message: 'کلید نامعتبر است' }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ balance: 500 }))
      return
    }

    res.writeHead(404)
    res.end()
  })

  const port = await listen(server)
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    await runAssertions()
  } finally {
    await close(server)
  }

  async function runAssertions(): Promise<void> {

    // apiKey is required by the shared SMSConfig shape (sms-ir/melipayamak still
    // need it as a mandatory field) but unused by the bale-safir provider itself.
    const provider = new BaleSafirProvider({
    apiKey: 'unused-for-bale-safir',
    clientId: 'test-client',
    clientSecret: 'test-secret',
    apiUrl: baseUrl,
    })

    // (۱) token fetched once, reused across calls -------------------------------
    const first = await provider.sendOTP({ mobile: '09123456789', code: '111111' })
    assert.equal(first.success, true, 'first sendOTP against the fake server should succeed')
    assert.equal(first.balance, 1000, 'a successful send_otp should surface the balance from the server response')
    const second = await provider.sendOTP({ mobile: '09123456789', code: '222222' })
    assert.equal(second.success, true, 'second sendOTP against the fake server should succeed')
    assert.equal(tokenRequests, 1, 'the access token should be fetched once and reused for the second call')
    assert.ok(lastAuthHeader?.startsWith('Bearer tok-abc-123'), 'send_otp must carry the cached token as a Bearer header')
    assert.equal(lastSendOtp, 222222, 'the otp code must be sent as a number, not a string')

    // (۲) mobile normalization ----------------------------------------------------
    assert.equal(normalizeMobile('09123456789'), '989123456789', '09xxxxxxxxx should normalize to 98xxxxxxxxxx')
    assert.equal(normalizeMobile('+989123456789'), '989123456789', '+98xxxxxxxxxx should normalize to 98xxxxxxxxxx')
    assert.equal(normalizeMobile('0098 912 345 6789'), '989123456789', '0098 with spaces should normalize to 98xxxxxxxxxx')
    assert.equal(lastSendPhone, '989123456789', 'the provider should send the normalized phone, not the raw mobile')

    // (۳) 4xx from send_otp -> success:false, server message surfaced, no secret leak
    sendShouldFail = true
    const failed = await provider.sendOTP({ mobile: '09123456789', code: '333333' })
    assert.equal(failed.success, false, 'a 4xx from send_otp should produce success:false')
    assert.equal(failed.balance, undefined, 'a failed send_otp should not fabricate a balance')
    assert.ok(failed.error?.includes('سهمیه روزانه تمام شده'), 'the server error message should be surfaced in Persian')
    assert.ok(!failed.error?.includes('test-secret'), 'the client secret must never appear in the error message')
    sendShouldFail = false

    // unsupported methods return the fixed "not supported" shape
    const bulk = await provider.sendBulk({ mobiles: ['09123456789'], message: 'x' } satisfies BulkSMSParams)
    assert.equal(bulk.success, false, 'sendBulk is not supported by the bale-safir provider')
    assert.equal(bulk.error, 'پشتیبانی نمی‌شود', 'the unsupported-method error message should be the fixed Persian string')

    // (۴) v3 mode — apiKey + botId, no token round-trip ---------------------------
    const v3Provider = new BaleSafirProvider({
      apiKey: 'test-api-access-key',
      botId: 42,
      apiUrl: baseUrl,
    })

    const v3First = await v3Provider.sendOTP({ mobile: '09123456789', code: '654321' })
    assert.equal(v3First.success, true, 'v3 sendOTP against the fake server should succeed')
    assert.equal(v3First.balance, 500, 'a successful v3 send should surface the balance from the server response')
    assert.equal(lastV3ApiAccessKeyHeader, 'test-api-access-key', 'v3 must send the key as the api-access-key header, not a Bearer token')
    assert.equal(lastV3Body?.bot_id, 42, 'v3 body must carry bot_id as a number')
    assert.equal(lastV3Body?.phone_number, '989123456789', 'v3 body must carry the normalized phone as phone_number')
    assert.deepEqual(
      lastV3Body?.message_data,
      { otp_message: { otp: '654321' } },
      'v3 body must nest the otp under message_data.otp_message.otp'
    )

    // (۵) 4xx from v3 send_message -> success:false, Persian message, no key leak
    v3SendShouldFail = true
    const v3Failed = await v3Provider.sendOTP({ mobile: '09123456789', code: '111111' })
    assert.equal(v3Failed.success, false, 'a 4xx from v3 send_message should produce success:false')
    assert.ok(v3Failed.error?.includes('کلید نامعتبر است'), 'the v3 server error message should be surfaced in Persian')
    assert.ok(!v3Failed.error?.includes('test-api-access-key'), 'the v3 api-access-key must never appear in the error message')
    v3SendShouldFail = false

    // (۶) constructor guard — neither v2 nor v3 credentials given
    assert.throws(
      () => new BaleSafirProvider({ apiUrl: baseUrl }),
      /v2|v3|clientId|botId/,
      'missing credentials for both modes should throw, naming both modes'
    )

    console.log('✅ @atlas/sms: bale-safir provider — all assertions passed')
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
