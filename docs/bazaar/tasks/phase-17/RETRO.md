# RETRO — bazaar / phase 17 step 5, session BZR-M18 (1405/07/27)

> Written by hand: `/impl-retro` is not installed for user `tech01` (no `impl-retro/SKILL.md` anywhere under
> `~/.claude` or the repo's `.claude/skills/`), and `scripts/ops/retro.sh --manager --since 2` prints
> `no matching sessions` because `session-report.sh` exits 1 for this user (also seen by `ledger.sh claim`).
> **Whoever owns `docs/core/ops/` applies the rows below.** None were applied to the protocol docs in this session.

## Measured findings

| # | finding | evidence | where it belongs |
|---|---|---|---|
| 1 | `impl-verify` at `maxTurns` 60 cannot finish one half of a 27-row live card. Every run needed 1–2 `SendMessage` resumes (A: 2, B1: 1, B2: 2), and B2 ended at ~190k subagent tokens | four runs this session; C (3 rows) fit in one go | `IMPLEMENTATION_MANAGEMENT.md` §۳ «تلهٔ مرورگر»: split live verification into ≤5-row runs, not halves |
| 2 | A verify run that writes state (reopen, deletes a DRAFT, adds a quarter) leaves the DB unusable for the next run. B1 had to drop and recreate it | run A's final-state report | card template for live cards: each run names its starting state and its own reset step |
| 3 | The `copy:` pointer of a fixture card was wrong in a way that reproduces the bug. `purchasePrice ?? 0` (POS) is the defect; `resolveCostBasis` was the right source. The worker caught it, and this led to card ۱۸ (a real POS defect) | 13g report | `PROMPTS.md` §۵: when a fixture fixes a value, point `copy:` at the domain function, not at the route that writes it |
| 4 | The live and stored branches of one report drifted twice in one file (purchases term; reopen flags). Neither was caught by tsc or vitest; both surfaced only in a browser | run B1 note, run B2 row ۲۷ | `PITFALLS.md`: a route with `live`/`snapshot` branches gets a test that both emit the same keys and meaning |
| 5 | Workers' tsc reports carry one pre-existing error (`lib/sponsor/import-roster.ts:21`, missing `@atlas/excel-import` types). Every worker had to argue it away | cards ۱۷ ۱۸ ۱۹ | a chore card: fix it or record it in `VERIFY_ENV.md`-style baseline |
| 6 | `card-audit.sh` glob false positive on `dir/**` and `[id]/**` | BZR-M16 trap 2, still open | `scripts/ops/card-audit.sh` |
| 7 | `session-report.sh --self/--manager` exits 1 for `tech01`, so the ledger's collision guard and the context check (`--self`) are both blind on this station | `ledger.sh claim` stderr | ops tooling, second-station gaps (ORG-M2) |

## Open for ۰۴

- ~~Backfill of old zero-cost items~~ and ~~the old-returns study~~: ۰۴ approved both 1405/07/27, and card ۲۰ (`c4ca7819`) built them as one script (`--report` = the study). **Still to do:** Saeed/PMO runs it on production after deploy, per `docs/bazaar/deployment/BACKFILL_SALE_ITEM_COST.md`. This station cannot reach production.
- Order of ROADMAP phases ۲۳ (module roles) and ۲۶ (activity log).
- Gaps carried: `PeriodDistributionRow` lacks stakeholder `kind` (card ۱۰); `ValuationLine` lacks product name (card ۱۷).
