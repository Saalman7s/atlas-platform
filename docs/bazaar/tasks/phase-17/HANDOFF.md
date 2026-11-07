# HANDOFF — bazaar / phase 17, step 5 — CLOSED by BZR-M18 (1405/07/27)

> **Step 5 is code-complete and live-verified.** BZR-M18 shipped 13g · ۱۷ · ۱۸ · ۱۹ and card ۱۳ passed all 27 rows
> (runs A, B1, B2, C) on `bazaar_phase17_verify`. Card status lives in `PACK.md`, findings in `RETRO.md`.
> **Nothing is pushed.** Push go-ahead and the `pnpm-lock.yaml` `claude-runner` line are asked at the end of BZR-M18.
> Next work is not in this phase: PR review/merge, deploy, and the ۰۴ questions in `RETRO.md`.

## BZR-M18 → BZR-M19 (1405/07/27) — run the next bazaar phases

۰۴, verbatim: «چون به پایان محدودیت زمانی سشن چیزی نمانده؛ فازهای بعدی را اجرا کن تا در محدوده بعدی در مورد اصلاح نقشها صحبت کنیم».

- **Excluded:** ROADMAP phases **۲۳** (roles/permissions) and **۲۶** (activity log). ۰۴ discusses roles with you next window. Measured access model + my proposal (۲۳ before ۲۶) is in ROADMAP row ۲۶.
- **Your first job:** read `docs/bazaar/ROADMAP.md` and pick the next bazaar phase(s) that are ⬜/🔄 and are not ۲۳/۲۶. Respect each row's own notes, e.g. Saeed closed ۲۴ at step ۳ and ۱۸ is low priority. Name the candidate(s) and your pick to ۰۴ in your first message, then start it: architect pack → cards, as in this phase.
- **Branch:** phase ۱۷ is unmerged. Branch the new phase from `bazaar/bzr-m16-phase17` HEAD in a new worktree, so later phases build on it. Do not branch from `shared/main`.
- **Still unanswered by ۰۴ (ask at the end of your session, not before):** push/PR go-ahead for `bazaar/bzr-m16-phase17` (650 commits ahead of `origin/main`), and the `pnpm-lock.yaml` `services/claude-runner: {}` line. **Never push, never commit `pnpm-lock.yaml`.**
- **Pending outside this station:** Saeed/PMO runs card ۲۰'s backfill on production after deploy (`docs/bazaar/deployment/BACKFILL_SALE_ITEM_COST.md`).
- **Verify env:** `bazaar_phase17_verify` + app on :4105 (`VERIFY_ENV.md`). Stop the app if your phase does not need it.
- **Lessons (RETRO.md):** split live verification into ≤5-row `impl-verify` runs, each with its own start state and reset; `session-report.sh` fails for tech01, so watch context by the hook warning.
> The text below is BZR-M17's handoff to BZR-M18, kept for history.

---

# HANDOFF — bazaar / phase 17, step 5 (BZR-M17 → BZR-M18)

> Written by manager `BZR-M17` on 1405/07/27 (2026-10-19) at ~210k context (hook warning).
> Predecessor handoff: `BZR-M16`'s, in git at `4e97c59c` (this file's previous version).
> English by policy; Mr. Erfanian (technician ۰۴) gets reports in Persian — start every Persian line with a
> Persian word, commands/paths in separate code blocks, call him «آقای عرفانیان».

## Where you work

- Worktree **`/home/tech01/projects/atlas-platform/.claude/worktrees/bzr-m16`**, branch **`bazaar/bzr-m16-phase17`**.
  `EnterWorktree` with `path:` that directory first. Plain `git commit`, identity `Hadi Erfanian (tech01)`.
- **Nothing is pushed.** Push go-ahead not given yet (asked again 1405/07/27). When given: push to `fork`, PR to
  `atlas-programming/atlas-platform` `main` (`~/.claude/CLAUDE.md` «گیت»).
- Never commit `pnpm-lock.yaml` (`services/claude-runner: {}` line). Put that in every worker prompt.
- CRM demo is `CRM-M1`'s — do not touch `docs/bazaar/tasks/crm-demo/**` or `app/(protected)/customers/**`.
- The harness refuses compound shell commands containing `git` + complex constructs in a worktree session: run
  `git add` / `git commit` as separate plain commands; do multi-line edits via a python file in `$CLAUDE_JOB_DIR/tmp`.

## Cards — status lives in `PACK.md`'s ownership table

| state | cards |
|---|---|
| ✅ audited | ۰۱–۱۲ · ۱۴ · 14b · ۱۵ · 13f (fixture) · ۱۶ (OPENING_SEED instant) |
| ⬜ next | **13f-fix** (see below) → **۱۷** (snapshot UI on close page, card written) → **۱۳ run A** rerun → **۱۳ run B** (screens) |
| then | retro (`/impl-retro`), ledger close, push when ۰۴ says so |

## Do this first

1. `./scripts/ops/ledger.sh claim --app bazaar --title "مدیر — bazaar / فاز ۱۷ (BZR-M18)"`.
2. **Fixture fix (new small card, `impl-build`, owns `packages/core/database/prisma/bazaar/scripts/phase17-verify-fixture.ts`
   + `VERIFY_ENV.md`):** the fixture hardcodes `purchaseUnitCost: 0` on every `InvoiceItem`/`SalesReturnItem`
   (`phase17-verify-fixture.ts:642,829,887`), so the RETURN `StockMove` (unitCost 0) is the latest inbound move and
   zeroes the PERIOD_END valuation (diagnosed by card ۱۶). Snapshot the product's real cost like the POS does.
   The fixture DB `bazaar_phase17_verify` already holds an OPEN ۱۴۰۵ ف۱ period and two stray snapshots from run A
   (an `OPENING_SEED` at the wrong instant, a `PERIOD_END` with value 0) — the card should **drop and recreate the
   DB** (migrate deploy + script) so card ۱۳ starts clean. App runs on :4105 (`next dev -p 4105` in `apps/bazaar`;
   `PORT=` is ignored); restart it after the DB is recreated.
3. Card ۱۷ can go in parallel with the fixture fix (disjoint paths). Then card ۱۳ run A, then run B — prompts: see
   how run A was dispatched (card ۱۳ header `dispatch:` line). Run A's first pass: ✅ rows ۱ ۲ ۳ ۱۶ ۲۰; login is
   provider `password`, field `identifier` (not `email`) — tell the verifier.

## Open question to raise (architect or ۰۴, not urgent)

`valueStockAt` (`lib/inventory/valuation.ts`) costs stock by the **latest inbound move with non-null `unitCost`**,
and a real POS `RETURN` writes `unitCost = InvoiceItem.purchaseUnitCost`. If a product's sale snapshot cost was 0
(e.g. the 210 uncosted phase-0 imports), one return zeroes that product's valuation. Is a `RETURN` a costing move
at all? Not measured on production data — scout before deciding.

## Traps found this session

1. `card-audit.sh` flags files under `dir/**` and `[id]/**` globs as OUTSIDE (6 false positives this session) —
   fix it at the retro (BZR-M16's trap 2, still open).
2. API session limits killed card ۱۶ mid-survey; resumed with `SendMessage` after reset, nothing lost. Check
   `git status` before any redispatch.
3. Workers sometimes claim a primitive doesn't exist (`Input` in `@atlas/ui` — it does). One grep before accepting.
4. `PeriodDistributionRow` lacks stakeholder `kind`; card ۱۰ joins it client-side. Close the gap in a later card.
5. 13f hit its 110-turn cap once; fixture cards are bigger than they look.

## Answered 1405/07/27

- Activity log ⟹ **ق۱۶** in PACK.md: a separate final bazaar phase, every user with own username/password/role.
  Add that row to `docs/bazaar/ROADMAP.md` (a chore card, or yourself — it is docs) after scouting bazaar's `User`/`Role`.

## Open questions for ۰۴ (asked 1405/07/27, unanswered)

- Push go-ahead for `bazaar/bzr-m16-phase17`.
- What to do about the `claude-runner` line in `pnpm-lock.yaml`.
