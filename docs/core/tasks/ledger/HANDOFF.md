# HANDOFF — core / maturity ledger (CORE-M3)

> **Closed out by `CORE-M5`, 2026-10-08.** All four "Do this first" items are done. The
> message went to the infrastructure manager, which now runs as `CORE-M4` (no CORE-M2
> session exists any more). Saeed asked for both cosmetic fixes; they landed as card 14
> (`0cd5cf20`, card `42baa0fb`). Nothing is open and there is no card 15.

> Written by manager session `d066914f` on 2026-10-08, at 40% context.
> Predecessor handoff: none — first manager session of this phase.
> Pack: [`PACK.md`](./PACK.md) · Spec: [`../../ops/MATURITY_LEDGER.md`](../../ops/MATURITY_LEDGER.md)

## Where the phase stands

The maturity ledger is **built, in live use, and finished** for the scope it was given:
all 13 cards are landed, audited and committed. It has grown from the 40 module / 19
session rows this session wrote to **77 module and 50 session rows** written by other
manager sessions — it is load-bearing infrastructure now, not a new tool awaiting adoption.

What remains is not ledger construction. It is two small cosmetic defects, one coordination
message owed to another session, and the one piece of scope that was deliberately handed
away (`core/auth` genericity, now owned by the infrastructure manager).

## Cards

| # | status | agent | commit | note |
|---|---|---|---|---|
| 1 | ✅ | impl-build | `f3af50a6` | storage + `ledger.sh`; fix `c7819e7b` — `core-candidates` hid rows already proposed for core |
| 2 | ◐ superseded by 5 | impl-architect | — | stopped mid-sweep by user; its rows were already committed |
| 3 | ✅ | manager | `43aaf118` | `best` as step 1 of the manager cycle; layers section in `/impl-retro` |
| 4 | ✅ | manager | `daa5d2a2` | `/impl-manager-chip` — later fixed by card 10, it called `next-code` and so minted duplicates |
| 5 | ✅ | impl-architect | `f7748977` | evidence sweep, 10 remaining apps; 3 apps correctly got zero rows |
| 6 | ✅ | impl-build | `058806d7` | `best`/`show` print `why`; `add` validates evidence |
| 7 | ✅ | impl-architect | `34219cbe` | four core rows re-layered L4→L2 under the cumulative ladder |
| 8 | ✅ | impl-build | `52f6ffca` | evidence validated per token — card 6 had made 17 of 40 rows unwritable |
| 9 | ✅ | impl-build | `ccb59bf9` | `ATLAS_LEDGER_DIR` so a test cannot reach the live ledger |
| 10 | ✅ | impl-build | `c0a1f846` | `claim`/`open`/`close` — take the code at start, not record it at end |
| 11 | ✅ | impl-build | `f5805cb5` | `next-code` skips a code a running session uses |
| 12 | ✅ | impl-build | `eee176e5` | `claim` runs the same check; one shared function, not two |
| 13 | ✅ | impl-build | `fd1a5842` | closed-but-alive sessions reported. **Its worker died on the weekly limit; this session verified and committed its work** |

Nothing is in flight. No agent is running.

## Decisions already made — do not relitigate

- **The L0–L4 ladder is cumulative; L4 requires L3's repeatable acceptance test.** Settled
  from the spec's own text, not by asking: §2 carves out L5 and only L5, §3 takes an app's
  layer as the *minimum* of its modules and `best` takes the *maximum* — neither means
  anything without an ordering. Recorded in `MATURITY_LEDGER.md` §2. Four core rows were
  re-layered L4→L2 under it.
- **Evidence or nothing**, enforced in `add`, not by convention. A guessed layer is worse
  than an empty cell because the next manager trusts it.
- **A core module gets one `--app core --core in-core` row and no per-app rows** (§2 —
  per-app rows for a core module diverge).
- **Files are append-only. A correction is a new row, never an edit.** This session broke
  that rule once and had to revert; see Traps.
- **Few fields deliberately.** Aspect (data/UI/test) is not recorded; model/cost/context on
  session rows is auto-filled from `session-report.sh`. Every added field is one more thing
  to go stale.
- **`core/auth` genericity is NOT this phase's work.** Handed to the infrastructure manager
  (`CORE-M2`), which folded it into its existing `docs/core/tasks/auth-migration/` pack
  because Better Auth is replacing that package anyway. Its reordering is better than the
  original framing: write the missing tests *before* the migration, as a safety net that
  pins current behaviour, rather than after, where they would pin the new behaviour and
  prove nothing. Chip for it was withdrawn (`task_341e7a9a`) — do not recreate it.
- **The protocol half of the duplicate-manager fix belongs to `CORE-M2`**, in
  `IMPLEMENTATION_MANAGEMENT.md` §2-0 (`dbb309fd`, `b8c774c4`). Do not edit that section.

## Open questions

- **Does `IMPLEMENTATION_MANAGEMENT.md` §2-0 need updating for card 13's new `--json` key?**
  `open --json` now returns three keys: `open`, `running_unclaimed`, `running_closed_but_alive`.
  `CORE-M2` asked to be told if key names changed so it could align §2-0. **This message is
  owed and was not sent** — the session ran out of context first. Sending it is the first
  item below.
- `add-session` writes `cost_usd: 0` when the cost is unknown rather than omitting the
  field. Misleading data in a cost ledger. One-line fix; Saeed was told and has not ruled.
- `render` prints the full `why`, and rows now carry paragraph-length justifications, so
  the markdown table is unreadable. `show` truncates and `best` prints in full — both
  correct for what they are. `render` wants truncation. `CORE-M2` agrees and notes the
  three must not be unified: `best` prints in full *on purpose*, because it answers one
  specific question.

## Traps found this session

All four are already written where they belong — do not re-derive them:

- **ت۳۱** — `git checkout` on a shared data file is destructive and reads as routine
  cleanup. The line was in cards 6 and 8, so it was the *card's* fault, not the worker's.
  It discarded ~13 uncommitted lines. Second half: this session then escalated to three
  sessions on a *count* of unexplained lines rather than their content; all three cleared
  themselves and the likeliest explanation was its own test rows.
- **ت۳۲** — validation added to a tool can reject the corpus it already holds (17 of 40
  rows). It failed quietly: the next card *worked around it* by moving references into
  prose. A worker reporting "I worked around it" is a tool bug, not a deviation.
- **ت۳۳** — the guard went on the reporting path, not the writing one. `next-code` is
  advisory; `claim` is authoritative. Plus: recording "done" while still working is worse
  than not recording — a closed-but-alive session falls out of *both* safety nets.
- **`git log --author` is useless here** — every session commits as `Etebar Dev`. Fixed in
  `SESSION_OVERSIGHT.md`; identify a commit by its file list or by asking the session.
- **`impl-worker-contract` §7** — shared-checkout rules: atomic edits (a worker killed
  between adding a call site and its definition broke `ledger.sh` for every session on the
  machine), and never reset a data file others write to.

## Tools and scripts created or changed this session

- `scripts/ops/ledger.sh` — the ledger tool. Ten subcommands: `add`, `add-session`,
  `claim`, `close`, `open`, `show`, `best`, `core-candidates`, `render`, `next-code`.
  Honours `ATLAS_LEDGER_DIR`. Row in `scripts/README.md` is current.
- `docs/core/ops/ledger/` — `modules.jsonl`, `sessions.jsonl`, `taxonomy.txt`, `apps.tsv`,
  `README.md` (schema + the "what to do when a row looks stale" rule).
- `.claude/commands/impl-manager-chip.md` — runs `open --app <app>` first and stops if a
  manager is already running.
- `.claude/commands/impl-retro.md` §5 — recording layers is part of closing a phase.
- `docs/core/ops/MATURITY_LEDGER.md` — status flipped to built; §2 ladder rule; §8 on
  staleness being the only thing that makes the ledger worthless.

## Do this first

1. **Message `CORE-M2`** that card 13 landed (`fd1a5842`) and that `open --json` now has
   three keys (`open`, `running_unclaimed`, `running_closed_but_alive`), so it can align
   `IMPLEMENTATION_MANAGEMENT.md` §2-0. It explicitly asked to be told. Use `ListAgents`
   to find it; its title is `مدیر — زیرساخت (CORE-M2)`.
2. **Ask Saeed** whether he wants the two cosmetic fixes carded (`cost_usd: 0`, `render`
   truncation). Both are one-card jobs and neither blocks anything. If yes, they are a
   single `impl-chore`/`impl-build` card against `scripts/ops/ledger.sh` only.
3. **Do not re-open any ledger decision** listed above, and **do not touch**
   `docs/core/ops/ledger/*.jsonl` by hand — the three data files currently have
   uncommitted rows belonging to other live sessions. Test via `ATLAS_LEDGER_DIR`.
4. If nothing above is wanted, **this phase is done** — close the `CORE-M3` session row
   with `ledger.sh close --code CORE-M3` and stop. There is no card 14.
