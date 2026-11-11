import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { createRubikaBot } from '../providers/rubika-bot'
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

const TOKEN = 'rubika-super-secret-token-xyz'

async function main(): Promise<void> {
  let lastSendChatId: string | undefined
  let lastSendText: string | undefined
  let lastGetUpdatesOffsetId: unknown
  let getUpdatesShouldFail = false
  let nextOffsetIdToReturn: string | undefined

  const server = createServer(async (req, res) => {
    const body = await readBody(req)
    const parsed = body ? (JSON.parse(body) as Record<string, unknown>) : {}
    const prefix = `/v3/${TOKEN}/`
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
      res.end(JSON.stringify({ status: 'OK', data: { message_id: '1' } }))
      return
    }

    if (method === 'getUpdates') {
      lastGetUpdatesOffsetId = parsed.offset_id
      if (getUpdatesShouldFail) {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ status: `INVALID_TOKEN ${TOKEN}` }))
        return
      }
      const data: Record<string, unknown> = { updates: [] }
      if (nextOffsetIdToReturn !== undefined) data.next_offset_id = nextOffsetIdToReturn
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ status: 'OK', data }))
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
    const bot = createRubikaBot({ token: TOKEN, username: 'AiOrgBot', baseUrl })

    // --- sendMessage -----------------------------------------------------
    await bot.sendMessage('42', 'کد ورود شما: 1234')
    assert.equal(lastSendChatId, '42', 'sendMessage should post the given chat_id')
    assert.equal(lastSendText, 'کد ورود شما: 1234', 'sendMessage should post the given text')

    // --- getUpdates(offset) + nextCursor (opaque string, not derivable from updates) ---
    nextOffsetIdToReturn = 'opaque-cursor-abc'
    const updates = await bot.getUpdates('99')
    assert.deepEqual(updates, [], 'getUpdates should return the (empty) result array')
    assert.equal(lastGetUpdatesOffsetId, '99', 'getUpdates should forward offset as offset_id')
    assert.equal(bot.nextCursor?.(), 'opaque-cursor-abc', 'nextCursor should expose next_offset_id from the last call')

    // when the server omits next_offset_id (no pending updates), nextCursor must not keep a stale value
    nextOffsetIdToReturn = undefined
    await bot.getUpdates()
    assert.equal(bot.nextCursor?.(), undefined, 'nextCursor should clear when the server omits next_offset_id')

    // --- parseStart: aux_data.start_id (Rubika's own `?st=` deep-link channel) ---
    const payload = newLinkPayload()
    assert.ok(isValidPayload(payload), 'newLinkPayload must produce a payload isValidPayload accepts')

    const startViaAuxData = bot.parseStart({
      chat_id: '555',
      new_message: {
        text: '',
        sender_id: '777',
        aux_data: { start_id: payload },
      },
    })
    assert.ok(startViaAuxData, 'parseStart should recognise aux_data.start_id as the payload')
    assert.equal(startViaAuxData?.chatId, '555')
    assert.equal(startViaAuxData?.payload, payload)
    assert.equal(startViaAuxData?.from?.id, 777, 'numeric-looking sender_id should become from.id')

    // --- parseStart: /start <payload> typed as a literal command (fallback) ---
    const startViaCommand = bot.parseStart({
      chat_id: '555',
      new_message: { text: `/start ${payload}`, sender_id: '777' },
    })
    assert.ok(startViaCommand, 'parseStart should recognise a /start <payload> command')
    assert.equal(startViaCommand?.payload, payload)

    // --- parseStart: bare payload as the message text (short-code fallback) ---
    const startViaBareText = bot.parseStart({
      chat_id: '555',
      new_message: { text: payload, sender_id: '777' },
    })
    assert.ok(startViaBareText, 'parseStart should recognise the payload typed verbatim')
    assert.equal(startViaBareText?.payload, payload)

    // --- parseStart: sender_id that is not numeric-looking -> from is omitted, not NaN ---
    const startWithOpaqueSender = bot.parseStart({
      chat_id: '555',
      new_message: { text: payload, sender_id: 'b0BRUU0146780e43343bad5c98389634' },
    })
    assert.ok(startWithOpaqueSender)
    assert.equal(startWithOpaqueSender?.from, undefined, 'a non-numeric sender_id must not produce from: { id: NaN }')

    // --- parseStart: plain text is not a start event ---------------------
    const notStart = bot.parseStart({
      chat_id: '555',
      new_message: { text: 'سلام', sender_id: '777' },
    })
    assert.equal(notStart, null, 'parseStart should return null for a non-start message')

    // --- parseStart: no new_message at all (e.g. a StartedBot-type update with no message yet) ---
    const noMessage = bot.parseStart({ chat_id: '555' })
    assert.equal(noMessage, null, 'parseStart should return null when there is no new_message to read')

    // --- deepLink: `?st=`, Rubika's own query-param name (not Bale's `?start=`) ---
    assert.equal(bot.deepLink(payload), `https://rubika.ir/AiOrgBot?st=${payload}`)

    // --- HTTP/API error: status != 'OK' -> Persian message, token never present -------------
    getUpdatesShouldFail = true
    await assert.rejects(
      () => bot.getUpdates(),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.ok(/ربات روبیکا/.test(error.message), 'error should be a Persian message')
        assert.ok(!error.message.includes(TOKEN), 'error message must never contain the token')
        return true
      }
    )
    getUpdatesShouldFail = false

    // --- factory: RUBIKA delegates to createRubikaBot --------------------------
    const viaFactory = createMessengerBot('RUBIKA', { token: TOKEN, username: 'AiOrgBot', baseUrl })
    assert.equal(viaFactory.deepLink('x'.repeat(8)), `https://rubika.ir/AiOrgBot?st=${'x'.repeat(8)}`)
  }

  console.log('rubika-bot check: all assertions passed')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
