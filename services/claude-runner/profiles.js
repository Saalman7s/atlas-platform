'use strict';

const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');

/**
 * card 32 (`docs/smart-org/tasks/chat/cards/32.md`) · spec
 * `docs/smart-org/features/staff-access/DESIGN.md` §۱ (decisions ۲, ۳, ۵), §۴ (S2, S3).
 *
 * 🔴 This file exists ONLY because `docs/smart-org/tasks/chat/PACK.md` row 32
 * overrides the card: `config.js` is FORBIDDEN to touch, even though the
 * card itself lists it as a path. The card's own plan was "add a readonly
 * branch inside config.js"; the pack row vetoes that (manager prompt +
 * Saeed's route-1 tool policy) and asks for a NEW module instead, so the
 * owner profile's one existing file stays byte-identical and the three live
 * owner instances (172.17.0.1:4030/31/32) see zero behavioural change,
 * provably (`git diff -- services/claude-runner/config.js` is empty).
 *
 * `resolveProfile(fail)` is called once at server.js startup, in the same
 * style as the CLAUDE_RUNNER_BIN/TOKEN/CONFIG_DIR checks already there:
 * missing or wrong env ⇒ `fail()` (prints and exits) BEFORE the HTTP server
 * ever binds a port — never "start and guess", and never "start and fail on
 * the first request". It returns `{ profile, cwd, extraArgs }`:
 *   - `cwd`: where the spawned `claude` process runs.
 *   - `extraArgs`: the profile-specific flags server.js appends to the
 *     fixed `-p/--output-format/--verbose/--include-partial-messages[/--resume]`
 *     args it already builds for every request, regardless of profile.
 *
 * `fail` is injected (not required directly) so this module has no global
 * side effect of its own on require — every exit path is explicit and
 * attributable to the caller's own `fail()`, same contract server.js already
 * uses for its other required-env checks.
 */

const KNOWN_PROFILES = new Set(['owner', 'readonly', 'bypass']);

// Card 58 — sanity cap on `route-one-instructions.md` (resolveBypassProfile,
// below), same pattern `services/session-console/lib/roles.js` uses for its
// roles file: `statSync` the size BEFORE `readFileSync`, so a corrupted or
// absurdly large file is a clean refuse-to-start, never an attempt to read
// an unbounded amount of data into one CLI argument.
const MAX_ROUTE_ONE_INSTRUCTIONS_BYTES = 200_000;

function resolveProfile(fail) {
  const raw = process.env.CLAUDE_RUNNER_PROFILE;
  const profile = raw === undefined || raw === '' ? 'owner' : raw;

  if (!KNOWN_PROFILES.has(profile)) {
    fail(
      `CLAUDE_RUNNER_PROFILE="${profile}" is not recognised. Use "owner" (the ` +
        'default), "readonly" or "bypass" — refusing to start and guess at an ' +
        'unknown value.'
    );
    return null; // unreachable once fail() exits; keeps this function's shape explicit.
  }

  if (profile === 'owner') return resolveOwnerProfile();
  if (profile === 'readonly') return resolveReadonlyProfile(fail);
  return resolveBypassProfile(fail);
}

// 🔴 Owner default must not change. This reads the exact same `config.js`
// fields server.js read directly before this file existed, and builds the
// exact same two conditional flags server.js built directly before — just
// relocated here so both profiles' arg-building lives in one place. Nothing
// about `config.js` itself, or what it is read for, changes.
function resolveOwnerProfile() {
  const extraArgs = [];
  if (config.permissionMode) {
    extraArgs.push('--permission-mode', config.permissionMode);
  }
  if (Array.isArray(config.allowedTools) && config.allowedTools.length > 0) {
    extraArgs.push('--allowedTools', config.allowedTools.join(','));
  }
  return { profile: 'owner', cwd: config.cwd, extraArgs };
}

function resolveReadonlyProfile(fail) {
  // 🔴 Operational gate, not a code gate (DESIGN.md §۴ S3, card 32's own
  // words: "the SSRF boundary is the network, not the tool list"). The
  // readonly profile turns `WebFetch` on; `WebFetch` is an SSRF path to
  // 10/8, 172.16/12, 192.168/16, 169.254.169.254 and loopback until this
  // instance's uid has the per-uid network egress guard (card 34) running
  // on whatever machine actually hosts it. This env var is what turns that
  // requirement from a sentence in a doc into something that cannot be
  // forgotten: no value (or anything other than the literal "yes") ⇒ refuse
  // to start, every time, on every machine.
  if (process.env.CLAUDE_RUNNER_EGRESS_GUARDED !== 'yes') {
    fail(
      'CLAUDE_RUNNER_PROFILE=readonly requires CLAUDE_RUNNER_EGRESS_GUARDED=yes. ' +
        'This profile turns WebFetch on; WebFetch is an SSRF path to private ' +
        'ranges and the metadata address until the per-uid egress guard (card 34) ' +
        "is actually running for this instance's uid. Refusing to start rather " +
        'than running an unguarded WebFetch.'
    );
    return null;
  }

  const rawCwd = process.env.CLAUDE_RUNNER_CWD;
  if (!rawCwd) {
    fail(
      'CLAUDE_RUNNER_PROFILE=readonly requires CLAUDE_RUNNER_CWD (no default — ' +
        'this must name the employee clone directory explicitly, e.g. ' +
        '/srv/claude/<user>/atlas-platform, never guessed).'
    );
    return null;
  }

  // (a) exists, (b) is not under /home/saeed — both from the card, in that
  // order. `realpathSync` does double duty: it is how (a) is actually
  // checked (it throws for a path that does not exist), and it resolves any
  // symlink before the (b) containment check runs, so a symlink planted
  // inside an otherwise-fine clone directory cannot point back into
  // /home/saeed and slip past a plain string check.
  let resolvedCwd;
  try {
    resolvedCwd = fs.realpathSync(rawCwd);
  } catch {
    fail(`CLAUDE_RUNNER_CWD="${rawCwd}" does not exist.`);
    return null;
  }

  const forbiddenRoot = '/home/saeed';
  const isUnderForbiddenRoot =
    resolvedCwd === forbiddenRoot || resolvedCwd.startsWith(forbiddenRoot + path.sep);
  if (isUnderForbiddenRoot) {
    fail(
      `CLAUDE_RUNNER_CWD="${resolvedCwd}" is under ${forbiddenRoot} — refusing to ` +
        'start. The readonly profile is for an employee clone directory (e.g. ' +
        "/srv/claude/<user>/atlas-platform), never Saeed's own home directory."
    );
    return null;
  }

  return {
    profile: 'readonly',
    cwd: resolvedCwd,
    // `--restricted` is the spine (DESIGN.md §۱ decision ۵ / card 32's own
    // words), not `--tools`: it is what removes command-execution tools,
    // confines file tools to the working directories, ignores
    // user/project/local settings files, and rejects bypassPermissions — a
    // hand-picked allow-list alone gives none of those four.
    extraArgs: [
      '--restricted',
      '--tools',
      // 🟢 WebFetch is ON, deliberately (Saeed's answer B3, PACK.md
      // `SMO-M11`) — and because `--restricted` removes WebFetch BY DEFAULT
      // along with the command-execution tools, it must be named explicitly
      // here or the next reader will "clean up" what looks like a
      // redundant entry and silently turn it back off.
      'Read,Glob,Grep,WebSearch,WebFetch',
      '--permission-mode',
      'default',
      '--permission-prompts',
      'none',
      '--add-dir',
      resolvedCwd,
      '--strict-mcp-config',
    ],
  };
}

// Card 58 (`DESIGN-PERUSER.md` §۱/§۳, `PACK.md` decision ۲۰/۲۰-الف and SMO-M22
// question ۱ ⇒ option ۱): "every panel user gets full device+station access,
// bypassPermissions, on their OWN linux user only — except owner (saeed),
// who sees everyone's". `bypass` is that non-owner station's runner profile:
// no `--restricted`, no `--tools` allow-list at all — every tool the CLI has,
// including `Bash`/`WebFetch`, in the same breath as `bypassPermissions`
// below. That is deliberately wide; the boundary is this process's own uid
// (DESIGN-PERUSER.md §۳: uid + 0700 homes, no sudo/docker, port guard,
// `--uid-owner` on 4030-4032, and the egress guard checked below) — never a
// tool list, because bypass does not have one to narrow.
//
// Four startup guards, all with `fail()`, all BEFORE server.js ever binds a
// port — same contract as resolveReadonlyProfile's guards above, in the
// order the card lists them:
//   1) CLAUDE_RUNNER_CWD unset.
//   2) the path it names does not exist.
//   3) the resolved path is /home/saeed or under it — SECURITY-MEANING, not
//      style: `~saeed/.ssh/claude_agent_ed25519` under there is root on the
//      Proxmox host, so this is checked on the `realpathSync`-resolved path,
//      never the raw string (a symlink inside an otherwise-fine station
//      directory could otherwise point back into /home/saeed).
//   4) CLAUDE_RUNNER_EGRESS_GUARDED !== 'yes' — bypass opens WebFetch/Bash;
//      the SSRF/network boundary for that is the per-uid egress guard
//      (card 34's dev-egress-guard.service), never this tool list.
//
// A fifth guard follows, for a trap this card exists to close: this
// service's own `CLAUDE.md` (decision ۱۹ — never call `AskUserQuestion`, ask
// in plain text instead) only loads when `cwd` IS this service's own
// directory. With `CLAUDE_RUNNER_CWD` pointed at the station user's own
// project directory it never loads, so the agent calls `AskUserQuestion`
// again and the panel chat (which has no UI for that tool) shows nothing.
// `route-one-instructions.md` carries the identical rule in plain text, read
// here in Node and appended with `--append-system-prompt <text>` — never
// `--append-system-prompt-file <path>` (verified to exist on this CLI, but
// its path must be readable by the CHILD's own uid, which varies per clone;
// reading it here, as this process's own uid, removes that variable
// entirely). Missing or empty ⇒ `fail()`, never "start without the rule".
function resolveBypassProfile(fail) {
  const rawCwd = process.env.CLAUDE_RUNNER_CWD;
  if (!rawCwd) {
    fail(
      'CLAUDE_RUNNER_PROFILE=bypass requires CLAUDE_RUNNER_CWD (no default — ' +
        "this must name the station user's own project directory explicitly, " +
        'e.g. /home/tech01/projects, never guessed).'
    );
    return null;
  }

  let resolvedCwd;
  try {
    resolvedCwd = fs.realpathSync(rawCwd);
  } catch {
    fail(`CLAUDE_RUNNER_CWD="${rawCwd}" does not exist.`);
    return null;
  }

  const forbiddenRoot = '/home/saeed';
  const isUnderForbiddenRoot =
    resolvedCwd === forbiddenRoot || resolvedCwd.startsWith(forbiddenRoot + path.sep);
  if (isUnderForbiddenRoot) {
    fail(
      `CLAUDE_RUNNER_CWD="${resolvedCwd}" is under ${forbiddenRoot} — refusing to ` +
        "start. The bypass profile is for a station user's own project " +
        "directory (e.g. /home/tech01/projects), never Saeed's own home " +
        'directory.'
    );
    return null;
  }

  if (process.env.CLAUDE_RUNNER_EGRESS_GUARDED !== 'yes') {
    fail(
      'CLAUDE_RUNNER_PROFILE=bypass requires CLAUDE_RUNNER_EGRESS_GUARDED=yes. ' +
        'This profile opens every tool, including WebFetch and Bash, under ' +
        'bypassPermissions; the SSRF/network boundary for that is the per-uid ' +
        'egress guard (card 34), never a tool list. Refusing to start rather ' +
        'than running an unguarded bypass.'
    );
    return null;
  }

  const instructionsPath = path.join(__dirname, 'route-one-instructions.md');
  let stat;
  try {
    stat = fs.statSync(instructionsPath);
  } catch (err) {
    fail(`route-one-instructions.md could not be read: ${err.message}`);
    return null;
  }
  if (stat.size > MAX_ROUTE_ONE_INSTRUCTIONS_BYTES) {
    fail(
      `route-one-instructions.md is ${stat.size} bytes, over the ` +
        `${MAX_ROUTE_ONE_INSTRUCTIONS_BYTES}-byte sanity cap.`
    );
    return null;
  }

  let instructions;
  try {
    instructions = fs.readFileSync(instructionsPath, 'utf8');
  } catch (err) {
    fail(`route-one-instructions.md could not be read: ${err.message}`);
    return null;
  }
  if (!instructions.trim()) {
    fail('route-one-instructions.md is empty — refusing to start without it.');
    return null;
  }

  return {
    profile: 'bypass',
    cwd: resolvedCwd,
    extraArgs: [
      '--permission-mode',
      'bypassPermissions',
      '--permission-prompts',
      'none',
      '--add-dir',
      resolvedCwd,
      '--strict-mcp-config',
      '--append-system-prompt',
      instructions,
    ],
  };
}

module.exports = { resolveProfile };
