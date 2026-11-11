import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { BaleSafirProvider, normalizeMobile } from '../providers/bale-safir'
import { sendOtpWithFallback } from '../otp-chain'
import type { OTPParams, BulkSMSParams, SMSProvider, SMSResponse } from '../types'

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
    assert.ok(failed.error?.includes('سهمیه روزانه تمام شده'), 'the server error message should be surfaced in Persian')
    assert.ok(!failed.error?.includes('test-secret'), 'the client secret must never appear in the error message')
    sendShouldFail = false

    // unsupported methods return the fixed "not supported" shape
    const bulk = await provider.sendBulk({ mobiles: ['09123456789'], message: 'x' } satisfies BulkSMSParams)
    assert.equal(bulk.success, false, 'sendBulk is not supported by the bale-safir provider')
    assert.equal(bulk.error, 'پشتیبانی نمی‌شود', 'the unsupported-method error message should be the fixed Persian string')

    // (۴) bale → sms fallback chain -----------------------------------------------
    let smsSendCalls = 0
    const fakeSmsProvider: SMSProvider = {
    async sendOTP(_params: OTPParams): Promise<SMSResponse> {
      smsSendCalls++
      return { success: true, message: 'sms sent' }
    },
    async sendBulk(_params: BulkSMSParams): Promise<SMSResponse> {
      return { success: false, error: 'not used in this check' }
    },
    }

    const failingBaleProvider: SMSProvider = {
    async sendOTP(): Promise<SMSResponse> {
      return { success: false, error: 'bale is down' }
    },
    async sendBulk(): Promise<SMSResponse> {
      return { success: false, error: 'not used in this check' }
    },
    }

    const chained = await sendOtpWithFallback({
    primary: failingBaleProvider,
    fallback: fakeSmsProvider,
    mobile: '09123456789',
    code: '444444',
    })
    assert.equal(chained.success, true, 'the fallback chain should succeed when the sms fallback succeeds')
    assert.equal(chained.channel, 'sms', 'channel should report sms when bale failed and sms picked up the OTP')
    assert.equal(smsSendCalls, 1, 'the fake sms provider should be invoked exactly once on bale failure')

    const noPrimary = await sendOtpWithFallback({ fallback: fakeSmsProvider, mobile: '09123456789', code: '555555' })
    assert.equal(noPrimary.channel, 'sms', 'a missing primary should go straight to the fallback')

    const bothFail = await sendOtpWithFallback({ primary: failingBaleProvider, mobile: '09123456789', code: '666666' })
    assert.equal(bothFail.success, false, 'no fallback available should result in failure')
    assert.equal(bothFail.channel, null, 'channel should be null when nothing succeeded')

    console.log('✅ @atlas/sms: bale-safir provider + bale→sms otp fallback chain — all assertions passed')
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})