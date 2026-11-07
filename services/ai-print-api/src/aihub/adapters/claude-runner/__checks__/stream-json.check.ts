/**
 * Runnable proof for card ۱۸'s live-output dedupe rule, against a REAL
 * captured `claude -p ... --output-format stream-json --verbose
 * --include-partial-messages` run (`sample-partial-stream.ndjson`, captured
 * 1405/07/22 on this LXC, `CLAUDE_CONFIG_DIR=/home/saeed/.claude`, prompt
 * "فقط بگو: سلام" — spends no quota to re-run this check, only to have
 * captured it once). No test framework, same pattern as
 * `generate/__checks__/owner-route-lock.check.ts`.
 *
 * Run from the repo root (no container/DB needed — `mapRunnerLine` is pure):
 *   cd services/ai-print-api && node -r ts-node/register -r tsconfig-paths/register \
 *     src/aihub/adapters/claude-runner/__checks__/stream-json.check.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isTerminalEvent, mapRunnerLine } from '../stream-json';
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

function main(): void {
  const raw = readFileSync(join(__dirname, 'sample-partial-stream.ndjson'), 'utf8');
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const events: AiHubEvent[] = [];
  for (const line of lines) {
    const parsed = JSON.parse(line) as unknown;
    events.push(...mapRunnerLine(parsed));
  }

  const textDeltas = events.filter((e): e is Extract<AiHubEvent, { type: 'text_delta' }> => e.type === 'text_delta');
  const fullText = textDeltas.map((e) => e.text).join('');

  // The captured sample used a two-character answer ("سلام") — short enough
  // that the real CLI emitted it as a single `content_block_delta` chunk.
  // Card ۱۸'s actual "more than one text_delta" pass bar is proved by the
  // card's own longer-prompt acceptance run (`curl … | grep -c
  // content_block_delta`), not by this fixed sample — what THIS check
  // proves, which no amount of real-prompt output can by itself (a longer
  // answer could still be accidentally doubled and still "look" fine), is
  // the dedupe: every `text_delta` traces to a `stream_event`, and the
  // later whole-message `assistant` line contributes none of its own.
  report('at least one text_delta is produced from the partial stream', textDeltas.length >= 1, `textDeltas.length=${textDeltas.length}`);
  report(
    'the assembled text is NOT duplicated (assembled text equals the single real answer, not doubled)',
    fullText === 'سلام',
    `fullText=${JSON.stringify(fullText)}`,
  );
  report(
    'exactly one usage event, carrying providerSessionId + costUsd',
    events.filter((e) => e.type === 'usage').length === 1,
  );
  const usageEvent = events.find((e): e is Extract<AiHubEvent, { type: 'usage' }> => e.type === 'usage');
  report(
    'usage.providerSessionId is the real session_id from the result line',
    usageEvent?.providerSessionId === 'b8e66968-3560-4ac6-9219-37e259ea26ed',
    `providerSessionId=${usageEvent?.providerSessionId}`,
  );
  report('exactly one done event, terminal', events.filter((e) => e.type === 'done').length === 1);
  report(
    'isTerminalEvent recognises the done event and nothing before it',
    events.slice(0, -1).every((e) => !isTerminalEvent(e)) && isTerminalEvent(events[events.length - 1]),
  );

  console.log(`\n${passCount} passed, ${failCount} failed`);
  if (failCount > 0) process.exitCode = 1;
}

main();
