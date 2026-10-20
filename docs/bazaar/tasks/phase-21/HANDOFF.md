# HANDOFF — bazaar / phase 21 (fixed assets & depreciation) — BZR-M19 → BZR-M20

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
