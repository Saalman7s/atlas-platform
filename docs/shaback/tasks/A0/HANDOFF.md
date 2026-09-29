# HANDOFF — shaback / phase A0

> Written by manager session `30abedec` (`SHB-M2`) on 1405/07/08 (2026-09-29), at **20%** context (201,316 tokens).
> Predecessor handoff: `SHB-M1`'s, at this same path — superseded by this file, still readable at commit `96e46ff6`.
> Successor session code: **`SHB-M4`** (`SHB-M3` is taken: it is the shaback-repo freeze session, see Open questions).

## Where the phase stands

**Waves 1 and 2 are complete.** Cards 1–6 are committed and independently audited — all six audit docs exist under `docs/shaback/audit/`, and every commit's scope was checked against its owned paths. `SHB-M2` dispatched seven times (card 1, then five parallel, then four rescues after a rate-limit wipe) and corrected four workers' output.

**Card 7 is the only card left**, and it is not blocked on any card — it is blocked on three questions to Saeed that have now been asked twice and are still unanswered.

## Cards

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 1 | ✅ done | `impl-chore` | `bbb56e38` | Manager corrected its finding in `7e30caf9` — see Decisions. |
| 2 | ✅ done | `impl-build` | `7241d82c` | Script fix in `151c92dd`. Manager appended a framing correction to the card's `outcome:`. |
| 3 | ✅ done | `impl-build` | `937509c3` | 4 incremental commits. Carries a cross-cutting nexus finding. |
| 4 | ✅ done | `impl-chore` | `61cd3be5` | Needed two rescues: turn cap, then rate limit. Work in `77a4f60c`, fixes in `d6df6a5d`+`61cd3be5`. |
| 5 | ✅ done | `impl-build` | `d454fbbb` | Cleanest card of the phase. Corrected its own card's false premise. |
| 6 | ✅ done | `impl-build` | `f2f6cdfc` | Doc in `9ffe7bac`. `COVERAGE.md` diff audited row by row. |
| 7 | **blocked** | — | | wave 3. Blocked on the three questions below, **not** on any card. Nothing is in flight. |

**Nothing is in flight.** Every subagent this session spawned has reported and stopped. You are not going to collide with a running worker.

## Decisions already made — do not relitigate

| decision | one-line reason |
|---|---|
| **`BASELINE = dcbf78c`** | Inherited from `SHB-M1` and confirmed in practice by card 1: `git cat-file -t` → commit, snapshot extracts, route count 105. |
| **The 261-file diff `9b729c0..dcbf78c` is not a problem** | It is *exactly* seven `refactor(i18n)` commits, verified by name. Card 1's worker read it as "the plan is stale" and that reading was wrong and is corrected in `A0-baseline.md`. `PLAN.md` §۲'s numbers are live-accurate; the route count at baseline is 105, same as the plan states. **Do not re-measure this.** |
| **Route count is 105, never 108** | `find -name page.tsx` is correct; `git ls-tree \| grep page.tsx` returns 108 by also matching `*-page.tsx` component files. |
| **The `packages/core/ui` "bugs" from card 2 are not bugs** | `navigation-menu.tsx`/`resizable.tsx` hardcoding `left-0`, and the stray `console.log`, are all really there — but core matches `vendor/metronic` byte-for-byte on all three. Core has not drifted; shaback diverged deliberately for RTL. This is a **platform decision for A2** (does core diverge from Metronic for RTL?), measured scope **5 of 59** files. Not a fix to make. |
| **Card 2's expected split (39/17/21/1) was wrong** | It does not sum to 79. `components/ui/calendar/` is an 18-file directory that the classify script's file-only loop silently dropped. Real split: 36/20/21/1 + 1 directory = 79. |
| **Cards write their own `outcome:` block, results go in the pack table** | Followed §۴-۵ throughout. Every card file now ends with an `outcome:` section carrying only what a later card or phase needs. |

## Open questions

- 🔴 **The three card-7 questions, in `PACK.md` §محیط اجرا, asked twice and still unanswered.** Card 7 cannot be dispatched without them: (1) a dev admin + normal login, and where OTP codes appear; (2) whether a test Eitaa/Rubika channel is connected to dev — "no" is a fine answer and makes those rows `⛔ بدون کانال تست`, which is a pass, not a gap; (3) whether running shaback's backend alongside an Atlas app is acceptable on this laptop. **Ask once more before doing anything else.**
- **The A2 RTL decision** (see Decisions, row 4). Needs Saeed or the A2 manager, not a worker.
- **The shaback-repo freeze note is with `SHB-M3`**, a separate session Saeed started from a chip. It owns writing the freeze statement in `/home/saeed/projects/shaback`. Do not duplicate it; check whether it landed before A8 planning.
- **7 post-plan commits still need `PORT_LOG.md` rows before A8.** Card 1 recorded the count; the rows were deliberately not written because they are not bugfixes and the decision is the manager's.
- Unchanged from `SHB-M1`: `RECONCILE.md` §۵-۲ blocks **A2** (the i18next 25/26 instance split); §۵-۳ and §۵-۴ should be settled before A8 is cut. A8's 3072 MB builder ceiling is still unmeasured against a monorepo build.

## Traps found this session

- 🔴 **Four of six workers recorded a command that does not reproduce.** Cards 1, 4 and 6 all wrote `$SNAP/frontend/...` when the recorded snapshot path is already the tree root. Card 4's recorded command returned *nothing* while its data was correct — a structural audit passes this; only running the command catches it. **Run every executable line a docs card records.** This is `PITFALLS.md` ت۲۰ recurring, with a new flavour.
- 🔴 **The snapshot path dies with the session that made it.** It is a per-session scratchpad dir, and several audit docs extract it back out of `A0-baseline.md`. Months from now it resolves to nothing, which looks identical to "found nothing". A warning is now in `A0-baseline.md` §snapshot; the durable artifact is the `git archive` recipe, not the path.
- 🔴 **A rate limit wiped four workers mid-flight and three had nothing on disk.** Cards 3 and 6 lost completed work (a full knip run, a set of row verdicts) that existed only in their context. After instructing all four to commit incrementally, card 3 delivered in 4 commits and card 6 in 2, and both survived. **Put "commit incrementally" in the first dispatch prompt, not in the rescue.**
- **Check the repo before writing a rescue message.** Card 4 looked like it died before committing; it had actually committed and died during verification. The rescue would have told it to redo finished work.
- **`pnpm dlx <tool>` unpinned can fail with `ERR_PNPM_NO_MATCHING_VERSION`** because two packages' nexus proxy caches are out of sync (`@oxc-project/types` → 0.147.0, `oxc-parser` → 0.152.0). The fix is to **pin down to a version the mirror has**, not to switch to npmjs.org. `AGENTS.md` covers mirror *timeouts*, not this version-gap mode. Full detail in `cards/03.md` `outcome:`. **Candidate for `/impl-retro` routing — it is not phase-specific.**
- Carried forward and still true: Bash writes need `dangerouslyDisableSandbox: true` and a separate verifying read.

## Tools and scripts created or changed this session

- `scripts/migration/shaback/ui-classify.sh` — card 2 added a 9-line second loop so top-level directories get a row. Committed separately as `151c92dd`. Interface and output format unchanged.
- No new `scripts/ops/` tooling. One ledger session row (`SHB-M2`) written at session start per §۲-۰.
- Six new audit docs under `docs/shaback/audit/` — these are the phase's deliverable, not tooling.

## Do this first

1. **Ask Saeed the three card-7 questions** (Open questions, item 1). They have been asked twice. Nothing else in this phase is blocked, so if he is not available, go to step 3.
2. **When answered, dispatch card 7 to `impl-build`** — it is the only browser card in the phase. Send the browser-discipline message as a **separate message right after the `Agent` call**, not as a clause in the prompt: the measured difference is 0/3 versus 4/4. Give it explicit permission to defer a row to end-of-phase browser testing, and remind it of the 5-screenshot cap.
3. **If card 7 stays blocked, the phase is otherwise done** — close it out: run `/impl-retro`, and route the nexus version-gap finding (Traps) to the doc that owns it rather than leaving it in a card file.
4. **Do not re-audit cards 1–6.** Every one was checked against the repo — commit scope, content, and the executable lines. The corrections are already committed.
