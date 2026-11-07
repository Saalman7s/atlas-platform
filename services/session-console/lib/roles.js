'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

/**
 * Card 54 (docs/smart-org/tasks/chat/cards/54.md), corrected by the
 * PMO-M26 message folded into that card's `must:` list. `GET /roles`
 * reads the EXC-owned role registry (contract: `EXC-ROLES-BRIEF.md`,
 * landed file: `docs/core/ops/ledger/roles.json`, commits `6d581f20`
 * `759b081f`) and returns the subset the panel's "new" button needs to
 * drive the two existing write verbs (`wake`/`successor`) — never
 * anything a client sends. Read-only, from disk, same posture as
 * stations.js and session-state.js: a bad ROW is discarded (counted in
 * `skipped`), never a 500; a bad FILE (missing, oversized, malformed
 * JSON, wrong shape) is the caller's job to turn into `503
 * roles_unavailable`, which is why every one of those failure modes
 * below throws instead of swallowing anything.
 *
 * `respawnFlags` are NEVER read or derived from this file — DESIGN.md
 * §۴-۱ already gets those from a live/dead chain member's own
 * `state.json`. This module's whole job is `station`/`cwd`/`model`, the
 * three fields DESIGN-51.md م‌۶ says `apps.tsv` does not carry and a new
 * chain cannot be built without. Card 55 consumes this module directly —
 * keep `listRoles`'s signature (`stations` in, `{ roles, skipped }` out)
 * stable.
 */

function resolveRolesFilePath() {
  return process.env.SESSION_CONSOLE_ROLES_FILE || config.defaultRolesFile;
}

function isValidModel(model) {
  return typeof model === 'string' && config.roleModelPattern.test(model);
}

function isValidRow(row, stations) {
  return Boolean(
    row &&
      typeof row === 'object' &&
      typeof row.code === 'string' &&
      config.chainCodePattern.test(row.code) &&
      (row.kind === 'role' || row.kind === 'app') &&
      typeof row.label === 'string' &&
      row.label.length > 0 &&
      typeof row.station === 'string' &&
      stations.has(row.station) &&
      typeof row.cwd === 'string' &&
      path.isAbsolute(row.cwd)
  );
}

/**
 * Reads the roles file fresh on every call — no caching. EXC owns the
 * file and may rewrite it between requests; a cached, stale answer here
 * would be a silently wrong "new" button, worse than the extra disk
 * read. Returns `{ roles, skipped }`; throws on anything that means the
 * file itself cannot be trusted (missing, oversized, malformed JSON, or
 * its `roles` key is not an array) — `server.js` turns any throw here
 * into `503 roles_unavailable`, never a 500.
 */
function listRoles(stations) {
  const rolesFilePath = resolveRolesFilePath();

  const stat = fs.statSync(rolesFilePath); // throws ENOENT if missing
  if (stat.size > config.maxRolesFileBytes) {
    throw new Error(`roles file is ${stat.size} bytes, over the ${config.maxRolesFileBytes}-byte sanity cap`);
  }

  const raw = fs.readFileSync(rolesFilePath, 'utf8');
  const parsed = JSON.parse(raw); // throws SyntaxError on malformed JSON

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.roles)) {
    throw new Error('roles file has no top-level "roles" array');
  }

  const unverified = new Set(Array.isArray(parsed.unverified) ? parsed.unverified : []);

  const roles = [];
  let skipped = 0;
  for (const row of parsed.roles) {
    if (row && typeof row === 'object' && row.active === false) {
      // Deliberately excluded from `skipped`: EXC choosing to hide a row
      // is not a malformed row the panel needs to be told about.
      continue;
    }
    if (!isValidRow(row, stations) || !isValidModel(row.model)) {
      skipped += 1;
      continue;
    }
    roles.push({
      code: row.code,
      kind: row.kind,
      label: row.label,
      station: row.station,
      cwd: row.cwd,
      model: row.model,
      active: true,
      ...(row.titleTemplate !== undefined ? { titleTemplate: row.titleTemplate } : {}),
      ...(row.firstTurnHint !== undefined ? { firstTurnHint: row.firstTurnHint } : {}),
      verified: !unverified.has(row.code),
    });
  }

  return { roles, skipped };
}

module.exports = { listRoles };
