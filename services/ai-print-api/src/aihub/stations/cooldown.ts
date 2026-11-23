/**
 * Normalises `stream-json.ts`'s `resetTime24h` (a bare `"HH:MM"` 24-hour
 * clock time with NO date, or `null`/empty when the CLI's text carried no
 * reset time at all) into a concrete future `Date` — card ۳۵'s 🔴
 * "cooldown ی بی‌پایان" trap: the CLI's own text is wall-clock-only, so a
 * reset time that has ALREADY passed today must roll forward to the next
 * occurrence, or the station would stay in cooldown for a full day for no
 * reason.
 *
 * The clock time is Asia/Tehran's (the CLI prints a Tehran wall-clock time
 * — see `stream-json.ts`'s sample text), while this process runs in UTC
 * (the ai-print-api container has no `TZ` set). Iran abolished seasonal
 * clock changes in 2022, so Asia/Tehran is today a FIXED UTC+03:30 offset —
 * a plain constant is correct here and avoids pulling in a timezone
 * library for one calculation. If Iran ever reinstates DST, this constant
 * (not the surrounding logic) is what needs updating.
 */
const TEHRAN_UTC_OFFSET_MINUTES = 3 * 60 + 30;

const RESET_TIME_SHAPE = /^(\d{1,2}):(\d{2})$/;
const ISO_SHAPE = /^\d{4}-\d{2}-\d{2}T/;

/**
 * No reset time in the CLI's text (a weekly-limit message never carries
 * one) ⇒ a fixed default cooldown instead — `AI_HUB_STATION_DEFAULT_COOLDOWN_MS`,
 * 60 minutes when unset (DESIGN.md §۱ decision ۴'s suggested default).
 */
export function resolveCooldownUntil(resetTime24h: string | null | undefined, now: Date = new Date()): Date {
  const defaultMs = Number(process.env['AI_HUB_STATION_DEFAULT_COOLDOWN_MS'] ?? 60 * 60 * 1000);

  // SMO-M67: GapCode's multi-day reset arrives as a full ISO timestamp.
  if (resetTime24h && ISO_SHAPE.test(resetTime24h)) {
    const at = new Date(resetTime24h);
    if (!isNaN(at.getTime()) && at.getTime() > now.getTime()) return at;
    return new Date(now.getTime() + defaultMs);
  }

  const match = resetTime24h ? RESET_TIME_SHAPE.exec(resetTime24h) : null;
  if (!match) {
    return new Date(now.getTime() + defaultMs);
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  // Today's Tehran calendar date, so a run just after Tehran midnight
  // doesn't anchor to the wrong day.
  const tehranNow = new Date(now.getTime() + TEHRAN_UTC_OFFSET_MINUTES * 60_000);
  const candidateTehranMs = Date.UTC(
    tehranNow.getUTCFullYear(),
    tehranNow.getUTCMonth(),
    tehranNow.getUTCDate(),
    hour,
    minute,
    0,
    0,
  );
  let candidateUtcMs = candidateTehranMs - TEHRAN_UTC_OFFSET_MINUTES * 60_000;

  // 🔴 The trap: roll forward (never backward) until it's in the future —
  // in practice at most one iteration, since the CLI's time is always
  // "today or tomorrow", never further out.
  while (candidateUtcMs <= now.getTime()) {
    candidateUtcMs += 24 * 60 * 60 * 1000;
  }

  return new Date(candidateUtcMs);
}
