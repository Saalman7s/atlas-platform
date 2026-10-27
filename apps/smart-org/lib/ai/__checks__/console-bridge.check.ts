// lib/ai/__checks__/console-bridge.check.ts — card ۴۹'s acceptance check
// (۱۰): the three pure functions `console-bridge.ts` exports —
// `timelineLineToChatEvent`, `isTerminalSessionState`, `shouldWakeFirst` —
// with no DB, no HTTP, no running session-console.
//
//   node_modules/.bin/tsx lib/ai/__checks__/console-bridge.check.ts
import { timelineLineToChatEvent, isTerminalSessionState, shouldWakeFirst } from '../console-bridge'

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

if (failed) {
  console.error('\nconsole-bridge.check.ts: at least one case FAILED')
  process.exit(1)
}
console.log('\nconsole-bridge.check.ts: all cases PASS')
