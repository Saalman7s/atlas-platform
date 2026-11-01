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

## BZR-M25 → BZR-M26 (1405/08/04, written at ~203k context)

Same worktree **`bzr-m24`**, branch `bazaar/bzr-m23-phase19`, same rules (no git checkout/restore/stash/reset in dispatches; never `:4105`/`:4106`/worktree `bzr-m19`; pathspec commits; push to `shared` + `fork`, never main).
- **Done this session (all audited, rows in PACK):** 12, 13 audited · 12w · 13b · 13c · 05b · 15 · 16 · 17 · 17b · 18 · 18b · 18c · 18d · 19 + 19b. Every code-writing card of phase 19 is in.
- **۰۴ decisions this session (in PACK rows/cards):** «دورهٔ جاری» when the open period has not started → **رد** · when the only OPEN period is in the past → **رد** · operator resuming a freebie pre-invoice → **warn + block submit** · untoggling a resumed freebie line → **price from server** · freebie label everywhere: invoices pages, «جمع فاکتور» row, payment dialog, sales report (all built).
- **Live env:** `bazaar_phase19_verify` on `localhost:15432`, app `:4107` running from this worktree (`next dev` PID in `VERIFY_ENV.md`). Org A: current quarter OPEN; org C: CLOSED current quarter + OPEN next quarter not started + 1 OPEN discrepancy. Org C has no `SUPER_ADMIN` (22b row ۴ may be «unobserved»).
- **Card 21 is mid-run:** rows ۱–۴ passed (results copied to `verify-results/card21-partial.md`; row ۱'s «disabled kinds» sub-claim is stale card text, not a failure). Row ۵ (close preflight blocker on org A) was in progress — the verifier **resolved one org-A discrepancy** while checking that the finding count drops. **First action:** dispatch `impl-verify` for card 21 **row ۵ only** plus the final DB state, telling it to read `verify-results/card21-partial.md` first and to `psql` the current discrepancy states before acting.
- **Then:** card 22 (row ۵ replaced by PURCHASE_INVOICE_ERROR, see card) → 22b (new, 9 rows) → 23 → card 20 (ROADMAP row ۱۹, held on purpose until 21–23 pass). Card 22 needs 5 OPEN rows in org A; a count on `/inventory` creates one if short.
- `session-report.sh --self` finds no session from this worktree; context came from the hook warning.
- **Reminder for ۰۴:** browser review of phases 17 and 21 (`docs/bazaar/tasks/BROWSER_REVIEW_17_21.md`, PRs #71/#72) still pending; card 19 saw `:4105`/`:4106` not listening — restart only with ۰۴'s approval.

## BZR-M26 → BZR-M27 (1405/08/06, written at ~205k context)

Same worktree **`bzr-m24`**, branch `bazaar/bzr-m23-phase19`, same rules (no git checkout/restore/stash/reset in dispatches; never `:4105`/`:4106`/worktree `bzr-m19`; pathspec commits, plain separate git commands; push to `shared` + `fork`, never main). Every row's status is in PACK.
- **Verified live this session:** 21 (row ۵), 22 (re-run after fixes, incl. gate row ۶ and row ۴ closed half on org A), 22b (all rows; ۴ on org B via 19d, ۸ after 19c prices), 23 (row ۲ uncosted half NOT PROVEN — no null-cost inbound in the fixture). Results in `verify-results/`.
- **Built this session:** 19c `742d4441` (org A CLOSED prior quarter, SUPER_ADMIN, prices) · 22c `d6ed0ad1` (stock double-count fix + kind/direction gate) · 22d `34f1f6cd` (dialog disables mismatched kinds) · 22e `26362725` (recipe-fix move linked; «از جمله ضایعات انبار» in period report) · 22f `887717bb` (close freezes `wastageExpense`) · 19d `1ddcbc70` (org B: OPEN_PERIOD_IN_PAST reachable).
- **۰۴ decisions 1405/08/04 (in card 22c):** count row → resolving never moves stock qty · production shortage → WASTAGE allowed, stock lifted `+qty`, cost to period expense · mismatched kind/direction → refused (422 + disabled in dialog).
- **First actions for BZR-M27:**
  1. Audit 22g (`12bd674b` + `fef42287`, test-only, `close-period.test.ts`): `card-audit.sh --paths apps/bazaar/lib/periods/close-period.test.ts --commit fef42287`, confirm `close-period.ts` has no diff and the test bites; `cd apps/bazaar && npx tsc --noEmit` (worker hit the rate limit before its final tsc). Record in PACK.
  2. Card 23 row ۲ uncosted half: decide (manager call, not ۰۴'s) whether to add a null-cost inbound to the fixture (19e) and re-observe, or accept on unit tests — note the choice in PACK.
  3. Then card 20 (ROADMAP row ۱۹, `impl-chore`) — 21–23 have now passed.
- **DB state:** `bazaar_phase19_verify` rebuilt by 19d, then card 23 resolved one org-A row (freebie). Figures in `VERIFY_ENV.md` (re-pasted by 19d).
- **Rate limits:** two rounds of workers died on the session limit this session; on resume, agent ids from an earlier process can't be resumed — re-dispatch fresh.
- **Reminder for ۰۴:** browser review of phases 17 and 21 (`docs/bazaar/tasks/BROWSER_REVIEW_17_21.md`, PRs #71/#72) still pending; `:4105`/`:4106` not listening — restart only with his approval.

## BZR-M27 → BZR-M28 (1405/08/10, written at ~205k context)

Same worktree **`bzr-m24`**, branch `bazaar/bzr-m23-phase19`; second worktree **`bzr-rial`**, branch `bazaar/bzr-m27-rial` (rial phase, docs only so far). Same rules as above. Every row's status is in PACK (phase-19) and `docs/bazaar/tasks/rial/PACK.md`.
- **Done this session:** 22g audited ✅ · 19e `73957bb7` ✅ · card 23 row ۲ uncosted half proven live ✅ (`verify-results/card23-row2-rerun.md`) · card 20 `cfd3c10f` ✅ · ۰۴ UI fixes: 24 `accb7ae2` (Product.supplierId optional, supplier controls off product form) ✅ · 24b `66175d0c` (InvoiceItem.supplierId optional; null = store's own goods, out of supplier settlement) ✅.
- **In flight when I stopped (my subagents — they die with me if not finished):**
  1. **24c** (SalesReturnItem.supplierId optional, returns allowed) — check `git log` for `کارت 24c`; if absent, re-dispatch `impl-build` with `cards/24c.md`. Audit with `card-audit.sh`.
  2. **rial pack revision** (impl-architect in `bzr-rial`, revising cards 01/02 for `Decimal(20,0)` and all 15 answers). Check `git log` in `bzr-rial`; if absent, re-dispatch. ⚠️ it may have overwritten the last lines of rial `PACK.md` — make sure both blocks «پاسخ‌های ۰۴، ۱۴۰۵/۰۸/۱۰» and «۰۴، ۱۴۰۵/۰۸/۱۰ (پس از پاسخ‌ها)» (commits `cca534e5`, `fbc55166`) survive.
- **Next:** card 25 (محصول→کالا everywhere incl. `customers/**`, ۰۴ explicit) after 24c → audit → impl-verify a short browser pass on product form + one sale → **then PR** `tech01:bazaar/bzr-m23-phase19` → `main` (۰۴: PR after the UI fixes). Then merge phase-19 branch into `bazaar/bzr-m27-rial` and start rial cards wave 1.
- **۰۴ decisions 1405/08/10:** supplier optional on product; supplier-less sale line = store's own goods; returns of them allowed; «محصول»→«کالا» everywhere; rial = separate phase/branch; all 15 rial OQs answered (see rial PACK); unit choice for invoice/print must be in the software's initial settings, storage/calculation always rial.
- **Env:** `:4107` restarted by workers after migrations (cached Prisma client 500s otherwise). The 22g/24* workers hit the 110-turn limit — tell them to write results files first and commit before live checks; resume with SendMessage.
- **Reminder for ۰۴:** browser review of phases 17/21 (`docs/bazaar/tasks/BROWSER_REVIEW_17_21.md`, PRs #71/#72) still pending; `:4105`/`:4106` down — restart only with his approval.
