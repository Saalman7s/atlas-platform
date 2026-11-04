#!/usr/bin/env node
'use strict';

// __checks__/strip-rc.check.js — SMO-M30
//
// Proves:
//   1. `stripRemoteControl` removes all forms of --remote-control /
//      --remote-control-session-name-prefix without touching other flags.
//   2. `applyRcPolicy` (successor.js) is a passthrough when rcMode='on'
//      and strips when rcMode='off'.
//   3. `computeWakeArgs` (wake.js) correctly decides skipRespawn and
//      produces clean flags, in both rcMode='on' and rcMode='off'.
//
//   node services/session-console/__checks__/strip-rc.check.js

const { stripRemoteControl, hasRemoteControl } = require('../lib/strip-rc');
const { applyRcPolicy, substituteName } = require('../lib/successor');
const { computeWakeArgs } = require('../lib/wake');

let passed = 0;
let failed = 0;

function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label}`);
    console.error(`  got:  ${JSON.stringify(actual)}`);
    console.error(`  want: ${JSON.stringify(expected)}`);
    failed++;
  }
}

// ── 1. stripRemoteControl — all forms ────────────────────────────────────

// empty / non-array
check('empty array → []', stripRemoteControl([]), []);
check('non-array null → []', stripRemoteControl(null), []);
check('non-array undefined → []', stripRemoteControl(undefined), []);

// bare flag with no value (the measured real shape, wake.js comment §94-96)
check(
  'bare --remote-control immediately followed by --model (not consumed)',
  stripRemoteControl(['--permission-mode', 'bypassPermissions', '-n', 'الف', '--remote-control', '--model', 'opus']),
  ['--permission-mode', 'bypassPermissions', '-n', 'الف', '--model', 'opus'],
);

// bare flag followed by a plain value (two-token form)
check(
  'bare --remote-control followed by a plain value (consumed)',
  stripRemoteControl(['--remote-control', 'my-session', '--model', 'sonnet']),
  ['--model', 'sonnet'],
);

// embedded-value form
check(
  '--remote-control=<value> (single embedded token) stripped',
  stripRemoteControl(['--bg', '--remote-control=my-session', '-n', 'test']),
  ['--bg', '-n', 'test'],
);

// session-name-prefix — bare
check(
  '--remote-control-session-name-prefix bare (no value) stripped',
  stripRemoteControl(['--remote-control-session-name-prefix', '--model', 'opus']),
  ['--model', 'opus'],
);

// session-name-prefix — bare with value
check(
  '--remote-control-session-name-prefix with value stripped (two-token)',
  stripRemoteControl(['--remote-control-session-name-prefix', 'prefix-', '--model', 'opus']),
  ['--model', 'opus'],
);

// session-name-prefix — embedded
check(
  '--remote-control-session-name-prefix=value embedded stripped',
  stripRemoteControl(['--remote-control-session-name-prefix=prefix-', '--model', 'opus']),
  ['--model', 'opus'],
);

// no RC flags at all — passes through unchanged
const noRcFlags = ['--permission-mode', 'bypassPermissions', '-n', 'ب', '--model', 'opus'];
check('no RC flags — array passes through unchanged', stripRemoteControl(noRcFlags), noRcFlags);

// multiple RC forms in one array
check(
  'multiple RC forms stripped, non-RC flags kept',
  stripRemoteControl([
    '--bg',
    '--remote-control=A',
    '--remote-control',
    'B',
    '--remote-control',
    '--model',
    'opus',
  ]),
  ['--bg', '--model', 'opus'],
);

// hasRemoteControl
check('hasRemoteControl: array with bare --remote-control → true', hasRemoteControl(['--remote-control', '--model']), true);
check('hasRemoteControl: array with embedded --remote-control=x → true', hasRemoteControl(['--remote-control=x']), true);
check('hasRemoteControl: array with no RC → false', hasRemoteControl(['--model', 'opus']), false);
check('hasRemoteControl: empty array → false', hasRemoteControl([]), false);

// ── 2. applyRcPolicy (successor.js) ──────────────────────────────────────

// When rcMode='on', passes flags through unchanged.
const flagsWithRc = ['--permission-mode', 'bypassPermissions', '-n', 'مدیر', '--remote-control', '--model', 'opus'];
check(
  'applyRcPolicy rcMode=on → passthrough (RC kept)',
  applyRcPolicy(flagsWithRc, 'on'),
  flagsWithRc,
);

// When rcMode='off', strips RC.
check(
  'applyRcPolicy rcMode=off → RC stripped',
  applyRcPolicy(flagsWithRc, 'off'),
  ['--permission-mode', 'bypassPermissions', '-n', 'مدیر', '--model', 'opus'],
);

// No RC in flags — both modes are identical (no stripping needed).
const cleanFlags = ['--permission-mode', 'bypassPermissions', '-n', 'مدیر', '--model', 'opus'];
check('applyRcPolicy rcMode=off on clean flags → unchanged', applyRcPolicy(cleanFlags, 'off'), cleanFlags);

// RC name substitution + strip (via substituteName + applyRcPolicy):
// Real measured shape: '--remote-control' bare (no value). Substitution
// does NOT change the bare form (it only touches an RC whose value is the
// exact old name). After strip, '--remote-control' is gone entirely.
const realFlags = [
  '--permission-mode', 'bypassPermissions',
  '-n', 'مدیر — پنل (SMO-M12)',
  '--remote-control',
  '--model', 'opus',
];
const subResult = substituteName(realFlags, 'مدیر — پنل (SMO-M13)', 'off');
check(
  'substituteName rcMode=off: does NOT substitute into bare --remote-control',
  subResult,
  ['--permission-mode', 'bypassPermissions', '-n', 'مدیر — پنل (SMO-M13)', '--remote-control', '--model', 'opus'],
);
check(
  'applyRcPolicy on substituteName result strips bare --remote-control',
  applyRcPolicy(subResult, 'off'),
  ['--permission-mode', 'bypassPermissions', '-n', 'مدیر — پنل (SMO-M13)', '--model', 'opus'],
);

// RC name substitution with embedded --remote-control=<oldName> form and
// rcMode='on' (substitution runs, RC kept).
const embeddedRcFlags = [
  '--permission-mode', 'bypassPermissions',
  '-n', 'مدیر — پنل (SMO-M12)',
  '--remote-control=مدیر — پنل (SMO-M12)',
  '--model', 'opus',
];
check(
  'substituteName rcMode=on: substitutes embedded --remote-control=<old>',
  substituteName(embeddedRcFlags, 'مدیر — پنل (SMO-M13)', 'on'),
  [
    '--permission-mode', 'bypassPermissions',
    '-n', 'مدیر — پنل (SMO-M13)',
    '--remote-control=مدیر — پنل (SMO-M13)',
    '--model', 'opus',
  ],
);

// ── 3. computeWakeArgs (wake.js) ──────────────────────────────────────────
// Mode 1 (claude respawn) is ALWAYS tried first regardless of RC — the
// CLAUDE.md rule requires it for stopped sessions. computeWakeArgs only
// computes cleanFlags for mode 2 (the fallback when mode 1 fails).

// rcMode='on' — cleanFlags = original (no stripping)
check(
  'computeWakeArgs rcMode=on: cleanFlags=original (RC kept for mode 2)',
  computeWakeArgs(['--permission-mode', 'bypassPermissions', '-n', 'الف', '--remote-control', '--model', 'opus'], 'on'),
  {
    cleanFlags: ['--permission-mode', 'bypassPermissions', '-n', 'الف', '--remote-control', '--model', 'opus'],
  },
);

// rcMode='off', flags have --remote-control → stripped for mode 2
check(
  'computeWakeArgs rcMode=off with --remote-control: RC stripped for mode 2',
  computeWakeArgs(['--permission-mode', 'bypassPermissions', '-n', 'الف', '--remote-control', '--model', 'opus'], 'off'),
  {
    cleanFlags: ['--permission-mode', 'bypassPermissions', '-n', 'الف', '--model', 'opus'],
  },
);

// rcMode='off', flags have NO --remote-control → passthrough
check(
  'computeWakeArgs rcMode=off without --remote-control: cleanFlags unchanged',
  computeWakeArgs(['--permission-mode', 'bypassPermissions', '-n', 'الف', '--model', 'opus'], 'off'),
  {
    cleanFlags: ['--permission-mode', 'bypassPermissions', '-n', 'الف', '--model', 'opus'],
  },
);

// rcMode='off', embedded --remote-control=<value> → stripped
check(
  'computeWakeArgs rcMode=off with embedded --remote-control=x: stripped',
  computeWakeArgs(['-n', 'ب', '--remote-control=ب', '--model', 'haiku'], 'off'),
  {
    cleanFlags: ['-n', 'ب', '--model', 'haiku'],
  },
);

// rcMode='off', empty array
check(
  'computeWakeArgs rcMode=off empty array: cleanFlags=[]',
  computeWakeArgs([], 'off'),
  { cleanFlags: [] },
);

// ── summary ───────────────────────────────────────────────────────────────
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
