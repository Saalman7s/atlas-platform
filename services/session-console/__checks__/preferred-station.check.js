#!/usr/bin/env node
'use strict';

// __checks__/preferred-station.check.js — A3
//
// Proves planSuccessor's optional 4th arg (`preferredStation`):
//   1. omitted/null/'' => byte-for-bit today's behavior (member's own station).
//   2. a configured station => plan spawns there (station + stationDir swap),
//      cwd stays the member's own, flags/newName unchanged.
//   3. an unknown station => { ok:false, error:'invalid_station' } (never a
//      pass-through, never a guess) — on BOTH the live-self and closed-chain
//      paths.
//
// Scratch `state.json` files under a temp dir stand in for the real
// CLAUDE_CONFIG_DIRs, so `enrichWithJobState` reads respawnFlags/cwd the
// same way production does (no faking of the enrichment itself).
//
//   node services/session-console/__checks__/preferred-station.check.js

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { planSuccessor } = require('../lib/successor');

let passed = 0;
let failed = 0;
function check(label, cond, detail) {
  if (cond) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
    failed++;
  }
}

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'a3-preferred-station-'));
try {
  const stations = new Map([
    ['saeed', path.join(scratch, 'cfg-saeed')],
    ['redman', path.join(scratch, 'cfg-redman')],
  ]);
  for (const dir of stations.values()) fs.mkdirSync(dir, { recursive: true });

  function writeState(station, short, respawnFlags, cwd) {
    const jobDir = path.join(stations.get(station), 'jobs', short);
    fs.mkdirSync(jobDir, { recursive: true });
    fs.writeFileSync(path.join(jobDir, 'state.json'), JSON.stringify({ respawnFlags, cwd }));
  }

  // Live chain: LIVE-M2 not-dead on saeed.
  writeState('saeed', 'aaaa1111', ['-n', 'مدیر (LIVE-M2)'], '/repo');
  const liveRows = [
    { station: 'saeed', id: 'aaaa1111', name: 'مدیر (LIVE-M2)', cwd: '/repo', state: 'blocked' },
  ];

  // Closed chain: both members stopped; newest (TST-M2) carries the flags.
  writeState('saeed', 'bbbb2222', ['-n', 'مدیر (TST-M2)'], '/repo');
  writeState('saeed', 'bbbb1111', [], '/repo');
  const closedRows = [
    { station: 'saeed', id: 'bbbb2222', name: 'مدیر (TST-M2)', cwd: '/repo', state: 'stopped' },
    { station: 'saeed', id: 'bbbb1111', name: 'مدیر (TST-M1)', cwd: '/repo', state: 'stopped' },
  ];

  // 1. omitted — live path keeps the member's own station.
  const baseLive = planSuccessor(liveRows, stations, 'LIVE');
  check('live: no preference => member station', baseLive.ok === true && baseLive.station === 'saeed' && baseLive.stationDir === stations.get('saeed'), JSON.stringify(baseLive));
  check('live: no preference => cwd from state.json', baseLive.cwd === '/repo');

  // 2. configured preference — live path moves to redman, cwd stays.
  const prefLive = planSuccessor(liveRows, stations, 'LIVE', 'redman');
  check('live: preferred station honored', prefLive.ok === true && prefLive.station === 'redman' && prefLive.stationDir === stations.get('redman'), JSON.stringify(prefLive));
  check('live: preferred station keeps member cwd', prefLive.cwd === '/repo');
  check('live: flags identical with/without preference', JSON.stringify(prefLive.flags) === JSON.stringify(baseLive.flags));
  check('live: newName identical with/without preference', prefLive.newName === baseLive.newName);

  // 3. unknown preference — rejected, never a pass-through.
  const badLive = planSuccessor(liveRows, stations, 'LIVE', 'ghost');
  check('live: unknown station => invalid_station', badLive.ok === false && badLive.error === 'invalid_station', JSON.stringify(badLive));

  // 4. closed-chain path: same three rules.
  const baseClosed = planSuccessor(closedRows, stations, 'TST');
  check('closed: no preference => newest member station', baseClosed.ok === true && baseClosed.station === 'saeed', JSON.stringify(baseClosed));
  const prefClosed = planSuccessor(closedRows, stations, 'TST', 'redman');
  check('closed: preferred station honored', prefClosed.ok === true && prefClosed.station === 'redman' && prefClosed.stationDir === stations.get('redman'), JSON.stringify(prefClosed));
  check('closed: preferred station keeps member cwd', prefClosed.cwd === '/repo');
  const badClosed = planSuccessor(closedRows, stations, 'TST', 'ghost');
  check('closed: unknown station => invalid_station', badClosed.ok === false && badClosed.error === 'invalid_station', JSON.stringify(badClosed));
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
