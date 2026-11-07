/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/system-tags.check.ts
 *
 * Verifies parseSystemTags, agentNameFromSummary, taskNotificationLabel and
 * formatDurationFa from system-tags.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import {
  parseSystemTags,
  agentNameFromSummary,
  taskNotificationLabel,
  formatDurationFa,
  containsSystemTags,
} from '../system-tags'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  const gotStr = JSON.stringify(got, null, 0)
  const wantStr = JSON.stringify(want, null, 0)
  if (gotStr === wantStr) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}:\n  got  ${gotStr}\n  want ${wantStr}\n`)
    failures++
  }
}

// ── agentNameFromSummary ──────────────────────────────────────────────────────

check(
  'agentName: english',
  agentNameFromSummary('Agent "Explore mizban RBAC implementation" finished'),
  'Explore mizban RBAC implementation',
)

check(
  'agentName: failed variant',
  agentNameFromSummary('Agent "Live test question card" failed: Agent terminated early'),
  'Live test question card',
)

check(
  'agentName: ellipsis',
  agentNameFromSummary('Agent "…" stopped at its 60-turn limit…'),
  '…',
)

check(
  'agentName: no match returns whole string',
  agentNameFromSummary('something else'),
  'something else',
)

// ── taskNotificationLabel ─────────────────────────────────────────────────────

check(
  'label: completed',
  taskNotificationLabel({
    taskId: 't1', toolUseId: 'u1', outputFile: '', status: 'completed',
    summary: 'Agent "Foo" finished', note: '', result: '', worktree: '',
    usage: { subagentTokens: null, toolUses: null, durationMs: null },
  }),
  'دستیار «Foo» تمام شد',
)

check(
  'label: stopped (status)',
  taskNotificationLabel({
    taskId: 't1', toolUseId: 'u1', outputFile: '', status: 'stopped',
    summary: 'Agent "Bar" stopped at its 60-turn limit', note: '', result: '', worktree: '',
    usage: { subagentTokens: null, toolUses: null, durationMs: null },
  }),
  'دستیار «Bar» متوقف شد (حد نوبت)',
)

check(
  'label: failed (status)',
  taskNotificationLabel({
    taskId: 't1', toolUseId: 'u1', outputFile: '', status: 'failed',
    summary: 'Agent "Baz" failed: API error', note: '', result: '', worktree: '',
    usage: { subagentTokens: null, toolUses: null, durationMs: null },
  }),
  'دستیار «Baz» شکست خورد',
)

// ── formatDurationFa ──────────────────────────────────────────────────────────

check('duration: ms', formatDurationFa(500), '500 ms')
check('duration: seconds', formatDurationFa(5000), '5 ثانیه')
check('duration: minutes', formatDurationFa(90000), '2 دقیقه')

// ── parseSystemTags: plain text ───────────────────────────────────────────────

check(
  'plain text has no tags',
  parseSystemTags('سلام، این یک پیام معمولی است.'),
  [{ kind: 'text', text: 'سلام، این یک پیام معمولی است.' }],
)

// ── parseSystemTags: task-notification ───────────────────────────────────────

const TASK_NOTIF = `<task-notification>
<task-id>a284f9fedc5213642</task-id>
<tool-use-id>toolu_01FnD1pE6yfHDSciQBQtxMGV</tool-use-id>
<output-file>/tmp/claude-1000/tasks/a284f9fedc5213642.output</output-file>
<status>completed</status>
<summary>Agent "Explore mizban RBAC implementation" finished</summary>
<note>A task-notification fires each time this agent stops.</note>
<result>Investigation complete.</result>
<usage><subagent_tokens>68225</subagent_tokens><tool_uses>39</tool_uses><duration_ms>106530</duration_ms></usage>
<worktree></worktree>
</task-notification>`

const taskSegs = parseSystemTags(TASK_NOTIF)
check('task-notification: single segment', taskSegs.length, 1)
check('task-notification: kind', taskSegs[0]?.kind, 'task-notification')
if (taskSegs[0]?.kind === 'task-notification') {
  check('task-notification: status', taskSegs[0].fields.status, 'completed')
  check('task-notification: taskId', taskSegs[0].fields.taskId, 'a284f9fedc5213642')
  check('task-notification: usage.toolUses', taskSegs[0].fields.usage.toolUses, 39)
  check('task-notification: usage.durationMs', taskSegs[0].fields.usage.durationMs, 106530)
  check(
    'task-notification: usage.subagentTokens',
    taskSegs[0].fields.usage.subagentTokens,
    68225,
  )
}

// ── parseSystemTags: mixed plain text + tag ───────────────────────────────────

const MIXED = `قبل از اعلان.\n${TASK_NOTIF}\nبعد از اعلان.`
const mixedSegs = parseSystemTags(MIXED)
check('mixed: 3 segments', mixedSegs.length, 3)
check('mixed: first is text', mixedSegs[0]?.kind, 'text')
check('mixed: second is task-notification', mixedSegs[1]?.kind, 'task-notification')
check('mixed: third is text', mixedSegs[2]?.kind, 'text')

// ── parseSystemTags: cross-session-message ────────────────────────────────────

const CSM = `<cross-session-message from="uds:/tmp/cc-socks/1225292.sock" from-name="tmp-c6" from-mode="bypass">
۱، گزینه ۲ نیستند در لیست و ریموتشون خاموش هست
</cross-session-message>`

const csmSegs = parseSystemTags(CSM)
check('csm: single segment', csmSegs.length, 1)
check('csm: kind', csmSegs[0]?.kind, 'cross-session-message')
if (csmSegs[0]?.kind === 'cross-session-message') {
  check('csm: from-name', csmSegs[0].fields.fromName, 'tmp-c6')
  check('csm: from-mode', csmSegs[0].fields.fromMode, 'bypass')
  check(
    'csm: body trimmed',
    csmSegs[0].fields.body,
    '۱، گزینه ۲ نیستند در لیست و ریموتشون خاموش هست',
  )
}

// ── parseSystemTags: system-reminder ─────────────────────────────────────────

const SYSREM = `<system-reminder>Remember: be concise.</system-reminder>`
const remSegs = parseSystemTags(SYSREM)
check('system-reminder: kind', remSegs[0]?.kind, 'system-reminder')
if (remSegs[0]?.kind === 'system-reminder') {
  check('system-reminder: content', remSegs[0].content, 'Remember: be concise.')
}

// ── parseSystemTags: command group ────────────────────────────────────────────

const CMD = `<command-name>/impl-manager-chip</command-name><command-message>impl-manager-chip</command-message>`
const cmdSegs = parseSystemTags(CMD)
check('command: single segment', cmdSegs.length, 1)
check('command: kind', cmdSegs[0]?.kind, 'command')
if (cmdSegs[0]?.kind === 'command') {
  check('command: name', cmdSegs[0].name, '/impl-manager-chip')
  check('command: message', cmdSegs[0].message, 'impl-manager-chip')
}

// ── parseSystemTags: broken/unknown tag stays plain ───────────────────────────

const BROKEN = `پیامی <unknown-tag>درون آن</unknown-tag> معمولی است.`
const brokenSegs = parseSystemTags(BROKEN)
// No recognised tags → single text segment
check('broken tag: single text segment', brokenSegs.length, 1)
check('broken tag: kind', brokenSegs[0]?.kind, 'text')

// An unclosed recognised tag must NOT throw and must leave text intact.
const UNCLOSED = `<task-notification><status>completed`
let unclosedError = false
try {
  const us = parseSystemTags(UNCLOSED)
  // The unclosed tag should be treated as plain text (findNextTag skips it).
  check('unclosed tag: no throw', true, true)
  check('unclosed tag: has content', us.length > 0, true)
} catch {
  unclosedError = true
  process.stderr.write('FAIL unclosed tag: threw an exception\n')
  failures++
}
if (!unclosedError) {
  check('unclosed tag: no throw', true, true)
}

// ── containsSystemTags ────────────────────────────────────────────────────────

check('containsSystemTags: empty → false',
  containsSystemTags(''), false)

check('containsSystemTags: plain text → false',
  containsSystemTags('سلام، کار تمام شد.'), false)

check('containsSystemTags: task-notification → true',
  containsSystemTags('<task-notification><status>completed</status><summary>Agent "foo" finished</summary><note></note><result></result><task-id>x</task-id><tool-use-id>y</tool-use-id><output-file></output-file><usage></usage><worktree></worktree></task-notification>'), true)

check('containsSystemTags: cross-session-message → true',
  containsSystemTags('<cross-session-message from="abc" from-name="Test" from-mode="bg">hello</cross-session-message>'), true)

check('containsSystemTags: system-reminder → true',
  containsSystemTags('<system-reminder>some reminder</system-reminder>'), true)

check('containsSystemTags: command-name → true',
  containsSystemTags('<command-name>impl-worker-contract</command-name>'), true)

check('containsSystemTags: mixed text + tag → true',
  containsSystemTags('some text before <command-name>foo</command-name> after'), true)

// SMO-M34/A bug: paste with task-notification inside must NOT count as a
// system tag — the tags inside pasted_content are user text, not system events.
const PASTE_WITH_TASK_NOTIF = `<pasted_content id="441f">متن فارسی کاربر\n<task-notification>\n<status>completed</status>\n</task-notification>\nادامه متن</pasted_content>`
check(
  'containsSystemTags: paste with task-notification inside → false',
  containsSystemTags(PASTE_WITH_TASK_NOTIF),
  false,
)

// Mix: pasted_content (with task-notification inside) + real cross-session-message outside.
const MIXED_PASTE_AND_REAL = `${PASTE_WITH_TASK_NOTIF}\n${CSM}`
check(
  'containsSystemTags: paste + real csm outside → true',
  containsSystemTags(MIXED_PASTE_AND_REAL),
  true,
)

// SMO-M34/E: the CLI's bracketed-paste mode emits `</pasted_content id="…">`
// (the closing tag ALSO carries the id attribute).  The M34/A bug was that the
// old regex only matched `</pasted_content>`, so a paste with the real closing
// form would not be stripped and the inner task-notification would be visible.
const PASTE_WITH_REAL_CLOSING = `<pasted_content id="441f">متن فارسی کاربر\n<task-notification>\n<status>completed</status>\n</task-notification>\nادامه متن</pasted_content id="441f">`
check(
  'containsSystemTags: real paste (closing id attr) with task-notification inside → false',
  containsSystemTags(PASTE_WITH_REAL_CLOSING),
  false,
)

// Same but with a real system tag outside the paste — must still be true.
const MIXED_REAL_CLOSING_AND_REAL = `${PASTE_WITH_REAL_CLOSING}\n${CSM}`
check(
  'containsSystemTags: real paste (closing id attr) + real csm outside → true',
  containsSystemTags(MIXED_REAL_CLOSING_AND_REAL),
  true,
)

// ── result ────────────────────────────────────────────────────────────────────

if (failures === 0) {
  process.stdout.write('\nAll checks passed.\n')
  process.exit(0)
} else {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
}
