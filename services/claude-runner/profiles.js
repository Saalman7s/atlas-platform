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

const KNOWN_PROFILES = new Set(['owner', 'readonly']);

function resolveProfile(fail) {
  const raw = process.env.CLAUDE_RUNNER_PROFILE;
  const profile = raw === undefined || raw === '' ? 'owner' : raw;

  if (!KNOWN_PROFILES.has(profile)) {
    fail(
      `CLAUDE_RUNNER_PROFILE="${profile}" is not recognised. Use "owner" (the ` +
        'default) or "readonly" — refusing to start and guess at an unknown value.'
    );
    return null; // unreachable once fail() exits; keeps this function's shape explicit.
  }

  return profile === 'owner' ? resolveOwnerProfile() : resolveReadonlyProfile(fail);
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

module.exports = { resolveProfile };
