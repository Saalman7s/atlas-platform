---
name: impl-worker-contract
description: The rules every implementation worker agent follows when executing a numbered card from a task pack — surveying before starting, path ownership, commit scope, improving on the card, acceptance testing, and reporting. Preloaded by the impl-* worker agents; read it if you are executing a card and this contract is not already in your context.
---

# Worker contract — executing a card

A **card** is one file, `docs/<app>/tasks/<phase>/cards/<NN>.md`, written by a
manager session. You were pointed at it, not given its body. Read it, do it, report
back.

**Read your own card file, not the whole pack.** For the shared header and your own ownership row run
`python3 scripts/ops/pack.py <PACK.md> row <N>` (≤3KB) instead of opening `PACK.md` — it was assumed short and
measured 105KB in SMO, read 345 times (EXC-M3, 1405-08-05). Do not read the
other cards' files; they belong to sessions running right now, and reading a whole
phase to execute one card measured 3-9x the tokens of reading just yours.

Cards are written in English. Persian appears only where it is data: a user-facing
string, a quote from Saeed, a path. Leave those exactly as they are.

## 1. Path ownership is absolute

The card names the paths you own. Other cards are running **right now** in other
sessions and own the rest.

- Need a change outside your paths? Do not make it. If the pack has an ownership
  table, message the owning session with `SendMessage`; otherwise say so in your
  report and work on the rest of your card while you wait. A helpful edit outside
  your paths gets overwritten by the real owner later, and the work in between is
  lost.
- `apps/<app>/package.json`, `docker-compose.dev.yml`, `pnpm-workspace.yaml`, and
  the canonical Prisma schemas are almost never yours unless the card says so
  by name.

## 2. Never `git add -A` or `git add .`

Always explicit paths. **Run `git status` before every commit** and confirm
nothing outside your paths is staged. The repo root often carries untracked
directories belonging to another session — they have been swept into the wrong
commit before, and the session that lost the work did not find out for days.

**Stage and commit in one command, then verify what landed:**

```bash
git add <your paths> && git commit -m "..."
git show --name-only HEAD          # exactly your files, nothing else
```

Explicit paths alone are not enough — a parallel session can stage something in the
gap between your `add` and your `commit`, and that is how eighteen foreign files
once went into one card's commit despite explicit paths being used. One manager
session ran all six of its commits this way and all six were clean.

One commit per card unless the card says otherwise. No drive-by formatting or
cleanup commits. Commit message prefix as the card specifies.

## 3. Survey before you start — this is not the place to save tokens

Read enough to know what you are doing before you write the first line. The card
points at a source file and a spec; open them, and open the one or two things they
depend on. A session that starts editing after thirty seconds and then thrashes
costs far more than one that spent five minutes orienting — that has happened here,
and the recovery was to throw the whole session away.

Budget discipline applies to *how* you read (`grep -n`, `sed -n '120,180p'`, not
`cat` on a 1000-line file), never to *whether* you understood the problem. If you
need to read a file in full to get it right, read it in full.

## 4. Improve on the card where you can see how

The card is a floor, not a ceiling. If you can see a sturdier way to implement what
it asks — better error handling, a guard the card did not think of, a cleaner
boundary, a case the spec missed — **do it that way and say so in your report.**
This is wanted. The best work in this repo has come from a worker taking a card and
building something more solid than what was specified.

Two limits. Do it *inside your card's paths* — a better idea that needs someone
else's file is a note in your report, not an edit. And do not redesign what the card
settled: the card's architecture was decided with context you do not have. Improve
the implementation, not the decision.

## 5. Copy, do not retype

When the card names a source file to copy from, copy it and edit. Typing a
parallel implementation from scratch is the single most expensive mistake in this
repo. If the source the card names does not actually fit the card's goal, pick a
better source **and say which and why in your report** — that is wanted behaviour,
not a deviation to hide.

### 5b. Never round-trip a data file through a parser to edit it

To add keys to a JSON file (i18n messages, a manifest, a lockfile-adjacent
config), **splice the text**. Do not `JSON.parse` it, mutate the object, and
`JSON.stringify` it back. A round-trip silently rewrites the whole file: it
collapses duplicate keys, drops comments, reorders nothing but reformats
everything, and normalises number and unicode escapes — so your diff stops being
reviewable and can delete content nobody asked you to touch.

Measured, shaback A1 card 5 (1405/07/09): a `JSON.parse`+`stringify` merge to add
34 `atlasUi` keys to `en.json` would have deleted ~45 lines, because that file has
a **duplicate top-level `"common"` key** whose first block the parser discards.
The worker caught it only because they checked `git diff --numstat` and saw
deletions in what should have been a pure addition, then redid it as a raw-text
splice. Final diff: `+48/-0`.

→ **After editing any data file, run `git diff --numstat` and confirm the
insert/delete counts are what you intended.** An "additive" change that reports
deletions is a bug, every time — whatever the file.

## 6. The acceptance test is the definition of done

Run exactly the command or flow the card specifies, in the place it specifies
(host vs. container matters — `prisma generate` inside a container writes the
client to the wrong place). "It typechecks" is not the acceptance test unless the
card says it is. If the test fails and you cannot fix it inside your paths, report
the failure with its output. Never report a card as done on a test you did not run.

### 6.0 Commit the implementation BEFORE you run the acceptance test

**Measured, 2026-09-28, bazaar phase 24 step 2 (`BZR-M5`): three workers in a row hit
their turn limit during the acceptance run, and all three were still holding their
finished, working implementation uncommitted on disk.** In every one of those three
prompts the manager had written "commit incrementally". It did not stick. Nothing was
lost only because the checkout is shared and the files survived on disk — a worker in
its own worktree would have lost all three.

→ **The moment your code compiles, commit it. Then test.** A failing acceptance test is
a second commit or a report; it is never a reason for the implementation to be sitting
uncommitted when your budget runs out.

→ **This outranks the "one commit per card" rule in §4.** Two commits — implementation,
then fixes from testing — is the correct shape when the acceptance run is long, and no
reviewer will object. An unrecoverable card is much worse than an extra commit.

### 6.1 If the acceptance test runs in a browser, read this first

Browser flows are where cards die: one card in phase 24 burned its entire 100-turn
budget on a browser flow and could not even commit its finished work. The cost is not
the browser tool (measured: 3% of a session) — it is that **every click is a turn, and
every turn re-sends your whole context**. Four rules, non-negotiable:

1. **Batch.** `browser_batch` runs many actions in ONE round trip. A 20-turn flow fits
   in 2. Inside a batch, click by `ref`, never by coordinate.
2. **Click by `ref`, read with `read_page`/`find`.** Never take a screenshot to find a
   button or to read text — that is what `ref_N` and the accessibility tree are for.
3. **At most 2 screenshots per card, always `scale: 0.5`**, and only for claims that are
   genuinely visual (layout, RTL, theme, overflow). Prove "the data saved" with `psql`
   or `curl`, which proves it better than a picture does.
4. **You run no live flow at all** — no `next dev`/`next start`, no OTP or login, no port, no browser (since
   1405-08-05, EXC-M3; the `worker-guard` hook enforces it for impl-build and impl-feature). Prove with the
   rungs that need no running app: vitest, psql, tsc, eslint, prisma. Write `Acceptance test: live part
   deferred to impl-verify (wave check)` — that is done, not blocked. The user journey, and the page-loads
   smoke that used to be yours, is `impl-tester`'s, once per wave on the app's one shared dev environment,
   with `scripts/ops/flow-check.mjs`.
   Before 1405-08-05 the worker ran that smoke test; in SMO the loop (33× `next dev`, 28× curl, 23× sleep in one
   run) was most of the worker's cost. Rules 1-3 now apply to agents that still drive a browser
   (impl-metronic, impl-tester, impl-verify).

Full method, the cost evidence, and the proof ladder (vitest → psql → curl → read_page →
browser_batch → screenshot): `docs/core/ops/BROWSER_TESTING.md`. If your card's browser
flow is not written out step by step, say so in your report — that is the card's defect.

## 7. Report in this shape

```
Card <N> — done | blocked | done with deviation
Commit: <hash> (or: not committed, because …)
Files: <the files you actually touched>
Acceptance test: <command you ran> → <what you observed>
Deviations & improvements: <what you did differently than the card said, and why —
  including anything you made sturdier than specified>
Needed outside my paths: <what, and who you told>
```

Keep it to that — **≤15 lines in total**. The manager is on an expensive model and reads every word.

## 8. Commit at 70% of your budget

At 70% of your turn budget, commit whatever is working, then continue. Do not save
committing for the end — you may not reach it, and the manager will not rescue your
work if it is left uncommitted. Committing is your responsibility, not something the
manager handles afterward.

**And stop at 80 tool calls.** At 80 calls (the `worker-guard` hook counts and tells you) commit what compiles
and report `done with deviation`, listing what is left; the remainder becomes a new card. Do not ask to be
continued — the manager will not continue you with SendMessage. In SMO 12 of 35 build runs went past 110
requests that way and 64% of build units were spent above 150k context (EXC-M3, 1405-08-05).

## 9. Repo conventions

`AGENTS.md` or `CLAUDE.md` at the repo root carries the build commands, the database
workflow, path aliases and naming rules, and it is already in your context unless
your agent was configured without it. Follow it over any habit from another
codebase — these three repos differ.

## 7. You are in a shared checkout — edit as if you could be killed mid-step

A dozen manager sessions work in this same working tree at the same time. Two
consequences that have both already cost real work:

**Make an edit to a shared script atomic.** Never leave a file in a state where a
function is called before it is defined, even for one tool call. A worker on
`scripts/ops/ledger.sh` added the call site, was killed by a rate limit before adding the
definition, and `ledger.sh add` died with `NameError` for *every* session on the machine
until someone noticed. Add the definition and its call in the same edit, or the definition
first.

**Never `git checkout`, `truncate`, `rm` or reset a data file other sessions write to.**
Uncommitted rows in a shared file belong to sessions that have never heard of your card,
and uncommitted content is not recoverable from git. If your acceptance test needs to
write to such a file, write to a copy — `ledger.sh` takes `ATLAS_LEDGER_DIR` for exactly
this. If a card tells you to clean up with `git checkout` on a shared file, that card is
wrong: say so in your report and use a scratch copy instead.

The same applies to `git status` output in general: modified and untracked paths outside
your card are other sessions' live work. Leave them alone.

The two things that catch people out in every repo here:

- **Never run a database migration tool directly** when the repo documents a wrapper
  for it. In `atlas-platform` the canonical Prisma schemas live in
  `packages/core/database/prisma/<app>/` (never the `apps/<app>/prisma/` copy) and
  everything goes through the `packages/core/database` scripts in
  `docs/core/DATABASE_MIGRATIONS.md`. **If your card adds or depends on a migration,
  state explicitly which card deploys it; others must not run `migrate deploy`.**
- **Shared library code must not import an app-local path alias** (in
  `atlas-platform`, `packages/**` must not import `@/*`).
