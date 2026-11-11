/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/message-order.check.ts
 *
 * Verifies the pin/tick/sort helpers in queued-message.ts that `session-chat.tsx`
 * uses to merge sent bubbles and transcript replies into one ordered list.
 *
 * Bug (prod, SMO-M53 fixes card 1): "آخرین پیام من همیشه به پایین چت می‌چسبد و
 * جواب تو قبلش می‌آید" — the user's own bubble stayed pinned to the bottom
 * forever, with the reply rendered above it, whenever either:
 *  (a) the one-shot delivery-evidence poll timed out into 'sent'/'queued' and
 *      never got a second chance to resolve to 'delivered' — even though the
 *      transcript later proved the message arrived, or
 *  (b) the browser's optimistic `Date.now()` send-timestamp disagreed with the
 *      server's clock, so a correctly-later reply sorted as "earlier" than the
 *      user's own (clock-skewed) bubble.
 */
import { pinQueuedMessage, effectiveTick, sentMessageSortAt, compareChatOrder } from '../queued-message'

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

// ── pinQueuedMessage / effectiveTick: tick stuck in 'sent', transcript confirms ──

check("tick stuck in 'sent' (never re-polled), transcript NOT yet confirmed → still pinned",
  pinQueuedMessage({ tick: 'sent' }, false), true)

check("tick stuck in 'sent', transcript HAS confirmed the text → unpinned",
  pinQueuedMessage({ tick: 'sent' }, true), false)

check("tick stuck in 'queued', transcript confirmed → unpinned",
  pinQueuedMessage({ tick: 'queued' }, true), false)

check("tick 'sending', transcript confirmed → unpinned (covers the race where\n" +
  '      the transcript poll outruns the send mutation\'s own response)',
  pinQueuedMessage({ tick: 'sending' }, true), false)

check("tick already 'delivered' → unpinned regardless of transcript flag",
  pinQueuedMessage({ tick: 'delivered' }, false), false)

check("tick 'error' → never pinned",
  pinQueuedMessage({ tick: 'error' }, false), false)

check("effectiveTick: raw 'sent' + transcript confirmed → displays 'delivered'",
  effectiveTick('sent', true), 'delivered')

check("effectiveTick: raw 'sent' + transcript NOT confirmed → displays raw tick",
  effectiveTick('sent', false), 'sent')

check("effectiveTick: raw 'error' + transcript confirmed → still shows 'delivered'\n" +
  "      (a late transcript echo proves it arrived even if the evidence poll\n" +
  '      itself reported an error)',
  effectiveTick('error', true), 'delivered')

// ── sentMessageSortAt: prefer the server-confirmed `at` once known ──────────

check('no transcript confirmation yet → falls back to the local optimistic `at`',
  sentMessageSortAt('2026-11-12T10:00:05.000Z', undefined),
  '2026-11-12T10:00:05.000Z')

check('transcript confirmed with its own server `at` → that wins over local',
  sentMessageSortAt('2026-11-12T10:00:05.000Z', '2026-11-12T10:00:02.000Z'),
  '2026-11-12T10:00:02.000Z')

// ── compareChatOrder: the two scenarios from the card ────────────────────────

// Scenario 1 — "ارسال ⇒ پاسخ با `at` زودتر از ساعت مرورگر": the browser's
// clock ran ahead, so the optimistic send bubble got a LATER raw `at` than a
// reply that genuinely came after it. Once the transcript confirms the send
// and we substitute its server `at`, order must come out user-then-reply.
{
  const localAt = '2026-11-12T10:05:30.000Z' // browser clock, running +5min fast
  const serverConfirmedAt = '2026-11-12T10:00:31.000Z' // the transcript's own echo
  const replyAt = '2026-11-12T10:00:32.000Z' // genuinely one second after the send

  const userSortAt = sentMessageSortAt(localAt, serverConfirmedAt)
  const order = compareChatOrder(
    { at: userSortAt, isUser: true },
    { at: replyAt, isUser: false },
  )
  check('clock-skewed browser, transcript-confirmed `at` substituted → user sorts before reply',
    order < 0, true)
}

// Without the substitution (old behaviour — using the raw local `at`), the
// same inputs would have sorted the reply first. Documented here so a
// regression that drops the substitution is caught.
{
  const localAt = '2026-11-12T10:05:30.000Z'
  const replyAt = '2026-11-12T10:00:32.000Z'
  const order = compareChatOrder({ at: localAt, isUser: true }, { at: replyAt, isUser: false })
  check('(pre-fix shape) raw local `at` alone would have sorted the reply before the user message',
    order > 0, true)
}

// Scenario 2 — "tick گیرکرده در `sent` + پاسخ رسیده": the evidence poll never
// resolved (tick stuck at 'sent'), the reply has the identical timestamp
// (coarse clock / same tick), and the transcript has confirmed the send. The
// tie-break must still put the user message first.
{
  const sameAt = '2026-11-12T10:10:00.000Z'
  const order = compareChatOrder({ at: sameAt, isUser: true }, { at: sameAt, isUser: false })
  check('tick stuck in sent, reply arrived with the identical timestamp → user still sorts first (tie-break)',
    order < 0, true)
}

check('identical timestamp, reply vs user compared the other way round → reply sorts after',
  compareChatOrder({ at: '2026-11-12T10:10:00.000Z', isUser: false }, { at: '2026-11-12T10:10:00.000Z', isUser: true }) > 0,
  true)

check('identical timestamp, both non-user (e.g. two system events) → stable (0), order unchanged',
  compareChatOrder({ at: '2026-11-12T10:10:00.000Z', isUser: false }, { at: '2026-11-12T10:10:00.000Z', isUser: false }),
  0)

check('different timestamps → plain ascending ISO-8601 string order, isUser ignored',
  compareChatOrder({ at: '2026-11-12T10:00:00.000Z', isUser: false }, { at: '2026-11-12T10:00:01.000Z', isUser: true }),
  -1)

// ── result ────────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll checks passed.\n`)
}
