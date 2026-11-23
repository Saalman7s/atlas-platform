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
const SESSION_LIMIT_PATTERN = /session limit|hit your usage limit/i;
const RESET_TIME_PATTERN = /resets?\s+(\d{1,2}):(\d{2})\s*(am|pm)/i;
const TRY_AGAIN_PATTERN = /try again at\s+(?:[A-Z][a-z]{2}\s+\d{1,2}(?:st|nd|rd|th)?,\s*\d{4}\s+)?(\d{1,2}):(\d{2})\s*(am|pm)/i;

function detectQuotaExhaustion(text) {
  if (typeof text !== 'string' || !SESSION_LIMIT_PATTERN.test(text)) return null;
  const match = RESET_TIME_PATTERN.exec(text) || TRY_AGAIN_PATTERN.exec(text);
  if (!match) return { resetTime24h: null };
  let hour = Number(match[1]) % 12;
  if (/pm/i.test(match[3])) hour += 12;
  return { resetTime24h: `${String(hour).padStart(2, '0')}:${match[2]}` };
}

/**
 * SMO-M36/M2 (Decision 4): `detectQuotaExhaustion`'s own `SESSION_LIMIT_PATTERN`
 * is narrower than what a real blocked session's `state.json` `detail`
 * carries — measured live: `You've hit your weekly limit · resets
 * 9:30am (Asia/Tehran)` matches none of `/session limit/i`. This is a
 * SEPARATE, wider check used only against a `state.json` `detail` string
 * (never against `claude`'s stderr/stdout, which stays on
 * `detectQuotaExhaustion` above — byte-identical, untouched) to decide
 * `movability`'s "blocked with a quota detail ⇒ movable now" branch.
 *
 * `[a-z0-9 -]*` deliberately excludes punctuation like `·`/`(`/`)` — the
 * real sample's "weekly limit" is covered by the literal `hit your ... limit`
 * alternative without needing to span the punctuation after it.
 */
const QUOTA_DETAIL_PATTERN = /session limit|hit your [a-z0-9 -]*limit|usage limit/i;

function isQuotaDetail(text) {
  return typeof text === 'string' && QUOTA_DETAIL_PATTERN.test(text);
}

module.exports = { detectQuotaExhaustion, isQuotaDetail };
