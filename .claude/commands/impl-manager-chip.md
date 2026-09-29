---
description: Work out where an app actually stands right now, then spawn a manager chip for it with the next session code from the ledger. Use instead of leaving standing chips around — a chip that waits references a state that has since moved.
argument-hint: <app>
allowed-tools: Bash, Read, Glob, Grep, mcp__ccd_session__spawn_task
---

You are producing **one** manager chip for `$1`, with a premise built at this moment.

## Why this is a command and not nine standing chips

A chip that sits unstarted points at a state that keeps moving: cards land, phases
close, the copy reference changes. On 2026-09-22 a chip had to be withdrawn for exactly
that — its premise had gone stale before anyone opened it. So the premise is built when
the chip is made, and the chip is made when someone is about to start work.

That also means: **do not make a chip nobody is going to pick up.** One app, on request.

## 1. Find out where the app stands — from the repo

```bash
ls docs/$1/
sed -n '1,60p' docs/$1/ROADMAP.md
sed -n '1,40p' docs/$1/INDEX.md
ls docs/$1/tasks/ 2>/dev/null
git log --oneline -12 -- apps/$1 docs/$1
```

Read `docs/$1/INDEX.md` and `docs/$1/ROADMAP.md` yourself — they are the app's own
account of itself. Then check it against the repo, because a roadmap is a plan and the
git log is what happened:

- Which phase is the **last one with a task pack**, and does its pack still have
  unticked cards? An open pack means the next session **continues** that phase rather
  than starting the next one.
- Is there a `HANDOFF.md` in that phase folder? If so the chip must point at it first —
  that document exists precisely so its successor does not rebuild the reasoning.
- Does the roadmap's claim match the log? If the roadmap says a phase is done and
  nothing in `git log` supports it, say so in the chip rather than passing the claim on.

If reading this costs more than a couple of files, send `impl-scout` for the factual
questions ("does `docs/$1/tasks/phase-05/HANDOFF.md` exist?") instead of opening
everything yourself.

## 2. Get the session code

**Check first whether a manager is already running for `$1` — do not just ask for the
next number.** `next-code` alone answers "what number is free", not "do I need a new
manager at all", and calling it here is exactly how two managers got minted for the
same app on 2026-09-29 (card 10, `docs/core/tasks/ledger/cards/10.md`): a session was
already running when a second one was handed the same code.

```bash
./scripts/ops/ledger.sh open --app $1
```

If this lists an open code for `$1` — `stale` or not — **stop. Do not spawn a chip.**
Report the open code (and its age) to the human instead; a running manager, or one that
died without closing, is what `open`/`ledger.sh close --code <CODE>` exists to surface
and fix, not something a second chip should paper over.

Only if `open --app $1` comes back empty, claim the code:

```bash
./scripts/ops/ledger.sh claim --app $1 --title 'مدیر — $1 / فاز <N>'
```

This prints the allocated code alone on stdout — use exactly what it prints, verbatim.
`claim` allocates and records the code in one locked step (unlike the old `next-code`
read, which two chips could both read before either wrote anything), so a second
`claim`/`open` call made seconds later will see this one. Do not invent a code, and do
not fall back to `next-code` for the number the chip actually uses — `next-code` remains
useful for a quick "what would be next" preview, but `claim` is what makes the number
real.

If either command fails or the app is not in `apps.tsv`, stop and say so — a chip with a
made-up code is worse than no chip, because the next `claim` will then collide with it.

## 3. Check the ledger before the chip is written

```bash
./scripts/ops/ledger.sh show $1
```

If the next phase's modules have answers there, put them in the chip prompt: it saves
the new session the first search it would otherwise do. If they do not, say the ledger
is empty for them — an honest "unknown" tells the new manager to look, whereas silence
lets it assume.

## 4. Spawn the chip

`spawn_task`, with a prompt that stands alone — the new session inherits nothing:

> title: `<APP>-M<n> — مدیر — <app> / فاز <N>`
>
> prompt: You are the implementation manager for `<app>`, phase `<N>`. Set your
> session title to `مدیر — <app> / فاز <N>` before anything else, and keep the code
> `<APP>-M<n>` in it.
>
> Where the app stands: `<two or three sentences, from step 1 — concrete, with the
> commits or pack paths behind them>`.
>
> Read, in this order: `docs/<app>/tasks/<phase>/HANDOFF.md` (if it exists),
> `docs/<app>/tasks/<phase>/PACK.md` (if it exists), `docs/<app>/ROADMAP.md`, then
> `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` for the protocol you run by.
>
> Before writing any card, run `./scripts/ops/ledger.sh best <module>` for each module
> of the phase — `in-core` means consume it, do not copy it. `<what the ledger already
> says for this app, from step 3, or: the ledger has no rows for these modules yet>`.
>
> First action: `<the single concrete next thing — an open card to dispatch, or a pack
> to write>`.

Keep "where the app stands" factual and sourced. This is the one part the new session
cannot check cheaply, so it is the one part that must not be a guess.

## 5. Tell the human

The session code, the phase the chip targets, and the one fact you were least sure of.
That last one matters: it is where they can correct you in a sentence, before a session
spends an hour on a wrong premise.
