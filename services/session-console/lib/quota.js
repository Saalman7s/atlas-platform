'use strict';

/**
 * Card 30's `must:` (bullet: "خطای سهمیه‌ی `claude -p` (فقط روی stderr می‌آید)
 * به کاربر برسد، نه «خطای عمومی»" — card 21's lesson, carried over). Ported
 * verbatim from
 * `services/ai-print-api/src/aihub/adapters/claude-runner/stream-json.ts`'s
 * own `detectQuotaExhaustion`/`SESSION_LIMIT_PATTERN`/`RESET_TIME_PATTERN`
 * (that file's own comment: matches "session limit", not the bare word
 * "limit", which also appears in ordinary non-fatal rate-limit chatter).
 *
 * Used here against the stderr of every `claude` child this service spawns
 * for a write verb (messenger, `stop`, successor) — any of the three can in
 * principle hit an exhausted account. Returns `null` for "not a quota
 * message"; `{ resetTime24h }` (possibly `null` if no time was parseable)
 * otherwise. Plain ASCII out, same as the ported function — Persian
 * rendering is the app's job, never this service's.
 */
const SESSION_LIMIT_PATTERN = /session limit/i;
const RESET_TIME_PATTERN = /resets?\s+(\d{1,2}):(\d{2})\s*(am|pm)/i;

function detectQuotaExhaustion(text) {
  if (typeof text !== 'string' || !SESSION_LIMIT_PATTERN.test(text)) return null;
  const match = RESET_TIME_PATTERN.exec(text);
  if (!match) return { resetTime24h: null };
  let hour = Number(match[1]) % 12;
  if (/pm/i.test(match[3])) hour += 12;
  return { resetTime24h: `${String(hour).padStart(2, '0')}:${match[2]}` };
}

module.exports = { detectQuotaExhaustion };
