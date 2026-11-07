// lib/console/__checks__/instances.check.ts — card ۶۱'s own acceptance
// check: `listConsoleInstances`/`getConsoleInstance` (instances.ts) +
// `getSessions`/`getSessionsFor` (client.ts) wired together, with no live
// session-console — two inline fake HTTP servers on scratch ports
// ۱۴۰۶۱/۱۴۰۶۲, closed by their own `server.close()` (exact handle, never
// a port/pattern kill) at the end.
//
//   npx tsx apps/smart-org/lib/console/__checks__/instances.check.ts
import http from 'node:http'
import { getSessions, getSessionsFor } from '../client'
import { getConsoleInstance, listConsoleInstances } from '../instances'

let failed = false
function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

const PORT_A = 14061
const PORT_B = 14062

type FakeConsole = { server: http.Server; setMode: (mode: 'ok' | 'fail') => void }

/** A fake session-console `/sessions` endpoint that echoes the
 * `Authorization` header it received back inside the row's `detail`
 * field (`ConsoleSessionRow.detail` is a free-form string, untouched by
 * `getSessions`) — the acceptance test for "هر درخواست هدر Authorization
 * ی خودش را می‌برد" is then a plain equality on the client's own return
 * value, no reaching into server internals. */
function makeFakeConsole(label: string): FakeConsole {
  let mode: 'ok' | 'fail' = 'ok'
  const server = http.createServer((req, res) => {
    if (!req.url?.startsWith('/sessions')) {
      res.writeHead(404)
      res.end()
      return
    }
    if (mode === 'fail') {
      res.writeHead(500, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: 'boom' }))
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ sessions: [{ station: label, id: '1', detail: req.headers.authorization ?? '' }] }))
  })
  return { server, setMode: (m) => { mode = m } }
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

function clearInstanceEnv() {
  delete process.env.SMART_ORG_CONSOLE_INSTANCES
  delete process.env.SMART_ORG_CONSOLE_INSTANCE_TOKENS
  delete process.env.SESSION_CONSOLE_URL
  delete process.env.SESSION_CONSOLE_TOKEN
}

async function main() {
  const a = makeFakeConsole('a')
  const b = makeFakeConsole('b')
  await listen(a.server, PORT_A)
  await listen(b.server, PORT_B)

  try {
    // ── scenario 1: two instances, two tokens, each request carries its
    // own Authorization header ──────────────────────────────────────────
    clearInstanceEnv()
    process.env.SMART_ORG_CONSOLE_INSTANCES = `a=http://127.0.0.1:${PORT_A},b=http://127.0.0.1:${PORT_B}`
    process.env.SMART_ORG_CONSOLE_INSTANCE_TOKENS = 'a=tok-a,b=tok-b'

    const rows1 = listConsoleInstances()
    check('two instances configured ⇒ exactly two rows', rows1.length === 2, `got ${rows1.length}`)

    const instA = getConsoleInstance('a')
    const instB = getConsoleInstance('b')
    check('getConsoleInstance("a") found, baseUrl matches server A', instA?.baseUrl === `http://127.0.0.1:${PORT_A}`)
    check('getConsoleInstance("b") found, baseUrl matches server B', instB?.baseUrl === `http://127.0.0.1:${PORT_B}`)

    const sessionsA = instA ? await getSessions(instA) : []
    const sessionsB = instB ? await getSessions(instB) : []
    check('request to instance A echoes instance A\'s own token', sessionsA[0]?.detail === 'Bearer tok-a', sessionsA[0]?.detail)
    check('request to instance B echoes instance B\'s own token (not A\'s)', sessionsB[0]?.detail === 'Bearer tok-b', sessionsB[0]?.detail)

    // ── scenario 2: a key with no token ⇒ dropped + named warn ─────────
    process.env.SMART_ORG_CONSOLE_INSTANCES = `a=http://127.0.0.1:${PORT_A},c=http://127.0.0.1:${PORT_B}`
    process.env.SMART_ORG_CONSOLE_INSTANCE_TOKENS = 'a=tok-a'
    const warnings: string[] = []
    const originalWarn = console.warn
    console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')) }
    const rows2 = listConsoleInstances()
    console.warn = originalWarn
    check('token-less key "c" is dropped, not given "a"\'s or any other token', rows2.length === 1 && rows2[0].key === 'a', JSON.stringify(rows2))
    check('dropping "c" logs a named warning', warnings.some((w) => w.includes('"c"')), warnings.join(' | '))

    // ── scenario 3: unknown key ⇒ null, never the default instance ─────
    check('getConsoleInstance("nope") ⇒ null (no silent fallback)', getConsoleInstance('nope') === null)

    // ── scenario 4: both envs empty ⇒ single back-compat "saeed" row ───
    clearInstanceEnv()
    process.env.SESSION_CONSOLE_URL = `http://127.0.0.1:${PORT_A}`
    process.env.SESSION_CONSOLE_TOKEN = 'legacy-tok'
    const rows4 = listConsoleInstances()
    check(
      'both multi-instance envs unset ⇒ exactly one row keyed "saeed" from SESSION_CONSOLE_URL/TOKEN',
      rows4.length === 1 && rows4[0].key === 'saeed' && rows4[0].baseUrl === `http://127.0.0.1:${PORT_A}` && rows4[0].token === 'legacy-tok',
      JSON.stringify(rows4),
    )

    // ── scenario 5: fan-out — one instance 500s, the other's rows still
    // come back, the failing one lands in `failed` ─────────────────────
    clearInstanceEnv()
    process.env.SMART_ORG_CONSOLE_INSTANCES = `a=http://127.0.0.1:${PORT_A},b=http://127.0.0.1:${PORT_B}`
    process.env.SMART_ORG_CONSOLE_INSTANCE_TOKENS = 'a=tok-a,b=tok-b'
    a.setMode('ok')
    b.setMode('fail')
    const instances5 = listConsoleInstances()
    const fanOut = await getSessionsFor(instances5)
    check('fan-out: healthy instance\'s row still comes back, tagged with its instance key', fanOut.sessions.length === 1 && fanOut.sessions[0].instance === 'a', JSON.stringify(fanOut))
    check('fan-out: failing instance lands in `failed`, not thrown', fanOut.failed.length === 1 && fanOut.failed[0].instance === 'b', JSON.stringify(fanOut.failed))
    a.setMode('ok')
    b.setMode('ok')
  } finally {
    clearInstanceEnv()
    await close(a.server)
    await close(b.server)
  }

  if (failed) {
    console.error('\ninstances.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('\ninstances.check.ts: all cases PASS')
}

main()
