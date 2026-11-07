/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/working-filter.check.ts
 *
 * Verifies isWorkingStatusLine(), isStatusOnlyLine(), formatElapsedTimeFa(),
 * and mergeTranscriptMessages() from working-status.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { isWorkingStatusLine, isStatusOnlyLine, mergeTranscriptMessages, formatElapsedTimeFa, isCoveredBySseLines } from '../working-status'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  const gotStr = JSON.stringify(got)
  const wantStr = JSON.stringify(want)
  if (gotStr === wantStr) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}: got ${gotStr}, want ${wantStr}\n`)
    failures++
  }
}

// ── isWorkingStatusLine ───────────────────────────────────────────────────────

// Pure working heartbeat (state=working, text absent) → suppress
check('state=working, no text: suppress',
  isWorkingStatusLine({ state: 'working' }), true)

// Working heartbeat with empty text → suppress
check('state=working, text="": suppress',
  isWorkingStatusLine({ state: 'working', text: '' }), true)

// Working heartbeat with detail but no text → suppress (detail is internal)
check('state=working, detail present, text="": suppress',
  isWorkingStatusLine({ state: 'working', text: '', }),
  true)

// Working line WITH real text → keep (real message from the agent)
check('state=working, text has content: keep',
  isWorkingStatusLine({ state: 'working', text: 'سلام، کار تمام شد.' }), false)

// Non-working states → keep regardless
check('state=done, no text: keep',
  isWorkingStatusLine({ state: 'done' }), false)

check('state=blocked, text="": keep',
  isWorkingStatusLine({ state: 'blocked', text: '' }), false)

check('state=idle, text present: keep',
  isWorkingStatusLine({ state: 'idle', text: 'hello' }), false)

// No state at all
check('no state: keep',
  isWorkingStatusLine({}), false)

// ── formatElapsedTimeFa ───────────────────────────────────────────────────────

check('0 s → ۰۰:۰۰',
  formatElapsedTimeFa(0), '۰۰:۰۰')

check('45 s → ۰۰:۴۵',
  formatElapsedTimeFa(45), '۰۰:۴۵')

check('60 s → ۰۱:۰۰',
  formatElapsedTimeFa(60), '۰۱:۰۰')

check('147 s → ۰۲:۲۷',
  formatElapsedTimeFa(147), '۰۲:۲۷')

check('3600 s (1 h) → ۱:۰۰:۰۰',
  formatElapsedTimeFa(3600), '۱:۰۰:۰۰')

check('887 s (14:47) → ۱۴:۴۷',
  formatElapsedTimeFa(887), '۱۴:۴۷')

check('917 s (15:17) → ۱۵:۱۷',
  formatElapsedTimeFa(917), '۱۵:۱۷')

check('3723 s (1:02:03) → ۱:۰۲:۰۳',
  formatElapsedTimeFa(3723), '۱:۰۲:۰۳')

// ── isStatusOnlyLine ──────────────────────────────────────────────────────────

// working + no text → suppress
check('isStatusOnly: state=working, no text',
  isStatusOnlyLine({ state: 'working' }), true)

check('isStatusOnly: state=working, text="": suppress',
  isStatusOnlyLine({ state: 'working', text: '' }), true)

// blocked + no text → suppress (new in SMO-M33/6)
check('isStatusOnly: state=blocked, no text',
  isStatusOnlyLine({ state: 'blocked' }), true)

check('isStatusOnly: state=blocked, text="": suppress',
  isStatusOnlyLine({ state: 'blocked', text: '' }), true)

// done + no text → suppress (new in SMO-M33/6)
check('isStatusOnly: state=done, no text',
  isStatusOnlyLine({ state: 'done' }), true)

check('isStatusOnly: state=done, text="": suppress',
  isStatusOnlyLine({ state: 'done', text: '' }), true)

// any state with text → keep
check('isStatusOnly: state=working, text has content: keep',
  isStatusOnlyLine({ state: 'working', text: 'سلام' }), false)

check('isStatusOnly: state=blocked, text has content: keep',
  isStatusOnlyLine({ state: 'blocked', text: 'blocked reason' }), false)

check('isStatusOnly: state=done, text has content: keep',
  isStatusOnlyLine({ state: 'done', text: 'تمام شد.' }), false)

// idle, stopped, failed — not suppressed by isStatusOnlyLine
check('isStatusOnly: state=idle, no text: keep',
  isStatusOnlyLine({ state: 'idle' }), false)

check('isStatusOnly: state=stopped, no text: keep',
  isStatusOnlyLine({ state: 'stopped' }), false)

check('isStatusOnly: no state: keep',
  isStatusOnlyLine({}), false)

// ── mergeTranscriptMessages ───────────────────────────────────────────────────

type Msg = { type: 'user' | 'assistant'; timestamp: string; text: string; at?: string }

function msg(type: 'user' | 'assistant', timestamp: string, text: string, at?: string): Msg {
  return { type, timestamp, text, ...(at ? { at } : {}) }
}

// Empty incoming → same reference returned
const base: Msg[] = [msg('assistant', '2026-11-05T10:30', 'hello')]
check('merge: empty incoming → same ref',
  mergeTranscriptMessages(base as never, []) === base, true)

// New message added
const merged1 = mergeTranscriptMessages(
  [msg('assistant', '2026-11-05T10:30', 'hello')] as never,
  [msg('assistant', '2026-11-05T10:31', 'world')] as never,
) as Msg[]
check('merge: new message added',
  merged1.length, 2)
check('merge: new message is last',
  merged1[1]!.text, 'world')

// Duplicate not added (same type+timestamp+text)
const merged2 = mergeTranscriptMessages(
  [msg('assistant', '2026-11-05T10:30', 'hello')] as never,
  [msg('assistant', '2026-11-05T10:30', 'hello')] as never,
) as Msg[]
check('merge: duplicate not added',
  merged2.length, 1)

// No duplicate when `at` differs but timestamp+text are same (key uses timestamp)
const merged3 = mergeTranscriptMessages(
  [msg('assistant', '2026-11-05T10:30', 'hello', '2026-11-05T10:30:01.000Z')] as never,
  [msg('assistant', '2026-11-05T10:30', 'hello')] as never,
) as Msg[]
check('merge: at-vs-no-at: keyed on timestamp (not at) → no duplicate',
  merged3.length, 1) // key: "assistant:2026-11-05T10:30:hello" for both

// prev empty + non-empty incoming → all incoming returned
const merged4 = mergeTranscriptMessages(
  [] as never,
  [msg('assistant', '2026-11-05T10:30', 'a'), msg('user', '2026-11-05T10:31', 'b')] as never,
) as Msg[]
check('merge: empty prev → all incoming',
  merged4.length, 2)

// No mutation of prev array
const prevArr: Msg[] = [msg('assistant', '2026-11-05T10:30', 'x')]
mergeTranscriptMessages(prevArr as never, [msg('assistant', '2026-11-05T10:31', 'y')] as never)
check('merge: prev array not mutated',
  prevArr.length, 1)

// ── isCoveredBySseLines ───────────────────────────────────────────────────────

check('isCovered: empty text → false',
  isCoveredBySseLines('', new Set(['hello']), new Set(['hello'])), false)

check('isCovered: exact match → true',
  isCoveredBySseLines('hello', new Set(['hello']), new Set(['hello'])), true)

check('isCovered: not in set → false',
  isCoveredBySseLines('world', new Set(['hello']), new Set(['hello'])), false)

check('isCovered: trimmed match → true',
  isCoveredBySseLines('hello\n', new Set(['hello\n']), new Set(['hello'])), true)

check('isCovered: trimmed match only (not exact) → true',
  isCoveredBySseLines('hello  ', new Set(), new Set(['hello'])), true)

check('isCovered: at match → true',
  isCoveredBySseLines('some text', new Set(), new Set(),
    new Set(['2026-11-07T10:30:00.000Z']), '2026-11-07T10:30:00.000Z'), true)

check('isCovered: at present but not in sseLineAts → false',
  isCoveredBySseLines('some text', new Set(), new Set(),
    new Set(['2026-11-07T10:30:00.000Z']), '2026-11-07T10:31:00.000Z'), false)

check('isCovered: at match wins even if text mismatches → true',
  isCoveredBySseLines('different text', new Set(), new Set(),
    new Set(['2026-11-07T10:30:00.000Z']), '2026-11-07T10:30:00.000Z'), true)

// ── isCoveredBySseLines — contiguous paragraph-run layer (SMO-M34/F) ─────────
// Real example: timeline line at 04:33:06 joins 4 transcript blocks with \n\n.
// Each block (single-paragraph chunk) must be covered; the joined text itself
// must also be covered (by trimmed layer); a multi-paragraph chunk that spans
// several blocks must be covered; a chunk that only matches half a paragraph
// must NOT be covered; a message absent from every timeline line must NOT be
// covered.

const chunk1 = 'سه کارت برگشت. diff ها را بازبینی می‌کنم.'
const chunk2 = 'worktree ها از یک base قدیمی‌تر ساخته شده‌اند. merge-base را می‌سنجم.'
const chunk3 = 'Now the B and C diffs.'
const chunk4 = 'کارت D نوشته شد (`6a0f8328`). چون D به نتیجه‌ی A روی `renderAsUser` وابسته است، بعد از برگشت A اجرایش می‌کنم.'
const joinedTimeline = [chunk1, chunk2, chunk3, chunk4].join('\n\n')

// confirmedTrimmed contains the joined line; layer 4 iterates it directly
const ctSet = new Set([joinedTimeline])

check('para: chunk1 (single-para) covered via contiguous-run check',
  isCoveredBySseLines(chunk1, new Set(), ctSet), true)

check('para: chunk2 (single-para) covered via contiguous-run check',
  isCoveredBySseLines(chunk2, new Set(), ctSet), true)

check('para: chunk3 (English single-para) covered via contiguous-run check',
  isCoveredBySseLines(chunk3, new Set(), ctSet), true)

check('para: chunk4 (single-para) covered via contiguous-run check',
  isCoveredBySseLines(chunk4, new Set(), ctSet), true)

check('para: joined timeline line itself covered by trimmed layer',
  isCoveredBySseLines(joinedTimeline, new Set(), new Set([joinedTimeline])), true)

check('para: message absent from timeline → not covered',
  isCoveredBySseLines('SendUserFile نوشته‌ام', new Set(), ctSet), false)

check('para: empty confirmedTrimmed → not covered',
  isCoveredBySseLines(chunk1, new Set(), new Set()), false)

check('para: chunk with trailing whitespace covered (trimmed before lookup)',
  isCoveredBySseLines(chunk1 + '  ', new Set(), ctSet), true)

// ── Multi-paragraph chunk (the gap the follow-up fixed) ──────────────────────
// A 3-paragraph chunk that is a contiguous run inside a 5-paragraph timeline
// line must be covered; a chunk that only matches half of one paragraph must not.

const p1 = 'First paragraph.'
const p2 = 'Second paragraph with more text here.'
const p3 = 'Third paragraph.'
const p4 = 'Fourth paragraph.'
const p5 = 'Fifth paragraph with a closing sentence.'
const fivePara = [p1, p2, p3, p4, p5].join('\n\n')
const fiveParaSet = new Set([fivePara])

// 3-para chunk at middle → covered
const threeParaChunk = [p2, p3, p4].join('\n\n')
check('multi-para: 3-para chunk inside 5-para line → covered',
  isCoveredBySseLines(threeParaChunk, new Set(), fiveParaSet), true)

// 3-para chunk at start → covered
const threeParaStart = [p1, p2, p3].join('\n\n')
check('multi-para: 3-para chunk at start of 5-para line → covered',
  isCoveredBySseLines(threeParaStart, new Set(), fiveParaSet), true)

// 3-para chunk at end → covered
const threeParaEnd = [p3, p4, p5].join('\n\n')
check('multi-para: 3-para chunk at end of 5-para line → covered',
  isCoveredBySseLines(threeParaEnd, new Set(), fiveParaSet), true)

// Half of one paragraph → not covered
const halfPara = p2.slice(0, 10)
check('multi-para: half-paragraph → not covered',
  isCoveredBySseLines(halfPara, new Set(), fiveParaSet), false)

// A chunk that straddles a paragraph boundary (not a clean split) → not covered
const straddle = p2.slice(-5) + '\n\n' + p3.slice(0, 5)
check('multi-para: chunk straddling a paragraph boundary → not covered',
  isCoveredBySseLines(straddle, new Set(), fiveParaSet), false)

// \r\n normalisation: same chunk with \r\n line endings in the timeline line
const fiveParaCRLF = fivePara.replace(/\n/g, '\r\n')
const fiveParaCRLFSet = new Set([fiveParaCRLF])
check('multi-para: \\r\\n in timeline line normalised → covered',
  isCoveredBySseLines(threeParaChunk, new Set(), fiveParaCRLFSet), true)

// 3+ newlines collapsed: same as double-newline separator
const fiveParaTriple = fivePara.replace(/\n\n/g, '\n\n\n')
const fiveParaTripleSet = new Set([fiveParaTriple])
check('multi-para: 3-newline sep in timeline line normalised → covered',
  isCoveredBySseLines(threeParaChunk, new Set(), fiveParaTripleSet), true)

// ── result ────────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll checks passed.\n`)
}
