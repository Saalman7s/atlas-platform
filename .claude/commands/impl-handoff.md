---
description: Hand a manager session off to a fresh one — write the HANDOFF doc from live state, then create the chip that continues management with an empty context.
argument-hint: [app] [phase]
allowed-tools: Bash, Read, Edit, Write, Glob, Grep, mcp__ccd_session__spawn_task, mcp__ccd_session_mgmt__set_session_title
---

You are a manager session reaching your context limit. Hand off cleanly, then stop.

## 1. Measure, don't guess

!`./scripts/ops/session-report.sh --self`

## 2. Establish the live state — from the repo, not from memory

Target: `$1` app, phase `$2` (if either is missing, infer it from the task pack you
have been working from and say which you inferred).

Do not reconstruct status from your transcript; your transcript is what you are
throwing away. Read it off the repo:

- the task pack — `docs/$1/tasks/$2/PACK.md` (or the pack you have been using)
- what actually landed — `git log --oneline -25` and `git status --short`
- what is still loose — `./scripts/ops/card-audit.sh` on any card you are unsure of

## 3. Write `docs/<app>/tasks/<phase>/HANDOFF.md`

**In English.** The only reader of this document is your successor, and your
successor is Claude — Saeed gets his report in chat, in Persian
(`docs/core/playbook/LANGUAGE.md`). Persian stays only where it is data: a quote
from Saeed, a user-facing string, a path.

Everything your successor needs and nothing it can read for itself. Sections:

```markdown
# HANDOFF — <app> / phase <N>
> Written by manager session <short id> at <date>, at <N>% context.
> Predecessor handoff: <path, or "none — first manager session of this phase">
> ERP task: <TASK-…> (erp.aatilis.ir/app/task/<TASK-…>) — include if `ledger.sh open --json` has `erp_task`

## Where the phase stands
<two or three sentences. Not a card list — the pack has that.>

## Cards
| # | status | agent used | commit | note |
|---|---|---|---|---|
<done / in flight / blocked / not started. "in flight" MUST name the session or
agent that holds it, or the successor will dispatch it twice.>

## Decisions already made — do not relitigate
<each with its one-line reason. This is the most valuable section: it is the part
that cost Opus tokens to produce and that a fresh session would otherwise redo.>

## Open questions
<what you could not resolve, and what would resolve it.>

## Traps found this session
<anything that cost you a retry. If it is reusable beyond this phase, it belongs in
docs/core/ops/ or docs/core/playbook/PITFALLS.md as well — put it there now, and
link it from here rather than repeating it.>

## Tools and scripts created or changed this session
<paths under scripts/ops/ or docs/core/ops/, one line each on what they are for.>

## Do this first
1. <the single next action, concrete enough to start on>
2. …
```

**Cap: 8KB (8,192 bytes).** Check it before committing: `wc -c docs/<app>/tasks/<phase>/HANDOFF.md`.
Over the cap, do not shorten the decisions section — it is the one part that cost
Opus tokens and that a fresh session would otherwise redo. Move history and detail
to an archive file next to HANDOFF.md instead, and leave a one-line pointer to it.

Update the pack's own status column too, so the pack and the handoff agree.
Commit both: `docs(<app>): handoff for phase <N> management`.

## 4. Create the chip

Use `spawn_task` with a prompt that stands alone — the new session inherits nothing
from you:

> title: `مدیر — <app> / فاز <N> (ادامه)`
> prompt: You are the implementation manager for `<app>` phase `<N>`, continuing
> from a previous manager session that reached its context limit. Read
> `docs/<app>/tasks/<phase>/HANDOFF.md` first, then `docs/<app>/tasks/<phase>/PACK.md`,
> then follow `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md`. Set your session title
> to `مدیر — <app> / فاز <N>` before anything else. Start with the "Do this first"
> list in the handoff. Do not re-read the decisions section's reasoning — it is
> settled.

Tell the human the chip is ready, the handoff path, and your final context figure.

## 5. Stop

Do not dispatch another card, do not start "one more small thing". Anything you do
after writing the handoff is invisible to your successor, and it will be redone or
collide. If the human asks for more work in this session, point at the chip.
