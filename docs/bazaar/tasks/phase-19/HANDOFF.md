# Phase 19 — manager handoffs

## BZR-M23 → BZR-M24 (1405/08/03, written at ~205k context)

🔴 Standing rule unchanged: every business/behaviour choice goes to ۰۴ via `AskUserQuestion`; no default ships unasked (memory `ask-decisive-questions-no-defaults`).

**Where you work:** worktree `/home/tech01/projects/atlas-platform/.claude/worktrees/bzr-m19`, branch **`bazaar/bzr-m23-phase19`** (stacked on `bazaar/bzr-m19-phase21` → PR #72 → #71; pushed to `shared` and `fork`, **no PR yet** — open one only when ۰۴ asks). `EnterWorktree` with `path:` first. Never commit `pnpm-lock.yaml` or `tmp-card30/`. Commit with a pathspec, plain separate git commands.

**Phase 21 is closed** (ROADMAP row ۲۱, ق۱۴ = ق۱۰ closed with no build, retro `e0c45f4c` + fix `6b2382de`). ۰۴ is doing his **browser review of phases ۱۷ and ۲۱** with `docs/bazaar/tasks/BROWSER_REVIEW_17_21.md`. He was told to report "approve" or a list of item numbers. Fixes from that review go on **`bazaar/bzr-m19-phase21`**, not this branch, so switch branches for them. Then rebase or merge this branch on top.
🔴 **:4105 (phase 17, DB `bazaar_phase17_verify`, log `~/.claude/jobs/9a5f62ce/tmp/bazaar-4105.log`) and :4106 (phase 21) are his review servers. Never restart them or write to their DBs.**

**Phase 19 = «دفتر مغایرت انبار»**, which ۰۴ chose. The spec is `docs/bazaar/features/inventory-discrepancy.md`; §۵ holds his answers پ۱–پ۱۳. The pack is `PACK.md` here, and the blockquote above the ownership table holds the OQ-1…OQ-7 answers. **Every question is answered and nothing is blocked.**

**State (the PACK ownership table is the truth):**
- ✅ 01 `941303e4` (schema + migration, not deployed; card 19 owns the deploy).
- ✅ 02 `c0432b4c`, 03 `c323b4e9`, 04 `c42bc4bd`. Commit scope was checked, but **no manager has read the logic diffs yet. Do that first** (retro rule `IMPLEMENTATION_MANAGEMENT.md` §6), especially 04 (valuation, used by every period number).
- Next: wave ۳ = 05 · 06 · 07. Then follow the PACK waves. 06's OQ-2 = moving average of the product at that moment (use card 04's function).
- Cards written before the answers (04, 06, 10, 12, 13, 17, 18, 23) still list the options. The dispatch prompt must name the chosen branch, as was done for 04.

**Traps found this session:**
1. `next dev` holds a **per-directory** lock. A second dev server in this worktree's `apps/bazaar` refuses to start while :4105 runs, on any port. Card 19 and the live-verify cards 21–23 (:4107) need another checkout or worktree of this branch, or ۰۴'s go-ahead to stop :4105 after his review. That stop is his call.
2. Prisma 7 + adapter-pg: a caught P2002 inside a `$transaction` aborts the whole tx. Use a nested `tx.$transaction` (SAVEPOINT), as card 02 did. `lib/assets/system-expense-category.ts` has the same latent hole.
3. `impl-chore` (30 turns) ran out on the 4-lesson retro. Its wording also needed fixing (wrong phase number, invented details), so read every doc a worker writes in Persian.

**Then:** at the end of phase 19, ROADMAP row ۱۹ (card 20), `/impl-retro`, and `ledger.sh add-session`.

## BZR-M24 — state when the usage limit cut the session (1405/08/03)

- **Phase 19 now lives in worktree `.claude/worktrees/bzr-m24`** (branch `bazaar/bzr-m23-phase19`). `bzr-m19` is back on `bazaar/bzr-m19-phase21` and serves ۰۴'s `:4105` review — never touch it. If `:4105` shows column errors, its in-memory Prisma client is stale; only ۰۴ may approve a restart.
- PACK ownership table is the truth. Done this session: 04b, 05, 06, 06b, 07, 08, 08b, 09, 10, 10b, 10c, 11, 11w, 14, 14b.
- **Still out when the session stopped: cards 12 (OQ-3 الف) and 13 (OQ-4 ج).** Check `git log` for their commits, audit them, then route 12's domain error classes into `DOMAIN_ERROR_CLASSES` in the resolve route (owned by 13 until it lands).
- Next: wave 6 (15, 16), 7 (17, 18 — OQ-5 ب), 8 (19 fixture, `:4107` from `bzr-m24`), 9, 10. Card 21/22 must hit wastage-doc PATCH/DELETE live (08b has no behavioural test).
- ۰۴ answers 1405/08/03 (recorded in PACK): moving average resets to the purchase cost when stock is ≤0, and an uncosted inbound joins at the current average · UNRECORDED_PURCHASE is allowed for every discrepancy · wastage expense docs are locked like depreciation · phase 19 moves to a separate worktree.

## BZR-M24 → BZR-M25 (1405/08/03, written at ~203k context)

The section above still holds: worktree **`bzr-m24`**, branch `bazaar/bzr-m23-phase19`, and the same rules.
- **Card 13** is done (`a5ece917`) but **not yet audited by a manager**. Read its route diff first. It surfaced gap **13b**: when "now" falls in a CLOSED period and the user picks "current period", the effect has to be dated inside the open period. That needs `effectiveAt?: Date` on `resolveDiscrepancy`'s input (`const now = input.effectiveAt ?? new Date()`). 🔴 **Which instant** (start of the open period? `now` itself while the guard checks the open period?) is a behaviour choice → ask ۰۴ with options before writing card 13b. Until then the route answers 409 `CURRENT_PERIOD_NOT_YET_WIRED`.
- **Card 12** (OQ-3 الف) was still running inside BZR-M24's session at handoff. Check `git log` for `resolve-invoice-error`. If it has landed, audit it and route its error classes into `DOMAIN_ERROR_CLASSES` in the resolve route (now owned after 13). If it has not landed, re-dispatch from `cards/12.md`. I told it: no `correctedUnitPrice` unless the card asks for one; otherwise report it as a suggestion for ۰۴.
- Then waves 6–10 as in the PACK. Every dispatch prompt carries the "no git checkout/restore/stash/reset" line.

- **Late update (BZR-M24, after the successor started):** card **12 landed `ea8aa1a5`** — do not re-dispatch it. Audit it, then route its four error classes into the resolve route (see the PACK row).
