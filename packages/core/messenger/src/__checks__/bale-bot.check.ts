import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { createBaleBot } from '../providers/bale-bot'
import { createMessengerBot } from '../factory'
import { newLinkPayload, isValidPayload } from '../payload'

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

const TOKEN = '123456:super-secret-token-abc'

async function main(): Promise<void> {
  let lastSendChatId: string | undefined
  let lastSendText: string | undefined
  let lastGetUpdatesOffset: unknown
  let getUpdatesShouldFail = false

  const server = createServer(async (req, res) => {
    const body = await readBody(req)
    const parsed = body ? (JSON.parse(body) as Record<string, unknown>) : {}
    const prefix = `/bot${TOKEN}/`
    if (!req.url || !req.url.startsWith(prefix)) {
      res.writeHead(404)
      res.end()
      return
    }
    const method = req.url.slice(prefix.length)

    if (method === 'sendMessage') {
      lastSendChatId = String(parsed.chat_id)
      lastSendText = String(parsed.text)
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: true, result: { message_id: 1 } }))
      return
    }

    if (method === 'getUpdates') {
      lastGetUpdatesOffset = parsed.offset
      if (getUpdatesShouldFail) {
        res.writeHead(400, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: false, description: `token mismatch: ${TOKEN}` }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: true, result: [] }))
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
    const bot = createBaleBot({ token: TOKEN, username: 'etebar_bot', baseUrl })

    // --- sendMessage -----------------------------------------------------
    await bot.sendMessage('42', 'کد ورود شما: 1234')
    assert.equal(lastSendChatId, '42', 'sendMessage should post the given chat_id')
    assert.equal(lastSendText, 'کد ورود شما: 1234', 'sendMessage should post the given text')

    // --- getUpdates(offset) ----------------------------------------------
    const updates = await bot.getUpdates(99)
    assert.deepEqual(updates, [], 'getUpdates should return the (empty) result array')
    assert.equal(lastGetUpdatesOffset, 99, 'getUpdates should forward the offset')

    // --- parseStart: valid /start deep link -------------------------------
    const payload = newLinkPayload()
    assert.ok(isValidPayload(payload), 'newLinkPayload must produce a payload isValidPayload accepts')

    const startEvent = bot.parseStart({
      message: {
        text: `/start ${payload}`,
        chat: { id: 555 },
        from: { id: 777, username: 'saeed' },
      },
    })
    assert.ok(startEvent, 'parseStart should recognise a /start <payload> message')
    assert.equal(startEvent?.chatId, '555')
    assert.equal(startEvent?.payload, payload)
    assert.equal(startEvent?.from?.id, 777)
    assert.equal(startEvent?.from?.username, 'saeed')

    // --- parseStart: plain text is not a /start event ---------------------
    const notStart = bot.parseStart({
      message: { text: 'سلام', chat: { id: 555 }, from: { id: 777 } },
    })
    assert.equal(notStart, null, 'parseStart should return null for a non-/start message')

    // --- parseStart: /start with an out-of-shape payload is rejected ------
    const badPayload = bot.parseStart({
      message: { text: '/start a', chat: { id: 555 }, from: { id: 777 } },
    })
    assert.equal(badPayload, null, 'parseStart should reject a payload isValidPayload rejects')

    // --- deepLink -----------------------------------------------------------
    assert.equal(bot.deepLink(payload), `https://ble.ir/etebar_bot?start=${payload}`)

    // --- HTTP/API error: Persian message, token never present -------------
    getUpdatesShouldFail = true
    await assert.rejects(
      () => bot.getUpdates(),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.ok(/ربات بله/.test(error.message), 'error should be a Persian message')
        assert.ok(!error.message.includes(TOKEN), 'error message must never contain the token')
        return true
      }
    )
    getUpdatesShouldFail = false

    // --- factory: RUBIKA without config is rejected (see rubika-bot.check.ts for the happy path) ---
    assert.throws(() => createMessengerBot('RUBIKA'), /پیکربندی/)

    // --- factory: BALE delegates to createBaleBot --------------------------
    const viaFactory = createMessengerBot('BALE', { token: TOKEN, username: 'etebar_bot', baseUrl })
    assert.equal(viaFactory.deepLink('x'.repeat(8)), 'https://ble.ir/etebar_bot?start=xxxxxxxx')
  }

  console.log('bale-bot check: all assertions passed')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
