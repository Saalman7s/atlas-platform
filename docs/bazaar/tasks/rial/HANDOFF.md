# Rial phase — manager handoffs

## BZR-M28 → BZR-M29 (1405/08/11, written at ~205k context)

**Worktree `bzr-rial`, branch `bazaar/bzr-m27-rial`.** (Phase 19 is closed: PR **#73** `tech01:bazaar/bzr-m23-phase19` → `main`, worktree `bzr-m24`, nothing left there.) Every card's status is in `PACK.md`'s ownership table — that table is the source of truth, not this note.

- **Done this session:** phase 19 — 24c audited, 25 `45632d04`, 25b `dc9366ce`, impl-verify pre-PR `40d8779b` (vitest 607/607, browser on :4107), PR #73. Rial — NQ-1..4 asked and answered (`7e9546d7`), phase 19 merged in (`ea024bee`), cards ✅ 01 `764e74ee` · 18 `c4f5363f` · 01b `8934e25f` · 01c `72a4536e`+`730606bc` · 01d (new, `177934dc`) · 02 `b282c878` · 04 `0404ef40` · 14 (inside `0404ef40`). After 01d, `tsc` = only `lib/sponsor/import-roster.ts:21`.
- **In flight when I stopped (my subagents; they die with my session — check `git log` for each card's commit and `verify-results/cardNN.md`, re-dispatch whatever is missing):**
  - **15** (money libs) — hit the 110-turn limit, told to write `verify-results/card15.md` + commit. Its uncommitted files were under `apps/bazaar/lib/pricing/**` and `lib/money/allocate.ts`. If not committed: resume/re-dispatch to finish from card15.md, and audit with `card-audit.sh`.
  - **Wave 5: 03 · 13 · 16** dispatched together. 13 was told: **NQ-4 = ج — do NOT put the `DROP` migration in the migrations folder**; park the SQL in `verify-results/card13.md` under «DROP — منتظر تأیید PMO».
- **Next:** audit 15/03/13/16 → wave ۶ (05–12 sweep cards; they edit the same files card 25 touched — re-measure greps) → wave ۷ (17, integrated check) → **one integrated browser pass at pack end** (no per-card browser tests; ۰۴ rule) → PR `tech01:bazaar/bzr-m27-rial` → `main`.
- **Leftovers to fold into a chore:** `schema.prisma:620` comment line (exact text in `verify-results/card14.md`); card 01's two untouched prose comments (`card01.md`); card 14's note for card 06 on radio labels.
- **Process notes:** workers in one worktree MUST commit with `-- <paths>` — card 04's bare commit swept card 14's files into `0404ef40`, and card 14's worker then ran `git restore --staged` (rule breach; index only, nothing lost). Say it in every dispatch. Workers hit 110 turns often — tell them to commit + write the results file first. Card 04's worker ran a browser test on :4108 despite being told not to; it stopped the server after.
- **Open with ۰۴ / PMO:** PMO's three `CardReaderTerminal` TOMAN counts (end of `PACK.md`) gate the `DROP`. ۰۴'s browser review of phases 17/21 (PRs #71/#72) still pending; `:4105`/`:4106` down — restart only with his approval. Supplier settlement rule recorded only (phase-19 PACK, «فقط ثبت شود»).
- **Never:** restart :4105/:4106 or write their DBs; change worktree `bzr-m19`'s branch; touch `docs/bazaar/tasks/crm-demo/**`; ROADMAP phases 23/26; commit `pnpm-lock.yaml`.

## BZR-M29 → BZR-M30 (1405/08/12, written at ~205k context)

**Worktree `bzr-rial`, branch `bazaar/bzr-m27-rial`.** Card status = `PACK.md` ownership table.

- **Done this session:** audited + recorded 15, 03, 13 (code; DROP still parked), 16 (finished BZR-M28's orphaned edits), wave ۶ 05–12, plus three cards I added: **03b** `moneyInputValue` (controlled money inputs showed rial while parsing toman → ×10 per keystroke; 05/06/07/08/10/19 now use it), **19** leftovers + ۰۴'s sponsor-ceiling answer (50,000,000 ریال, step 1,000,000), **20** (written, not yet run). tsc = only `import-roster.ts:21`.
- **۰۴ answers this session:** sponsor ceiling default = ۵۰٬۰۰۰٬۰۰۰ ریال (PACK end). Review server: he chose to browse card 17's **`:4108`** himself (DB `bazaar_rial_verify`; accounts in `verify-results/card17.md` header) — **keep `:4108` running**; it was started with `NEXTAUTH_SECRET` on the command line.
- **Next, in order:**
  1. Re-dispatch **card 20** (`impl-build`; no edits were made).
  2. Card 17 **row ۶ only** (12345-rial expense read under toman display, then type «۱۲۳۴٫۵»): fresh `impl-verify`, point it at `verify-results/card17.md` for setup; do **not** restart `:4108`. After card 20 lands, re-check row ۲'s `/settings` labels in the same dispatch.
  3. Tell ۰۴ row ۴ result (NQ-1 evidence, already in card17.md) and that PMO's TOMAN counts still gate card 13's DROP.
  4. PR `tech01:bazaar/bzr-m27-rial` → `main` (push to `fork`, PR via Gitea API per `~/.claude/CLAUDE.md`).
- **Process notes:** `impl-chore` workers stop at 30 turns — always say "commit first". Two 5-hour rate-limit stops this session; resume agents with SendMessage after reset. Wave-۶ workers repeatedly found money inputs the cards did not list — card 17 / browser is where the rest would show.
- **Never:** restart :4105/:4106 or write their DBs; change worktree `bzr-m19`'s branch; touch `docs/bazaar/tasks/crm-demo/**`; ROADMAP 23/26; commit `pnpm-lock.yaml`.
