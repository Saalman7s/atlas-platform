'use strict';

/**
 * Tunable constants that are NOT env vars — same split as
 * services/claude-runner/config.js: values that are policy, not per-machine
 * facts, live here so server.js stays about wiring, not magic numbers.
 *
 * Card 27 (docs/smart-org/tasks/chat/cards/27.md) fixes every one of these;
 * none is an open question the way claude-runner's cwd/permissionMode were.
 */
module.exports = {
  // 🔴 Card's hard limit: this service binds loopback ONLY. The default is
  // the one safe value; SESSION_CONSOLE_HOST may only override it to another
  // loopback spelling. Anything else (0.0.0.0, 172.17.0.1 — the runner's own
  // bridge address, explicitly called out in the card as forbidden here —
  // or any LAN/WG address) is refused at startup, not bound and hoped about.
  defaultHost: '127.0.0.1',
  allowedHosts: new Set(['127.0.0.1', 'localhost', '::1']),

  // Measured free (card 27's `must:`); 4030-4032 are claude-runner's stations.
  defaultPort: 4033,

  // Card's kill switch. Absence of the file = console on.
  defaultStateFile: '/etc/atlas/session-console.state',

  // `station` is a KEY into the server-side SESSION_CONSOLE_STATIONS list,
  // never a filesystem path from HTTP — this regex is what makes that true.
  stationKeyPattern: /^[a-z][a-z0-9_-]{0,31}$/,

  // `claude agents --json --all`'s own short id format.
  shortIdPattern: /^[0-9a-f]{8}$/,

  // Chain name pattern, ported from aatilis_ops/tools/claude-sessions/
  // role_addr.py's `r"\(" + re.escape(role) + r"-M(\d+)\)\s*$"`, generalised
  // here to extract the code instead of matching one known role.
  chainNamePattern: /\(([A-Za-z][A-Za-z0-9]*)-M(\d+)\)\s*$/,

  // role_addr.py's DEAD set — a chain's "live self" excludes these.
  deadStates: new Set(['stopped', 'failed']),

  // Card: "transcript: ... حداکثر N=50".
  maxTranscriptTail: 50,
  defaultTranscriptTail: 20,

  // Card: "سطل توکن: ۶۰ خواندن/دقیقه به‌ازای توکن".
  rateLimitPerMinute: 60,
  rateLimitWindowMs: 60_000,

  // `claude agents --json --all` / `claude --version` must not hang the
  // whole request if the binary or station is somehow stuck. Not asked for
  // by the card explicitly, but the same "refuse to hang" spirit as the
  // runner's refusal to guess a binary path — a read endpoint that can block
  // forever on one bad station is worse than one that times out and reports
  // `{station, error}` for it.
  cliTimeoutMs: 10_000,

  // Cap on a job's state.json — these files are small (a few KB observed on
  // this machine); this is a sanity ceiling against a corrupt/huge file, not
  // a real-world limit.
  maxStateFileBytes: 2_000_000,

  // Cap on how much of timeline.jsonl a single request may return, so an
  // `offset=0` on a very old job can't return many-MB in one response. The
  // client just calls again with the returned next-offset for the rest —
  // same "tail is cheap" shape the design doc asks for, just chunked.
  maxTimelineChunkBytes: 1_000_000,
};
