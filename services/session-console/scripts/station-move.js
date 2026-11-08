#!/usr/bin/env node
'use strict';

/**
 * SMO-M36 card m4 — CLI wrapper over lib/move.js for manager / PMO use.
 *
 * Usage:
 *   node services/session-console/scripts/station-move.js \
 *     --short <8hex> --to <station> \
 *     [--from <station>] [--wait] [--detach] \
 *     [--stations "key=dir,..."]
 *
 * No HTTP, no token — runs as the Linux user who owns the station dirs.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const { parseStations } = require('../lib/stations');
const { readJobState } = require('../lib/session-state');
const { moveSession, waitUntilMovable, movability } = require('../lib/move');
const { extractSubagents } = require('../lib/subagents');
const { shortIdPattern } = require('../config');

// ── constants ─────────────────────────────────────────────────────────────

const DEFAULT_STATIONS_RAW =
  'saeed=/home/saeed/.claude,redman=/home/saeed/.claude-redman,zeynali=/home/saeed/.claude-zeynali';

const HELP = `\
Usage: node station-move.js --short <8hex> --to <station> [options]

Options:
  --short <8hex>       Session short id (required)
  --to <station>       Target station key (required)
  --from <station>     Source station (auto-detected from jobs/<short> if omitted)
  --wait               Poll until movable, then move (up to 30 min)
  --detach             Self-move: re-spawn detached and exit immediately (implies --wait)
  --stations <spec>    "key=dir,..." (default: SESSION_CONSOLE_STATIONS env, else saeed defaults)
  --help               Show this help

Exit codes:
  0  success (or detach spawned)
  1  usage / config error
  2  --from omitted and session found on multiple stations
  3  not movable right now (use --wait to poll)
  4  session stopped on source (can be resumed there again; transcript not copied)

Self-move example (manager moving itself):
  node station-move.js --short ab12cd34 --to zeynali --detach
`;

// ── arg parser ────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const args = {
    short: null,
    to: null,
    from: null,
    wait: false,
    detach: false,
    stationsRaw: null,
    help: false,
  };
  let i = 2;
  while (i < argv.length) {
    const a = argv[i];
    switch (a) {
      case '--help':
      case '-h':
        args.help = true;
        break;
      case '--short':
        args.short = argv[++i] || null;
        break;
      case '--to':
        args.to = argv[++i] || null;
        break;
      case '--from':
        args.from = argv[++i] || null;
        break;
      case '--wait':
        args.wait = true;
        break;
      case '--detach':
        args.detach = true;
        break;
      case '--stations':
        args.stationsRaw = argv[++i] || null;
        break;
      default:
        die(1, `unknown option: ${a}\n\n${HELP}`);
    }
    i++;
  }
  return args;
}

// ── small helpers ─────────────────────────────────────────────────────────

function die(code, msg) {
  process.stderr.write(msg + '\n');
  process.exit(code);
}

/** Build a rowLoader compatible with waitUntilMovable. */
async function defaultRowLoader(stationDir, short) {
  let state;
  try {
    state = readJobState(stationDir, short);
  } catch {
    return null;
  }
  if (!state) return null;

  let subagents;
  if (state.linkScanPath && typeof state.linkScanPath === 'string') {
    try {
      subagents = await extractSubagents(state.linkScanPath);
    } catch {
      subagents = [];
    }
  } else {
    subagents = [];
  }

  return {
    state: state.state,
    detail: state.detail,
    startedAt: state.startedAt,
    stopped: state.stopped === true,
    subagents,
  };
}

/** Resolve the claudeBin from env or PATH. */
function resolveClaudeBin() {
  const fromEnv = process.env.CLAUDE_RUNNER_BIN;
  if (fromEnv) {
    try {
      fs.accessSync(fromEnv, fs.constants.X_OK);
      return fromEnv;
    } catch {
      die(1, `CLAUDE_RUNNER_BIN="${fromEnv}" is not executable.`);
    }
  }
  // Fall back to 'claude' on PATH — let spawn fail naturally if absent.
  return 'claude';
}

// ── detach: re-spawn self with --wait, stdio → log file ──────────────────

function spawnDetached(argv, short) {
  const logDir = path.join(os.homedir(), '.local', 'state', 'station-move');
  fs.mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, `${short}.log`);

  // Rebuild argv without --detach, adding --wait.
  const newArgs = argv.slice(2).filter((a) => a !== '--detach');
  if (!newArgs.includes('--wait')) newArgs.push('--wait');

  const logFd = fs.openSync(logPath, 'a');
  const child = spawn(process.execPath, [argv[1], ...newArgs], {
    detached: true,
    stdio: ['ignore', logFd, logFd],
  });
  child.unref();
  fs.closeSync(logFd);

  process.stdout.write(`${logPath}\n`);
  process.exit(0);
}

// ── continuePrompt ────────────────────────────────────────────────────────

/**
 * Decision 6: fixed Persian template, never user text.
 * Says the session moved from X to Y, that background subagents were cut
 * at stop and Claude Code restarts them from their saved transcript on
 * resume (their in-flight tool call is lost — O1), so check git log /
 * result files when their notifications arrive and re-dispatch only what
 * is really missing; do not launch duplicates.
 */
function buildContinuePrompt(from, to) {
  return (
    `این سشن از ایستگاه «${from}» به «${to}» منتقل شد. ` +
    `ایجنت‌های پس‌زمینه با stop متوقف شدند؛ Claude Code آن‌ها را از transcript ذخیره‌شده‌شان ` +
    `دوباره راه می‌اندازد — فراخوانی ابزار در حال انجام از دست رفته (O1). ` +
    `وقتی اعلان‌شان رسید git log و فایل‌های نتیجه را بررسی کن و فقط آنچه واقعاً ناقص است را دوباره بفرست؛ ` +
    `نسخه تکراری راه‌اندازی نکن. ادامه بده.`
  );
}

// ── main ──────────────────────────────────────────────────────────────────

async function main() {
  const args = parseArgs(process.argv);

  if (args.help) {
    process.stdout.write(HELP);
    process.exit(0);
  }

  if (!args.short) die(1, 'missing --short\n\n' + HELP);
  if (!shortIdPattern.test(args.short)) die(1, `--short must be 8 hex chars, got: ${args.short}`);
  if (!args.to) die(1, 'missing --to\n\n' + HELP);

  // --detach implies --wait; re-spawn before touching anything else.
  if (args.detach) {
    spawnDetached(process.argv, args.short);
    // unreachable — spawnDetached exits
  }

  // Resolve stations map.
  const raw =
    args.stationsRaw ||
    process.env.SESSION_CONSOLE_STATIONS ||
    DEFAULT_STATIONS_RAW;

  let stations;
  try {
    stations = parseStations(raw);
  } catch (err) {
    die(1, `stations parse error: ${err.message}`);
  }

  if (!stations.has(args.to)) {
    die(1, `unknown target station "${args.to}". Known: ${[...stations.keys()].join(', ')}`);
  }

  // Resolve --from (auto-detect when omitted).
  let from = args.from;
  if (!from) {
    const found = [];
    for (const [key, dir] of stations) {
      try {
        const j = readJobState(dir, args.short);
        if (j !== null) found.push(key);
      } catch {
        // inaccessible dir or oversized file — skip
      }
    }
    if (found.length === 0) {
      die(1, `session ${args.short} not found on any station (${[...stations.keys()].join(', ')})`);
    }
    if (found.length > 1) {
      die(2, `session ${args.short} found on multiple stations: ${found.join(', ')} — pass --from to disambiguate`);
    }
    from = found[0];
  } else if (!stations.has(from)) {
    die(1, `unknown source station "${from}". Known: ${[...stations.keys()].join(', ')}`);
  }

  if (from === args.to) {
    die(1, `session ${args.short} is already on station "${from}"`);
  }

  const fromDir = stations.get(from);

  // Read state.json.
  let state;
  try {
    state = readJobState(fromDir, args.short);
  } catch (err) {
    die(1, `cannot read state.json for ${args.short} on ${from}: ${err.message}`);
  }
  if (!state) {
    die(1, `session ${args.short} not found on station "${from}"`);
  }

  // Build a minimal row for moveSession (it reads id from row.id).
  const row = {
    id: args.short,
    sessionId: state.sessionId,
    cwd: state.cwd,
  };

  const claudeBin = resolveClaudeBin();
  const continuePrompt = buildContinuePrompt(from, args.to);

  // --wait: poll until movable, then move.
  if (args.wait) {
    const waitResult = await waitUntilMovable(fromDir, args.short, defaultRowLoader);
    if (!waitResult.ok) {
      die(3, `wait timed out: ${waitResult.reason}`);
    }
  } else {
    // Without --wait: check movability right now.
    let loaded;
    try {
      loaded = await defaultRowLoader(fromDir, args.short);
    } catch {
      loaded = null;
    }
    if (!loaded) {
      die(1, `cannot load state for ${args.short} on ${from}`);
    }
    const { subagents, ...rest } = loaded;
    const check = movability(rest, subagents);
    if (!check.ok) {
      die(3, `not movable: ${check.reason} — use --wait to poll`);
    }
  }

  const result = await moveSession({
    claudeBin,
    stations,
    from,
    to: args.to,
    row,
    state,
    continuePrompt,
  });

  if (!result.ok) {
    if (result.stoppedOnly) {
      die(
        4,
        `session ${args.short} is stopped on "${from}" and can be resumed there again. ` +
          `(transcript copy failed: ${result.error})`
      );
    }
    die(1, `move failed: ${result.error}${result.quota ? ' (quota)' : ''}`);
  }

  const idleFlag = result.idle ? 'true' : 'false';
  process.stdout.write(`moved ${args.short} ${from} -> ${args.to} (idle=${idleFlag})\n`);
  if (result.archiveError) {
    process.stderr.write(`warning: archive step failed: ${result.archiveError}\n`);
  }
}

main().catch((err) => {
  process.stderr.write(`unexpected error: ${err.message}\n`);
  process.exit(1);
});
