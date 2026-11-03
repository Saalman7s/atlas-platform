/**
 * Runnable proof for quota-exhausted detection — no test framework, same
 * pattern as `stream-json.check.ts` (pure, no running runner/DB needed).
 * Cases (a)–(e) are from card 21 (original session-limit phrase, 8:50pm).
 * Cases (f)–(j) are from card 4 (demo pack): live-capture text from
 * 1405/08/13 ("You've hit your 5-hour limit · resets 3am (Asia/Tehran)"),
 * plus weekly-limit, usage-limit, and two reject cases.
 *
 * Run from the repo root:
 *   cd services/ai-print-api && node -r ts-node/register -r tsconfig-paths/register \
 *     src/aihub/adapters/claude-runner/__checks__/quota-exhaustion.check.ts
 */
import { mapRunnerLine, isTerminalEvent } from '../stream-json';
import { AiHubEvent } from '../../contract';

let passCount = 0;
let failCount = 0;
function report(label: string, ok: boolean, detail?: string): void {
  if (ok) {
    passCount++;
    console.log(`PASS — ${label}`);
  } else {
    failCount++;
    console.log(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
  }
}

function errorEventOf(events: AiHubEvent[]): Extract<AiHubEvent, { type: 'error' }> | undefined {
  return events.find((e): e is Extract<AiHubEvent, { type: 'error' }> => e.type === 'error');
}

// ── case (a) — the measured-location reconstruction: server.js's own
//     synthetic `claude_runner_stderr` line, the CLI's stderr text ──────
{
  const line = {
    type: 'claude_runner_stderr',
    text: "You've hit your session limit · resets 8:50pm (Asia/Tehran)",
  };
  const events = mapRunnerLine(line);
  const error = errorEventOf(events);
  report('stderr reconstruction yields exactly one error event', events.length === 1 && error !== undefined, `events=${JSON.stringify(events)}`);
  report("that error's code is station_quota_exhausted, not provider_error", error?.code === 'station_quota_exhausted');
  report('the 12-hour "8:50pm" reset time is normalised to 24-hour "20:50"', error?.message === '20:50', `message=${error?.message}`);
  report('isTerminalEvent recognises it as terminal (the stream must stop here)', isTerminalEvent(events[0]));
}

// ── case (b) — same text, no reset time in it — must still be typed,
//     just without a time (card: "plus the reset time as text IF parseable") ──
{
  const line = { type: 'claude_runner_stderr', text: "You've hit your session limit." };
  const error = errorEventOf(mapRunnerLine(line));
  report('quota match with no parseable reset time still gets the typed code', error?.code === 'station_quota_exhausted');
  report('…with an empty message rather than a guessed time', error?.message === '', `message=${JSON.stringify(error?.message)}`);
}

// ── case (c) — ordinary stderr noise must NOT be misdetected ────────────
{
  const line = { type: 'claude_runner_stderr', text: 'npm warn deprecated some-package@1.0.0\n' };
  const events = mapRunnerLine(line);
  report('unrelated stderr text yields no AiHubEvent at all', events.length === 0, `events=${JSON.stringify(events)}`);
}

// ── case (d) — defense in depth: the SAME text inside a `result` line's
//     own error, not stderr (never measured to happen, but the card asks
//     for "whichever actually carries it") ──────────────────────────────
{
  const line = {
    type: 'result',
    is_error: true,
    subtype: 'error_during_execution',
    session_id: 'fake-session-quota',
    result: "You've hit your session limit · resets 8:50pm (Asia/Tehran)",
  };
  const error = errorEventOf(mapRunnerLine(line));
  report('quota text inside a result line is ALSO typed, not reported as provider_error', error?.code === 'station_quota_exhausted');
  report('…with the same normalised reset time', error?.message === '20:50', `message=${error?.message}`);
}

// ── case (e) — an ordinary (non-quota) result-line error is UNCHANGED —
//     still the plain provider_error code, never accidentally re-typed ──
{
  const line = {
    type: 'result',
    is_error: true,
    subtype: 'error_during_execution',
    session_id: 'fake-session-other',
    result: 'some unrelated tool failure',
  };
  const error = errorEventOf(mapRunnerLine(line));
  report('a non-quota result-line error keeps the plain provider_error code', error?.code === 'provider_error', `code=${error?.code}`);
}

// ── case (f) — LIVE CAPTURE 1405/08/13: "5-hour limit", no-minutes time ─
{
  const line = {
    type: 'claude_runner_stderr',
    text: "You've hit your 5-hour limit · resets 3am (Asia/Tehran)",
  };
  const events = mapRunnerLine(line);
  const error = errorEventOf(events);
  report('live-capture 5-hour limit yields exactly one error event', events.length === 1 && error !== undefined, `events=${JSON.stringify(events)}`);
  report("5-hour limit error code is station_quota_exhausted", error?.code === 'station_quota_exhausted');
  report('"resets 3am" normalises to "03:00" (no-minutes case)', error?.message === '03:00', `message=${error?.message}`);
}

// ── case (g) — weekly limit with minutes in time ──────────────────────
{
  const line = {
    type: 'claude_runner_stderr',
    text: 'weekly limit · resets 11:05pm',
  };
  const error = errorEventOf(mapRunnerLine(line));
  report('weekly limit is detected as station_quota_exhausted', error?.code === 'station_quota_exhausted');
  report('"resets 11:05pm" normalises to "23:05"', error?.message === '23:05', `message=${error?.message}`);
}

// ── case (h) — usage limit with no reset time ─────────────────────────
{
  const line = {
    type: 'claude_runner_stderr',
    text: 'usage limit reached',
  };
  const error = errorEventOf(mapRunnerLine(line));
  report('usage limit is detected as station_quota_exhausted', error?.code === 'station_quota_exhausted');
  report('usage limit with no time gives empty message', error?.message === '', `message=${JSON.stringify(error?.message)}`);
}

// ── case (i) — REJECT: "rate limit" must NOT trigger quota detection ───
{
  const line = {
    type: 'claude_runner_stderr',
    text: 'rate limit exceeded, retrying in 30s',
  };
  const events = mapRunnerLine(line);
  report('"rate limit" must NOT produce any error event', events.length === 0, `events=${JSON.stringify(events)}`);
}

// ── case (j) — REJECT: "tool use limit" must NOT trigger quota detection
{
  const line = {
    type: 'claude_runner_stderr',
    text: 'tool use limit reached for this session',
  };
  const events = mapRunnerLine(line);
  report('"tool use limit" must NOT produce any error event', events.length === 0, `events=${JSON.stringify(events)}`);
}

console.log(`\n${passCount} passed, ${failCount} failed`);
if (failCount > 0) process.exitCode = 1;
