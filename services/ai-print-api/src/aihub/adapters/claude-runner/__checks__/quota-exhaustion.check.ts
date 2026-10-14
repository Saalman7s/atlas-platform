/**
 * Runnable proof for card 21's quota-exhausted detection — no test
 * framework, same pattern as `stream-json.check.ts` (pure, no running
 * runner/DB needed). Every line below is a RECONSTRUCTION: no account was
 * actually exhausted while this card ran, so this is built from the exact
 * wording in docs/smart-org/tasks/chat/cards/21.md's measured note
 * ("You've hit your session limit · resets 8:50pm (Asia/Tehran)"), not a
 * captured real sample.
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

console.log(`\n${passCount} passed, ${failCount} failed`);
if (failCount > 0) process.exitCode = 1;
