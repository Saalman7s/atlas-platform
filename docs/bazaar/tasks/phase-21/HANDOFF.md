# HANDOFF — bazaar / phase 21 (fixed assets & depreciation) — BZR-M19 → BZR-M20 → BZR-M21 → next

## BZR-M22 → next (1405/07/29, written at ~201k context)

🔴 Standing rule unchanged: every business/behaviour choice goes to ۰۴ via `AskUserQuestion`, and no default ships unasked (memory `ask-decisive-questions-no-defaults`).

**Answered this session, recorded in spec §۸ and PACK ق۱۳:** card-30 placeholder rows = (الف) plus a guidance message · س۵ (in-service date, ADMIN+, default «نه مشمول») · س۶ = manual · س۷ = default confirmed · OQ-1…OQ-9 (see the blockquotes under ق۱۳). **No open business question remains for phase 21.**

**State, with the PACK ownership table as the truth:**
- 33 ✅ `3907f3d4`, 34 ✅ 5/5 live.
- ق۱۳ cards 35–43 and 45 ✅, all audited clean. 42 ✅ live 5/5.
- ✅ **44 finished after this was written: 4/4 + the OQ-9 row, PASS.** See the PACK row. The bullet below is history. **Every card of phase 21 is ✅.**
- (history) **44 (live-verify, period side) is IN FLIGHT at handoff.** It was resumed after a rate limit and a 60-turn cap, and it keeps `~/.claude/jobs/22b8f09b/tmp/card44-results.md`. That job dir lives while BZR-M22's job lives. BZR-M22 stays up to record 44's result. **First check whether PACK row 44 is still ⬜.** If it is, read the results file. If the file is incomplete, dispatch a fresh `impl-verify` for only the missing rows. The dispatch includes the extra row ۵: OQ-9 says the caveat survives the close and is cleared by reopen. Org B has no SUPER_ADMIN, so use a temporary promotion and revert it.
- Then: ROADMAP row ۲۱ note, `/impl-retro`, and `ledger.sh add-session` for your own code.

**Verify env:** both new migrations (`20261022000000_phase21_in_service_date`, `20261023000000_phase21_none_subject_snapshot`) are applied to `bazaar_phase21_verify`. :4106 was restarted by card 45 (log in BZR-M22's job tmp). The leftovers from card 42 are listed in PACK row 42.

**Open for ۰۴ (his, not a worker's):** browser sign-off of phases ۱۷/۲۱ (PRs #71/#72) · reopening an old period that holds a disposal gain (ق۱۰).

**Retro findings (not yet in docs):**
- `impl-verify` at 60 turns hit the cap on **every** live card this session (34 ×2, 42 ×2, 44 ×2). Splitting into ≤5 rows was still not enough with browser rows. The running results file made every resume lossless, so keep it mandatory in dispatch prompts.
- Workers improve on cards in ways the audit must still read. Card 37 filled a half-set start pair from the acquisition month, which ended in a 500. Card-audit was clean, and only reading the diff caught it.
- `next lint --file` does not exist in Next 16.2, so cards should cite `npx eslint <files>`.
- Card 41's worker deployed card 35's migration early, so tell workers explicitly who owns a deploy.

## BZR-M21 → next (1405/07/28, written at ~201k context)

🔴 **New standing rule from ۰۴ (1405/07/28):** «از این پس سوالهای تعیین کننده را از من بپرس و با مقادیر پیش فرض انجام نده، مگر مواردی که خودم بگویم».
Every business/behaviour choice goes to him as a question with options (`AskUserQuestion` works over Remote Control). Spec §۸ defaults are **not** shipped unasked.
It is also in memory (`ask-decisive-questions-no-defaults`) and in PACK ق۱۲.

**Answered this session:** س۱ (seed the Art.149 table → ق۱۱, cards 26–30, all ✅). س۴ (no threshold, matches the current code, no card). س۸ (manager approval to lift the caveat → ق۱۲, items ۱–۴ب are his own answers).
**Still unanswered:** س۵, س۶, س۷. **Ask** him; do not ship the defaults.

**State — PACK ownership table is the truth:**
- 26–31 ✅ (31 = approval columns `9975106b`). Both new migrations are already applied to `bazaar_phase21_verify` (card 29's worker did it).
- **32 ✅ `dceaee0d`, audited clean by BZR-M21** (see PACK row for its notes: approval comes from `reports/period` + `api/periods/[id]`, not from preflight).
- **Next: dispatch 33 (`impl-feature`), then 34 (`impl-verify`).** Both cards are written and current. 33 is purely UI on decisions ۰۴ already made, so it needs no new question.

**Open questions for ۰۴ (ask first thing, with options):**
1. 🔴 Browser sign-off of phases ۱۷ and ۲۱ (PRs #71/#72). Still his.
2. Card 30 found that picking a **placeholder** Art.149 row (13 rows with no schedule, e.g. «در سال استفاده در حساب هزینه منظور می گردد») leaves the asset-group form unsaveable, because the required method field is empty. What should happen? Options:
   (a) the user picks method and years by hand (today);
   (b) the row is not selectable as a group default and is shown as info only;
   (c) a new "full write-off in year 1" method (a real model change).
3. س۵/س۶/س۷ of spec §۸.
4. Reopening a real old period that holds a disposal gain (ق۱۰). Still his.

**Env:** :4106 restarted by card 30 (log `~/.claude/jobs/780025b6/tmp/bazaar-4106.log`; that job dir dies with BZR-M21's job).
Org A now also has the asset groups «تست بازبینی کارت ۳۰ — فرودگاهی» and «… — نرخ دستی».
The untracked `tmp-card30/` in the worktree holds card 30's screenshots. Do not commit it.

**Retro findings (not yet in docs):**
- Card 26's worker hit the 110-turn cap with **nothing on disk**, at 283k tokens. Tell data-transcription workers to write incrementally from the start. Splitting a 170-row audit across two parallel `impl-verify`s worked well: each stayed under 60 turns.
- `impl-scout` (20 turns) ran out on a 6-question survey. Ask at most ~4 questions per scout.
- The agent-definition finding was written this session (`157a3753`).


## BZR-M20 → next (1405/07/28, written at ~206k context)

**Done after the first close below:** ۰۴ answered spec §۸ **س۲** (disposal gain *and* loss = non-operating, shown in
their own P&L section, part of net profit or net loss; negative result labelled «زیان خالص دوره») and **س۳** (a
missing depreciation month warns + needs explicit acknowledgement, no longer blocks). Addendum cards **19–25** all ✅
in `PACK.md` (build 19–22, 24 audited clean; live-verify 23 and 25 each 5/5). Decisions: ق۱۰ (new), ق۷ superseded note.

**Verify env now:** migration `20261020000000_phase21_non_operating_disposal` applied to `bazaar_phase21_verify`;
dev server on **:4106** restarted by card 23 (`setsid nohup pnpm exec next dev -p 4106` in `apps/bazaar`, log
`~/.claude/jobs/6fff5652/tmp/bazaar-4106.log` — that job dir dies with BZR-M20's job). ف۲ 1405: A CLOSED COVERED
net −5,442,864 · B CLOSED NO_ASSET_REGISTER 120,000 · C CLOSED PARTIAL (ack) −61,667. A ف۳ open, live −2,625,001.
`FA21A-001/002` and `FA21C-001` DISPOSED.

**Open — all ۰۴'s, nothing for a worker:**
1. 🔴 ۰۴'s own **browser sign-off** of phases ۱۷ and ۲۱ (PRs #71/#72). Remind him first thing.
2. Spec §۸ س۱, س۴–س۸: he said he answers them in a later time slot. Defaults ship until then.
3. Reopening a real old period that holds a disposal **gain** (it would re-close higher) — his call, see ق۱۰.
4. `atlas-programming/main` is ~784 commits behind `shared/main`; PRs #71/#72 list that history.

**Findings for the next retro** — ✅ written by `BZR-M21` (1405/07/28) into `IMPLEMENTATION_MANAGEMENT.md` §۱ (agent
definitions load from the launch clone, measured: main 60 / worktree 110) and §۸ (worktree tool traps; the
session-report failure is the worktree cwd, not user `tech01` — pass `--project ~/projects/atlas-platform`), plus the
`scripts/README.md` row. Not a PITFALLS entry: one instance so far, PITFALLS needs two from different apps.
- `impl-verify` `maxTurns: 110` (`a65ab821`) did **not** take effect: card 25 still stopped at 60. Agent files are
  probably read from the main clone `~/projects/atlas-platform/.claude/agents`, not the worktree — the change only
  lands once this branch is merged. Check before claiming the fix.
- `session-report.sh` / `retro.sh --self` fail under user `tech01` (ledger `claim`/`add-session` degrade).
- The worktree harness refuses `sed -i` on a variable path and any compound git command — use Edit + plain git.

> ✅ **Closed by `BZR-M20`, 1405/07/28.** VERIFY_ENV total fixed (5,249,999), cards 17 + 18 live-verified 5/5 each,
> ROADMAP row ۲۱ ✅, retro done (`a65ab821`), ledger closed. Phase 21 has no open card. What remains is ۰۴'s:
> push/PR go-ahead for `bazaar/bzr-m16-phase17` + `bazaar/bzr-m19-phase21`, the `pnpm-lock.yaml` line, spec §۸
> open questions. Everything below is the state BZR-M19 handed over, kept as history.
> 🔴 **Not accepted yet:** ۰۴ said (1405/07/28) phases ۱۷ and ۲۱ must be reviewed **in the browser and approved by
> him** — agent verification is not his sign-off. Remind him at the start of the next bazaar session. PRs #71 / #72.

> Written by `BZR-M19` on 1405/07/28 (2026-10-20) at ~205k context (hook warning).
> English by policy; Mr. Erfanian (technician ۰۴) gets reports in Persian — start every Persian line with a
> Persian word, commands/paths in separate code blocks, call him «آقای عرفانیان».

## Where you work

- Worktree **`/home/tech01/projects/atlas-platform/.claude/worktrees/bzr-m19`**, branch **`bazaar/bzr-m19-phase21`**
  (branched from `bazaar/bzr-m16-phase17` HEAD — phase 17 is still unmerged). `EnterWorktree` with `path:` first.
- **Nothing is pushed. Never commit `pnpm-lock.yaml`** (`services/claude-runner: {}` line). CRM demo is CRM-M1's —
  do not touch `docs/bazaar/tasks/crm-demo/**` or `apps/bazaar/app/(protected)/customers/**`.
- ROADMAP phases **۲۳ (roles) and ۲۶ (activity log) are excluded** — ۰۴ discusses roles with the manager later.
- 🔴 **Commit with a pathspec** (`git commit -m … -- <paths>`). BZR-M19 ran a bare `git commit` while a worker had
  staged files, and card 11's files landed in the manager commit `033b12d5`. Separate plain `git add`/`git commit`
  commands only — the worktree harness refuses compound git commands.

## State — the ownership table in `PACK.md` is the truth

| state | cards |
|---|---|
| ✅ built + audited | 01–14 and 11b (fixes found at audit: 02 straight-line overshoot with prior depreciation `0aede172`; 10 «today» off-by-one before 03:30 Tehran `d0d1191c`; 11b API month + `LOSS` kind `6d0061e1`) |
| ✅ live-verified | 15 (5/5) |
| ✅ live-verified | **16** (5/5; cost-lock PATCH → 409). State left: org A runs ۴/۵/۶ (1,333,333 · 1,958,333 · 1,958,333; Σ **5,249,999**, COVERED), org C run ۶ only (166,667, PARTIAL), 0 periods, `CARD15-TEST` deleted. 🔴 `VERIFY_ENV.md` prints Σ 5,916,999 but its own per-asset table sums to 5,249,999 — decide which is wrong (impl-scout) and fix the doc before card 17 compares numbers |
| ⬜ next | 17 (close period with depreciation) → 18 (reopen). Strictly sequential; each card's header says what it inherits |
| then | ROADMAP row ۲۱ → ✅, `/impl-retro`, ledger close (`ledger.sh add-session`) |

Card 16 dispatch notes still true: card 15 left an extra org-A asset `CARD15-TEST` (16 was told to delete it); card 15's
row ۵ cost-lock half had no precondition, so 16 was asked to `PATCH cost` on an asset with posted entries (expected refusal).

## Verify env

DB `bazaar_phase21_verify` (localhost:15432), app on **:4106** (`next dev -p 4106` in `apps/bazaar`), details in
`VERIFY_ENV.md`. Login provider `password`, field **`identifier`**. `:4105` is phase 17's — leave it.

## Open for ۰۴ (ask at the end of the session, not before)

- Push/PR go-ahead for `bazaar/bzr-m16-phase17` **and** now `bazaar/bzr-m19-phase21` (stacked on it).
- The `pnpm-lock.yaml` `claude-runner` line.
- Phase-21 open questions: spec `fixed-assets.md` §۸ — 8 defaults ship unless answered (Article 149 table not seeded is
  the one the architect could not settle from the repo).

## Traps found this session

1. Rate limits killed 3 workers mid-card; `SendMessage` to the same agent after reset lost nothing. `git status` first.
2. `card-audit.sh` still flags `dir/**` paths as OUTSIDE (false positive, open since BZR-M16).
3. Read the date math of any UI card yourself — the AGENTS.md toISOString trap came back via `getTimezoneOffset`.
4. `impl-chore` (30 turns) and `impl-verify` (60) caps are tight for these cards; budget a resume.

## Other

- CRM-M1 was restarted at ۰۴'s request: old `310c1dd3` stopped, resumed as `c8c31ba8` (blocked, waiting for ۰۴).
  Whether its Remote Control link came back was not observable from here.
