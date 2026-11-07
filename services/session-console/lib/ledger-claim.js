'use strict';

const { execFile } = require('node:child_process');
const { chainCodePattern, ledgerScriptPath, ledgerClaimTimeoutMs } = require('../config');

/**
 * Card 55 bullet م‌۹ ("کد از دفتر، نه از `nextName`"): this module does
 * exactly one thing — run `scripts/ops/ledger.sh claim --app <slug>
 * --title <title>` as an argv array (never `shell: true`, card's own
 * rule) and hand back its one-line stdout, the newly claimed session code
 * (`ledger.sh`'s own comment at `cmd_claim`: "claim is the AUTHORITATIVE
 * allocator" — it allocates AND writes the `sessions.jsonl` row in one
 * locked step, which is exactly why this path exists instead of calling
 * `successor.js`'s own `nextName` a second time: two managers computing
 * the same next number locally is the collision measured live
 * ۱۴۰۵/۰۷/۰۷ that this card cites).
 *
 * `ledger.sh`'s own code shape is always `<PREFIX>-M<n>` (see
 * `cmd_claim`'s `code = f"{prefix}-M{best_n + 1}"`), never a bare prefix —
 * `chainCodePattern` is the same regex `/chains/:code/successor`'s route
 * param already validates a bare prefix against, so the full shape
 * checked here is that pattern plus the literal `-M<digits>` suffix.
 * Anything that fails this — a non-zero exit, empty stdout, more than one
 * non-blank line (a stray warning `ledger.sh` printed to stdout instead
 * of stderr would land here, and must not be mistaken for the code), or
 * a line that does not match — resolves `{ ok: false }`; the caller
 * (server.js) turns that into `409 ledger_claim_failed` and spawns
 * nothing (card's 🔴 rule).
 */
function claimLedgerCode(slug, title) {
  return new Promise((resolve) => {
    execFile(
      ledgerScriptPath,
      ['claim', '--app', slug, '--title', title],
      { timeout: ledgerClaimTimeoutMs },
      (err, stdout) => {
        if (err) {
          resolve({ ok: false, error: `ledger.sh claim failed: ${err.message}` });
          return;
        }
        const lines = stdout.split('\n').filter((line) => line.trim().length > 0);
        if (lines.length !== 1) {
          resolve({
            ok: false,
            error: `ledger.sh claim produced ${lines.length} non-blank stdout line(s), expected exactly 1`,
          });
          return;
        }
        const code = lines[0].trim();
        const match = /^([A-Za-z][A-Za-z0-9]*)-M\d+$/.exec(code);
        if (!match || !chainCodePattern.test(match[1])) {
          resolve({ ok: false, error: `ledger.sh claim returned a malformed code: ${JSON.stringify(code)}` });
          return;
        }
        resolve({ ok: true, code });
      }
    );
  });
}

module.exports = { claimLedgerCode };
