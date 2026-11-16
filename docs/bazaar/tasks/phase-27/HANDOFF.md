# HANDOFF — bazaar / phase 27 «اطلاعات پایه»

## BZR-M32 status (1405/08/25, usage limit hit — not a context handoff)

**Done:** Q42–Q46-ج answered (table end of `features/base-data.md`; Q46-ج = ج against recommendation, manager = ADMIN/SUPER_ADMIN). Cards 30 `d32b04fb` · 31 `5ba2b0ec` · 32 `386374f1` · 18 `1f1d5a5c` · 21 `565d4bbd`+`22f2a50e` (deviation: invoice detail route lacks batch include — UI shows only a «پارتی» badge).
**Stopped at turn limit, uncommitted work in the worktree — resume, do not restart:** 19, 20 (useCart wiring), 22 (was at diff-stat check), 23 (production-detail). Check `git status` per card's paths and re-dispatch with "continue from the uncommitted state".
**Still running at stop:** 24 (impl-metronic), 33 (brand link). Then 29, then 25 (browser test; + sidebar, MinIO, card-31 concurrent-lockout note in PACK).
**For ۰۴ before live installs:** card-02 leaf report, card-03 Q39 count, card-33 brand backfill dry-run report.

## BZR-M31 → BZR-M32 (1405/08/23, written at ~201k context)

**Worktree `.claude/worktrees/bzr-base-data`, branch `bazaar/bzr-m30-base-data`**, pushed to `shared` (HEAD `2f528089` + this doc). No PR yet. Card status: `python3 scripts/ops/pack.py docs/bazaar/tasks/phase-27/PACK.md status` — PACK rows may lag; `git log --oneline` is truth.

**Done (sha):** W1 01 `b85d3517` · 02 `297fefa2` · 03 `0a6f9710` · 04 `f009043a` · 05 `33dc26b8` · 28 snapshot `b0d76d1a` · 27 repair `1dd029ea` · W2 06 `8f279570` (+moveSubtree cast fix `b432fc52`) · 07 `e44a3e3f` · 08 `90046bf3` · 09 `509c25a8` · W3 10 `dfb49e62`+`630606cc`(test) · 11 `1c17a504`+`aed06cc2`+fix `abc81cc4` · 12 `4824f7d9` · 13 `f68d6ec4`+`2f528089` · 14 `5610ce14` (+lockfile `035e85bc`) · 15 `f1dfc8d5` · 16 `76354abe` · 17 `88ff61bd` · sidebar 26 `f172bedc` + labels `dc55ab75`. tsc in apps/bazaar was 0 after 11-fix (card 13 saw one error in `categories/category-list.tsx:281` mid-flight — re-check).

**۰۴ decisions (all recorded verbatim):** Q1–Q41-ب in the table at the end of `docs/bazaar/features/base-data.md`; sidebar S1–S5 in `docs/bazaar/features/sidebar-menu.md` (layout is **temporary**, ۰۴ will revise after review). Against-recommendation answers to remember: Q1, Q8, Q12, Q30 (serial = org setting, default ON), Q40 = ج + category snapshot on sale/return/purchase lines, Q40-ب۳ (purchase snapshot too), **Q41 = manager PIN quick approval** (per-manager 4/6-digit PIN unique per org, hashed; line records cashier + approving manager + `Manager_PIN` + time; 5 wrong ⇒ 15-min lock).

**Open, in order:**
1. **Q44** (asked, unanswered) — changing the factor of a store-created unit that items use; `QUESTIONS-4.fa.md`; code currently refuses (card 15). Recommendation الف.
2. **Architect pass for Q41 was in flight at handoff:** it writes `cards/30.md` (PIN migration+API+UI, maybe split), amends `cards/20.md`, updates PACK rows. Check `git log -- docs/bazaar/tasks/phase-27`; if no commit for it, `cards/30.md` on disk is partial — re-dispatch impl-architect with the Q41/Q41-ب rows.
3. **Q42, Q43** (`QUESTIONS-4.fa.md`, not yet asked): purchase «لحظهٔ خرید» = line write vs confirm; build «خرید به تفکیک گروه» report now or column only. Ask one at a time.
4. **Follow-ups from card 13's report (not yet carded):** (a) GET `/api/products` lacks `nearExpiryBatchCount`/`unknownBatchCount` — give to card 18. (b) 🔴 card 12 PATCH: sending `tracingMode` BATCH 409s, omitting it writes NONE ⇒ a traced item can be silently un-traced; fix to default to `existing.tracingMode` (impl-feature fix card, `app/api/products/[id]/route.ts`). (c) products API accepts no `brandId` though Q8 = ب built the Brand table — brand is still free text in the item form. Ask ۰۴ whether item ⟶ Brand link is in phase 27 (likely yes per Q8) before carding. (d) delete `products/lib/org-flags.ts` and read `featureTracing` from `lib/store-settings.ts` (card 17 landed it).
5. **Wave 4** (18–24, 29; 20 after card 30), then **25** (only browser test, impl-tester) — card 25 must also check the sidebar (26) and real MinIO image upload (card 14 could not run docker live).
6. Before running on the 3 live installs: show ۰۴ the card-02 leaf-migration report (`scripts/phase27-leaf-migration-report.ts`) and card 03's Q39 count.

**Traps measured this session:** wave-runner **cannot spawn `impl-metronic`** — dispatch those directly. Network/rate-limit deaths left partial uncommitted work twice: check `git status` on the card's paths and resume the same agent by SendMessage. A worker used `git stash` once (forbidden; shared stack) — keep the rule in every prompt. Workers over-claim: card 11 shipped a dialog with a hard-coded count 0, card 10 worked around a real bug in a test instead of fixing it — read the "deviations" lines critically. `tsc` OOM (exit 137) under load — retry once. `/customers` is demo-only (no create form). My PACK row edit once overwrote every ⬜ — edit single rows only.

**Rules carried over:** every behaviour choice to ۰۴ with options; never ship a default unasked. Dispatch: no checkout/restore/stash/reset; pathspec commits; never commit lockfile (except a required importer entry) / tmp-* / dist; push `shared` only, never main; no per-card browser tests; never touch :4105/:4106/:4108 or their DBs; verify DB `bazaar_p27_verify` on :15432. Reminders for ۰۴: phases 17/21 browser review (#71/#72); card 13 DROP waits on PMO TOMAN counts; «102345» money-field keystroke glitch.

## BZR-M30 → BZR-M31 (1405/08/19, written at ~205k context)

**Worktree `.claude/worktrees/bzr-base-data`, branch `bazaar/bzr-m30-base-data`** (cut from `origin/main` after the rial pack, PR #74, was merged). Pushed to `shared`; no PR yet.

- **Done this session:** rial pack closed (card 20 `08d95712`; card 17 rows ۱–۶ PASS; PR #74 opened and since merged). `:4108` now runs as systemd user unit `bazaar-rial-4108` (DB `bazaar_rial_verify`; both logins reset to the DEV_LOGINS password). Phase 27 started from ۰۴'s words: spec `docs/bazaar/features/base-data.md`; research `docs/bazaar/features/research/item-master-dasht-sepidar.md`; architect pass 1 `SURVEY.md` + `QUESTIONS.fa.md` (Q1–Q20); pass 2 `QUESTIONS-2.fa.md` (Q21–Q35) + SURVEY §8 «Pass 2 impact» (5 waves, ~110 files).
- **۰۴ answers:** Q1–Q21 answered, recorded in the table at the end of `features/base-data.md`. Three went against the recommendation: Q1 (leaf-only), Q8 (per-org Unit table), Q12 (full batch/serial/expiry tracking in this phase).
- **Next, in order:**
  1. Ask ۰۴ **Q22–Q35 one at a time** (he asked for this), in the same short format: question, options, recommendation with its reason. Record each answer at once as a row in the `features/base-data.md` table and commit periodically. Questions go as text: `AskUserQuestion` is off on this machine.
  2. When all are answered: `impl-architect` pass 3 writes `PACK.md` + `cards/NN.md` for the 5 waves (SURVEY §8). Cards in English, then dispatch per the protocol.
- **Rules carried over:** every behaviour choice goes to ۰۴ with options; never ship a default unasked. Dispatch prompts: no checkout/restore/stash/reset; commit with a pathspec only; never commit `pnpm-lock.yaml`/`tmp-*`; push branches to `shared` + `fork`, never main; no per-card browser tests; ROADMAP 23/26 excluded; `crm-demo/**` untouched. Turn caps: chore 30, others 110, verify 60. Never restart `:4105/:4106`/`:4108` or write their DBs.
- **Reminders for ۰۴:** browser review of phases 17/21 (#71/#72) is pending; card 13's DROP still waits on PMO's TOMAN counts; the verifier saw «102345» once when typing keystroke by keystroke into a money field that held «0» (not reproduced with fill). Worth trying by hand.
