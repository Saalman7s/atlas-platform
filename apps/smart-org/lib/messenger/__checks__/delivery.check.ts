// lib/messenger/__checks__/delivery.check.ts — card 8a's acceptance check,
// extended in card 12 (fixes-0821) for Rubika: a real RUBIKA_BOT send, its
// `aux_data.start_id` link flow, and the string `cursorText` cursor.
// Exercises the scenarios the cards' `must:` bullets list, faking Safir, the
// Bale bot and the Rubika bot over a local HTTP server (the `*_BASE_URL` env
// override room already built into delivery.ts/sync.ts for exactly this, see
// their own comments — no dependency-injection parameter needed for those
// steps) and SMS by swapping `smsConfigManager`'s in-memory app config
// (a plain Map, safe to mutate between scenarios — see helpers.ts).
//
// Needs a real DB row for `MessengerLink`/`MessengerLinkToken` (`userId` has
// an FK to `User`, `onDelete: Cascade`) — creates one throwaway `User`
// (never a fixture login) and deletes it (and so, by cascade, every row
// this check created) in a `finally`. Run via the prisma-aware tsx binary,
// with `SMART_ORG_DATABASE_URL` already in the shell env:
//
//   ../../packages/core/database/node_modules/.bin/tsx lib/messenger/__checks__/delivery.check.ts
//
// 🔴 security, beyond the cards' own scenario lists: this check also wraps
// `console.log` for its whole run and asserts, at the end, that no log line
// ever contained an OTP code or a fake token/secret used below — the exact
// thing delivery.ts's and sync.ts's own top comments promise never happens.
import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { smsConfigManager } from '@atlas/sms'
import { db } from '@/lib/db'
import { deliverLoginCode } from '../delivery'
import { syncUpdates } from '../sync'
import { newLoginLinkPayload } from '../link'

let failed = false
function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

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

const BALE_TOKEN = 'bale-delivery-check-token'
const RUBIKA_TOKEN = 'rubika-delivery-check-token'
const SAFIR_SECRET = 'safir-delivery-check-secret'

interface SendCall {
  chatId: string
  text: string
}

async function main(): Promise<void> {
  // --- secrets-never-logged guard, for the whole run ----------------------
  const loggedLines: string[] = []
  const codesUsed = ['111111', '222222', '333333', '444444', '555555']
  const secretsUsed = [BALE_TOKEN, RUBIKA_TOKEN, SAFIR_SECRET]
  const originalLog = console.log
  console.log = (...args: unknown[]) => {
    loggedLines.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '))
    originalLog(...args)
  }

  // --- fake Safir / Bale-bot / Rubika-bot server --------------------------
  let safirShouldFail = false
  let baleSendShouldFail = false
  const baleSendCalls: SendCall[] = []
  const baleGetUpdatesOffsets: unknown[] = []
  let baleUpdatesToReturn: unknown[] = []
  const rubikaSendCalls: SendCall[] = []
  const rubikaGetUpdatesOffsetIds: unknown[] = []
  let rubikaUpdatesToReturn: unknown[] = []
  let rubikaNextOffsetIdToReturn: string | undefined

  const server = createServer(async (req, res) => {
    const body = await readBody(req)
    const url = req.url ?? ''

    // Safir's token endpoint posts `application/x-www-form-urlencoded`
    // (OAuth2 client-credentials), everything else here posts JSON.
    let parsed: Record<string, unknown> = {}
    if (body && url !== '/auth/token') {
      try {
        parsed = JSON.parse(body) as Record<string, unknown>
      } catch {
        parsed = {}
      }
    }

    if (url === '/auth/token') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ access_token: 'safir-check-access-token', expires_in: 3600 }))
      return
    }
    if (url === '/send_otp') {
      if (safirShouldFail) {
        res.writeHead(429, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ message: 'سهمیه سفیر بله تمام شده' }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ balance: 42 }))
      return
    }

    const balePrefix = `/bot${BALE_TOKEN}/`
    if (url.startsWith(balePrefix)) {
      const method = url.slice(balePrefix.length)
      if (method === 'sendMessage') {
        if (baleSendShouldFail) {
          res.writeHead(400, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ ok: false, description: 'ارسال ناموفق بود' }))
          return
        }
        baleSendCalls.push({ chatId: String(parsed.chat_id), text: String(parsed.text) })
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: true, result: { message_id: 1 } }))
        return
      }
      if (method === 'getUpdates') {
        baleGetUpdatesOffsets.push(parsed.offset)
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: true, result: baleUpdatesToReturn }))
        return
      }
    }

    // Rubika Bot API v3: `POST /v3/<token>/<method>`, envelope `{ status, data }`
    // (not Bale's `{ ok, result }`) — packages/core/messenger/src/providers/rubika-bot.ts.
    const rubikaPrefix = `/v3/${RUBIKA_TOKEN}/`
    if (url.startsWith(rubikaPrefix)) {
      const method = url.slice(rubikaPrefix.length)
      if (method === 'sendMessage') {
        rubikaSendCalls.push({ chatId: String(parsed.chat_id), text: String(parsed.text) })
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ status: 'OK', data: { message_id: '1' } }))
        return
      }
      if (method === 'getUpdates') {
        rubikaGetUpdatesOffsetIds.push(parsed.offset_id)
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(
          JSON.stringify({
            status: 'OK',
            data: {
              updates: rubikaUpdatesToReturn,
              ...(rubikaNextOffsetIdToReturn !== undefined ? { next_offset_id: rubikaNextOffsetIdToReturn } : {}),
            },
          }),
        )
        return
      }
    }

    res.writeHead(404)
    res.end()
  })

  const port = await listen(server)
  const baseUrl = `http://127.0.0.1:${port}`

  const user = await db.user.create({
    data: { mobile: `delivery-check-${Date.now()}`, fullName: 'Delivery Check Fixture (throwaway)' },
  })
  const mobile = '09120000099'
  let origCursor: Awaited<ReturnType<typeof db.messengerCursor.findUnique>> = null
  let origRubikaCursor: Awaited<ReturnType<typeof db.messengerCursor.findUnique>> = null

  try {
    // --- 1) Safir success ⇒ via SAFIR ------------------------------------
    process.env.SMART_ORG_BALE_SAFIR_CLIENT_ID = 'safir-check-client-id'
    process.env.SMART_ORG_BALE_SAFIR_CLIENT_SECRET = SAFIR_SECRET
    process.env.SMART_ORG_BALE_SAFIR_BASE_URL = baseUrl
    delete process.env.SMART_ORG_BALE_BOT_TOKEN
    delete process.env.SMART_ORG_BALE_BOT_USERNAME
    delete process.env.SMART_ORG_RUBIKA_BOT_TOKEN
    delete process.env.SMART_ORG_RUBIKA_BOT_USERNAME

    const r1 = await deliverLoginCode({ userId: user.id, mobile, code: codesUsed[0], channel: 'BALE' })
    check('1) Safir succeeds ⇒ via SAFIR', r1.ok === true && r1.via === 'SAFIR', JSON.stringify(r1))

    // --- 2) Safir error + user has a Bale link ⇒ via BALE_BOT -----------
    safirShouldFail = true
    process.env.SMART_ORG_BALE_BOT_TOKEN = BALE_TOKEN
    process.env.SMART_ORG_BALE_BOT_USERNAME = 'delivery_check_bot'
    process.env.SMART_ORG_BALE_BOT_BASE_URL = baseUrl
    await db.messengerLink.create({ data: { userId: user.id, platform: 'BALE', chatId: 'chat-has-link' } })

    const r2 = await deliverLoginCode({ userId: user.id, mobile, code: codesUsed[1], channel: 'BALE' })
    check(
      '2) Safir error + user has link ⇒ via BALE_BOT, sent to the linked chat',
      r2.ok === true &&
        r2.via === 'BALE_BOT' &&
        r2.attempts[0].step === 'SAFIR' &&
        r2.attempts[0].result === 'error' &&
        baleSendCalls.length === 1 &&
        baleSendCalls[0].chatId === 'chat-has-link' &&
        baleSendCalls[0].text.includes(codesUsed[1]),
      JSON.stringify(r2),
    )

    // --- 2b) Safir error + Bale bot error + user has a Rubika link ⇒ via
    //         RUBIKA_BOT (card 12 `افزوده`: "سفیر و بله خطا ⇒ RUBIKA_BOT با پیوند") ---
    baleSendShouldFail = true
    process.env.SMART_ORG_RUBIKA_BOT_TOKEN = RUBIKA_TOKEN
    process.env.SMART_ORG_RUBIKA_BOT_USERNAME = 'delivery_check_rubika_bot'
    process.env.SMART_ORG_RUBIKA_BOT_BASE_URL = baseUrl
    await db.messengerLink.create({ data: { userId: user.id, platform: 'RUBIKA', chatId: 'chat-rubika-has-link' } })

    const r2b = await deliverLoginCode({ userId: user.id, mobile, code: 'rr2222', channel: 'BALE' })
    check(
      '2b) Safir error + Bale bot error + Rubika link ⇒ via RUBIKA_BOT, sent to the linked chat',
      r2b.ok === true &&
        r2b.via === 'RUBIKA_BOT' &&
        r2b.attempts.find((a) => a.step === 'SAFIR')?.result === 'error' &&
        r2b.attempts.find((a) => a.step === 'BALE_BOT')?.result === 'error' &&
        rubikaSendCalls.length === 1 &&
        rubikaSendCalls[0].chatId === 'chat-rubika-has-link' &&
        rubikaSendCalls[0].text.includes('rr2222'),
      JSON.stringify(r2b),
    )

    baleSendShouldFail = false
    await db.messengerLink.delete({ where: { userId_platform: { userId: user.id, platform: 'RUBIKA' } } })

    // --- 3) Safir error + no link ⇒ Rubika rejected (no env) ⇒ via SMS ---
    await db.messengerLink.delete({ where: { userId_platform: { userId: user.id, platform: 'BALE' } } })
    delete process.env.SMART_ORG_RUBIKA_BOT_TOKEN
    delete process.env.SMART_ORG_RUBIKA_BOT_USERNAME
    smsConfigManager.registerApp({ appName: 'smart-org', defaultConfig: { apiKey: 'x', devMode: true } })

    const r3 = await deliverLoginCode({ userId: user.id, mobile, code: codesUsed[2], channel: 'BALE' })
    const rubikaAttempt3 = r3.attempts.find((a) => a.step === 'RUBIKA_BOT')
    check(
      '3) Safir error, no Bale link ⇒ BALE_BOT rejected (no-link), Rubika rejected (no-env) ⇒ via SMS',
      r3.ok === true &&
        r3.via === 'SMS' &&
        r3.attempts.find((a) => a.step === 'BALE_BOT')?.result === 'rejected' &&
        rubikaAttempt3?.result === 'rejected',
      JSON.stringify(r3),
    )

    // --- 4) workspace channel SMS ⇒ chain is SMS only ---------------------
    const r4 = await deliverLoginCode({ userId: user.id, mobile, code: codesUsed[3], channel: 'SMS' })
    check(
      '4) channel SMS ⇒ chain is [SMS] only, via SMS',
      r4.attempts.length === 1 && r4.attempts[0].step === 'SMS' && r4.ok === true && r4.via === 'SMS',
      JSON.stringify(r4),
    )

    // --- 5) every step fails ⇒ ok:false, Persian error --------------------
    delete process.env.SMART_ORG_BALE_BOT_TOKEN
    delete process.env.SMART_ORG_BALE_BOT_USERNAME
    smsConfigManager.registerApp({ appName: 'smart-org', defaultConfig: { apiKey: '', devMode: false } })

    const r5 = await deliverLoginCode({ userId: user.id, mobile, code: codesUsed[4], channel: 'BALE' })
    check(
      '5) every step fails ⇒ ok:false, via null, Persian error, all 4 steps attempted',
      r5.ok === false &&
        r5.via === null &&
        r5.error === 'ارسال کد ممکن نشد' &&
        r5.attempts.length === 4 &&
        r5.attempts.every((a) => a.result !== 'ok'),
      JSON.stringify(r5),
    )

    // restore SMS dev-mode fallback for anything below
    smsConfigManager.registerApp({ appName: 'smart-org', defaultConfig: { apiKey: '', devMode: true } })

    // --- 6) shared-bot rules: no ack on a small batch, reject non-`so`
    //        payloads silently, never process the same update twice --------
    process.env.SMART_ORG_BALE_BOT_TOKEN = BALE_TOKEN
    process.env.SMART_ORG_BALE_BOT_USERNAME = 'delivery_check_bot'
    process.env.SMART_ORG_BALE_BOT_BASE_URL = baseUrl
    delete process.env.SMART_ORG_BALE_BOT_SHARED // default SHARED=1

    // `MessengerCursor` is one global row per platform (by design — one
    // shared Bale bot for the whole app, see sync.ts's own top comment), not
    // scoped to this check's throwaway user. A second run of this check
    // must not be fooled by whatever offset a previous run (or the real
    // app) left behind, and must leave that row exactly as found —
    // restored in `finally` below.
    origCursor = await db.messengerCursor.findUnique({ where: { platform: 'BALE' } })
    const base = origCursor ? Number(origCursor.offset) : 0

    const payload = newLoginLinkPayload()
    await db.messengerLinkToken.create({
      data: { userId: user.id, platform: 'BALE', payload, expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
    })

    const nowSec = Math.floor(Date.now() / 1000)
    baleUpdatesToReturn = [
      { update_id: base + 1, message: { text: `/start ${payload}`, chat: { id: 'chat-sync-ours' }, date: nowSec } },
      // foreign payload (shaback's own bot on the same shared Bale bot) — no
      // `so` prefix, same shape otherwise. Must be rejected silently.
      { update_id: base + 2, message: { text: '/start abcd1234abcd1234', chat: { id: 'chat-sync-foreign' }, date: nowSec } },
    ]
    baleSendCalls.length = 0
    baleGetUpdatesOffsets.length = 0

    await syncUpdates('BALE')

    const linkRow = await db.messengerLink.findUnique({
      where: { userId_platform: { userId: user.id, platform: 'BALE' } },
    })
    const tokenAfter = await db.messengerLinkToken.findUnique({ where: { payload } })
    check(
      '6a) valid `so`-prefixed /start ⇒ MessengerLink created for the right chat',
      linkRow?.chatId === 'chat-sync-ours',
      JSON.stringify(linkRow),
    )
    check('6b) reply sent only to the linked chat', baleSendCalls.length === 1 && baleSendCalls[0].chatId === 'chat-sync-ours')
    check('6c) foreign (non-`so`) payload gets no reply and no link', !baleSendCalls.some((c) => c.chatId === 'chat-sync-foreign'))
    check('6d) small batch (< 90) ⇒ getUpdates never called with an explicit offset (no ack)', baleGetUpdatesOffsets.every((o) => o === undefined))
    check('6e) link token marked used', !!tokenAfter?.usedAt)

    // Re-sync the *same* batch, as a shared bot still serving unacknowledged
    // updates would — the cursor (not the token's usedAt) must stop this
    // from running twice.
    baleSendCalls.length = 0
    await syncUpdates('BALE')
    check('6f) re-syncing the same batch ⇒ not processed twice (cursor, not just usedAt)', baleSendCalls.length === 0)

    // --- 6g/6h) batch ≥ 90 ⇒ ack fires, but only past the stale (>15min)
    // update — its `update_id` (base+3) is deliberately *lower* than every
    // fresh item's (base+10..base+98), so an implementation that acked up
    // to the batch's overall max `update_id` instead of the stale-only max
    // would fail 6h.
    const staleDateSec = nowSec - 20 * 60
    const bigBatch: unknown[] = [
      { update_id: base + 3, message: { text: 'قدیمی', chat: { id: 'noise-stale' }, date: staleDateSec } },
    ]
    for (let i = 0; i < 89; i++) {
      bigBatch.push({ update_id: base + 10 + i, message: { text: 'نامربوط', chat: { id: `noise-${i}` }, date: nowSec } })
    }
    baleUpdatesToReturn = bigBatch
    baleGetUpdatesOffsets.length = 0

    await syncUpdates('BALE')
    check('6g) batch ≥ 90 ⇒ ack call fires with offset = stale update_id + 1', baleGetUpdatesOffsets.includes(base + 4))
    check(
      '6h) ack offset is the stale-only max, not the batch overall max',
      !baleGetUpdatesOffsets.includes(base + 99) && !baleGetUpdatesOffsets.includes(base + 98),
    )

    // --- 7) Rubika sync: MessengerLinkToken + aux_data.start_id ⇒
    //        MessengerLink, linked reply, string cursorText advances, and a
    //        re-sync of the same update doesn't reprocess it (card 12 `افزوده`
    //        scenario list). Rubika's bot is dedicated (no shared-queue ack
    //        dance like Bale's) — see `origCursor`/`base` above for the same
    //        restore pattern, here on the `cursorText` column instead of
    //        `offset`.
    process.env.SMART_ORG_RUBIKA_BOT_TOKEN = RUBIKA_TOKEN
    process.env.SMART_ORG_RUBIKA_BOT_USERNAME = 'delivery_check_rubika_bot'
    process.env.SMART_ORG_RUBIKA_BOT_BASE_URL = baseUrl

    origRubikaCursor = await db.messengerCursor.findUnique({ where: { platform: 'RUBIKA' } })

    const rubikaPayload = newLoginLinkPayload()
    await db.messengerLinkToken.create({
      data: { userId: user.id, platform: 'RUBIKA', payload: rubikaPayload, expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
    })

    rubikaUpdatesToReturn = [{ chat_id: 'chat-rubika-sync', new_message: { aux_data: { start_id: rubikaPayload } } }]
    rubikaNextOffsetIdToReturn = 'rubika-cursor-1'
    rubikaSendCalls.length = 0
    rubikaGetUpdatesOffsetIds.length = 0

    await syncUpdates('RUBIKA')

    const rubikaLinkRow = await db.messengerLink.findUnique({
      where: { userId_platform: { userId: user.id, platform: 'RUBIKA' } },
    })
    const rubikaTokenAfter = await db.messengerLinkToken.findUnique({ where: { payload: rubikaPayload } })
    const rubikaCursorAfter = await db.messengerCursor.findUnique({ where: { platform: 'RUBIKA' } })

    check(
      '7a) Rubika update with aux_data.start_id ⇒ MessengerLink created for the right chat',
      rubikaLinkRow?.chatId === 'chat-rubika-sync',
      JSON.stringify(rubikaLinkRow),
    )
    check('7b) Rubika link token marked used', !!rubikaTokenAfter?.usedAt)
    check(
      '7c) linked reply sent to the Rubika chat',
      rubikaSendCalls.length === 1 && rubikaSendCalls[0].chatId === 'chat-rubika-sync' && rubikaSendCalls[0].text === 'حساب شما به دستیار سازمان در روبیکا وصل شد ✅',
      JSON.stringify(rubikaSendCalls),
    )
    check(
      '7d) MessengerCursor(RUBIKA).cursorText advanced',
      rubikaCursorAfter?.cursorText === 'rubika-cursor-1',
      `cursorText=${rubikaCursorAfter?.cursorText}`,
    )

    // Re-sync the same update, as a Rubika server that hadn't moved its own
    // offset yet might — the token's `usedAt` (set in 7b), not an update_id
    // cursor like Bale's, must stop this from sending the reply twice.
    rubikaSendCalls.length = 0
    await syncUpdates('RUBIKA')
    check('7e) re-syncing the same update ⇒ not processed twice (link token usedAt)', rubikaSendCalls.length === 0)
  } finally {
    await close(server)
    await db.messengerLinkToken.deleteMany({ where: { userId: user.id } }).catch(() => undefined)
    await db.messengerLink.deleteMany({ where: { userId: user.id } }).catch(() => undefined)
    await db.user.delete({ where: { id: user.id } }).catch(() => undefined)
    // Restore the global Bale cursor to exactly what it was before this
    // check touched it — real traffic (or another run of this check) must
    // not see our synthetic offset.
    if (origCursor) {
      await db.messengerCursor.update({ where: { platform: 'BALE' }, data: { offset: origCursor.offset } }).catch(() => undefined)
    } else {
      await db.messengerCursor.deleteMany({ where: { platform: 'BALE' } }).catch(() => undefined)
    }
    // Same restore, for the global Rubika cursor row this check's section 7 advances.
    if (origRubikaCursor) {
      await db.messengerCursor.update({ where: { platform: 'RUBIKA' }, data: { cursorText: origRubikaCursor.cursorText } }).catch(() => undefined)
    } else {
      await db.messengerCursor.deleteMany({ where: { platform: 'RUBIKA' } }).catch(() => undefined)
    }
    await db.$disconnect()
    console.log = originalLog
  }

  // --- secrets-never-logged, across every scenario above ------------------
  // Scoped to this card's own structured log lines (`delivery.ts`'s
  // `[login-code-delivery]`, `sync.ts`'s `[messenger-sync]`) — not every
  // line any dependency happens to print. `@atlas/sms`'s `SMSIRProvider`
  // dev-mode fallback logs the real OTP code to console by design (outside
  // this card's paths, pre-existing on every app that uses it); flagged in
  // the report, not asserted against here.
  const ownLines = loggedLines.filter((line) => line.startsWith('[login-code-delivery]') || line.startsWith('[messenger-sync]'))
  for (const secret of [...codesUsed, ...secretsUsed]) {
    const leaked = ownLines.find((line) => line.includes(secret))
    check(`no [login-code-delivery]/[messenger-sync] line ever contains secret/code ${secret.slice(0, 6)}…`, leaked === undefined, leaked)
  }

  if (failed) {
    console.error('delivery check: FAILED')
    process.exitCode = 1
  } else {
    console.log('delivery check: all assertions passed')
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
