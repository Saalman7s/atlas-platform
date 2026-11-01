// lib/ai/__checks__/console-bridge.check.ts — card ۴۹'s acceptance check
// (۱۰): the three pure functions `console-bridge.ts` exports —
// `timelineLineToChatEvent`, `isTerminalSessionState`, `shouldWakeFirst` —
// with no DB, no HTTP, no running session-console.
//
// کارت ۶۹ addendum: `resolveConsoleSendTarget` اکنون `instance` می‌خواهد —
// دو سرور ساختگی روی پورت ۱۴۰۶۹/۱۴۰۷۰ (همان الگوی `lib/console/
// __checks__/instances.check.ts`، `server.close()` دقیق در پایان) ثابت
// می‌کنند که هیچ fan-out ی بی‌نمونه‌ای رخ نمی‌دهد: نمونه‌ی B فقط سشن B را
// می‌بیند، نمونه‌ی A فقط سشن A را.
//
//   node_modules/.bin/tsx lib/ai/__checks__/console-bridge.check.ts
import http from 'node:http'
import { timelineLineToChatEvent, isTerminalSessionState, shouldWakeFirst, resolveConsoleSendTarget } from '../console-bridge'
import type { ConsoleInstance } from '@/lib/console/types'

let failed = false
function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

// ── timelineLineToChatEvent ────────────────────────────────────────────
{
  const textEvent = timelineLineToChatEvent({ at: '2026-01-01T00:00:00Z', text: 'سلام' })
  check(
    'a line with text ⇒ text_delta carrying that exact text',
    textEvent?.type === 'text_delta' && (textEvent as { text: string }).text === 'سلام',
  )

  const stateEvent = timelineLineToChatEvent({ at: '2026-01-01T00:00:00Z', state: 'working', detail: 'در حال نوشتن' })
  check(
    'a state/detail-only line ⇒ tool_event named session_state carrying both',
    stateEvent?.type === 'tool_event' &&
      (stateEvent as { name: string }).name === 'session_state' &&
      (stateEvent as { data?: { state?: string; detail?: string } }).data?.state === 'working' &&
      (stateEvent as { data?: { state?: string; detail?: string } }).data?.detail === 'در حال نوشتن',
  )

  const detailOnlyEvent = timelineLineToChatEvent({ at: '2026-01-01T00:00:00Z', detail: 'فقط detail' })
  check('a detail-only line (no state) ⇒ still a tool_event, never dropped', detailOnlyEvent?.type === 'tool_event')

  const emptyEvent = timelineLineToChatEvent({ at: '2026-01-01T00:00:00Z' })
  check('a line with neither text nor state/detail ⇒ null, never an empty frame', emptyEvent === null)

  const emptyTextEvent = timelineLineToChatEvent({ at: '2026-01-01T00:00:00Z', text: '' })
  check('a line with an empty-string text ⇒ null, not a blank text_delta', emptyTextEvent === null)

  // text wins over state when a line somehow carries both (never seen in
  // practice, but the function must have one deterministic answer).
  const bothEvent = timelineLineToChatEvent({ at: '2026-01-01T00:00:00Z', text: 'متن', state: 'working' })
  check('a line with both text and state ⇒ text_delta takes priority', bothEvent?.type === 'text_delta')
}

// ── isTerminalSessionState ──────────────────────────────────────────────
{
  check('idle ⇒ terminal (a finished turn, even though DESIGN.md calls it "live")', isTerminalSessionState('idle'))
  check('done ⇒ terminal', isTerminalSessionState('done'))
  check('stopped ⇒ terminal', isTerminalSessionState('stopped'))
  check('failed ⇒ terminal', isTerminalSessionState('failed'))
  check('blocked ⇒ terminal (no way to answer a prompt from this bridge, v1)', isTerminalSessionState('blocked'))
  check('working ⇒ NOT terminal', !isTerminalSessionState('working'))
  check('undefined ⇒ NOT terminal', !isTerminalSessionState(undefined))
  check('an unrecognised future state string ⇒ NOT terminal (fails open to "keep polling", not "stop early")', !isTerminalSessionState('some-future-state'))
}

// ── shouldWakeFirst ──────────────────────────────────────────────────────
{
  check('state=working ⇒ already alive, no wake needed', shouldWakeFirst({ state: 'working', pid: undefined }) === false)
  check('a numeric pid, regardless of state ⇒ already alive, no wake needed', shouldWakeFirst({ state: 'done', pid: 4242 }) === false)
  check('state=done, no pid ⇒ needs a wake first', shouldWakeFirst({ state: 'done', pid: undefined }) === true)
  check('state=stopped, no pid ⇒ needs a wake first', shouldWakeFirst({ state: 'stopped', pid: undefined }) === true)
  check('state=blocked, no pid ⇒ needs a wake first', shouldWakeFirst({ state: 'blocked', pid: undefined }) === true)
}

// ── resolveConsoleSendTarget — per-instance fan-out (کارت ۶۹) ───────────
const PORT_A = 14069
const PORT_B = 14070

function makeFakeConsole(station: string, shortId: string): http.Server {
  return http.createServer((req, res) => {
    if (req.url?.startsWith('/sessions')) {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ sessions: [{ station, id: shortId, state: 'working', pid: 4242 }] }))
      return
    }
    res.writeHead(404)
    res.end()
  })
}

async function listen(server: http.Server, port: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
}

async function close(server: http.Server): Promise<void> {
  await new Promise<void>((resolve) => server.close(() => resolve()))
}

async function runResolveConsoleSendTargetChecks() {
  const serverA = makeFakeConsole('stA', 'aaaaaaaa')
  const serverB = makeFakeConsole('stB', 'bbbbbbbb')
  await listen(serverA, PORT_A)
  await listen(serverB, PORT_B)

  const instanceA: ConsoleInstance = { key: 'a', baseUrl: `http://127.0.0.1:${PORT_A}`, token: 'tok-a' }
  const instanceB: ConsoleInstance = { key: 'b', baseUrl: `http://127.0.0.1:${PORT_B}`, token: 'tok-b' }
  const audit = { actorUserId: 'u1', actorIp: null, userAgent: null }

  try {
    const foundOnB = await resolveConsoleSendTarget({
      station: 'stB',
      short: 'bbbbbbbb',
      rawUnlockToken: null,
      userId: 'u1',
      audit,
      instance: instanceB,
    })
    check(
      'instance B + its own station/short ⇒ session found (requires_unlock, not session_not_found)',
      foundOnB.kind === 'requires_unlock',
      JSON.stringify(foundOnB),
    )

    const notFoundOnA = await resolveConsoleSendTarget({
      station: 'stB',
      short: 'bbbbbbbb',
      rawUnlockToken: null,
      userId: 'u1',
      audit,
      instance: instanceA,
    })
    check(
      'instance A + B\'s station/short ⇒ session_not_found (A never sees B\'s sessions)',
      notFoundOnA.kind === 'session_not_found',
      JSON.stringify(notFoundOnA),
    )

    const foundOnA = await resolveConsoleSendTarget({
      station: 'stA',
      short: 'aaaaaaaa',
      rawUnlockToken: null,
      userId: 'u1',
      audit,
      instance: instanceA,
    })
    check(
      'instance A + its own station/short ⇒ session found (requires_unlock)',
      foundOnA.kind === 'requires_unlock',
      JSON.stringify(foundOnA),
    )

    const notFoundOnB = await resolveConsoleSendTarget({
      station: 'stA',
      short: 'aaaaaaaa',
      rawUnlockToken: null,
      userId: 'u1',
      audit,
      instance: instanceB,
    })
    check(
      'instance B + A\'s station/short ⇒ session_not_found (B never sees A\'s sessions)',
      notFoundOnB.kind === 'session_not_found',
      JSON.stringify(notFoundOnB),
    )
  } finally {
    await close(serverA)
    await close(serverB)
  }
}

runResolveConsoleSendTargetChecks().then(() => {
  if (failed) {
    console.error('\nconsole-bridge.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('\nconsole-bridge.check.ts: all cases PASS')
})
