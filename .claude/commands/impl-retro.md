---
description: Turn a finished session's measured findings into edits in the docs that own them — the self-improvement loop. Run at the end of a phase, or on any session that cost more than it should have.
argument-hint: [--self | --session <id> | --manager]
allowed-tools: Bash, Read, Edit, Write, Glob, Grep
---

You are closing the loop: a session has finished, and whatever it learned has to end up
in the repo rather than in a transcript that is about to be thrown away.

## 1. Measure first

!`./scripts/ops/retro.sh ${1:---manager --since 2}`

Those findings come from numbers, not memory. Read them, then add what the numbers
cannot see: a decision that was reversed, a question that turned out to be the wrong
question, a reference that was named without checking its status, an answer that quietly
enlarged scope.

## 2. Filter hard

**A finding is worth writing down only if it would change what the next session does.**
Everything else is noise that makes the playbook longer and therefore less read.

Discard: anything already documented (grep first), anything true of one session only,
anything that amounts to "be more careful", and anything you cannot state as a rule.

Keep: something that cost a retry, a round of questions, or a wrong assumption — and
that a rule would have prevented.

## 3. Route each lesson to the doc that owns it

Do not invent a new document. One lesson, one place, and a link if another doc needs to
point at it.

| The lesson is about | It goes in |
|---|---|
| How to write a prompt or card; which model or effort; naming a reference | `docs/core/playbook/PROMPTS.md` (§5 for mistakes that really happened, §1 for model/effort) |
| Something that goes wrong when reviewing a session's output; a process trap | `docs/core/playbook/PITFALLS.md` as a new `ت<N>` |
| What the human must supply before an architect session | `docs/core/playbook/NEW_APP_BRIEF.md` |
| The new-app process itself | `docs/core/playbook/NEW_APP.md` |
| Manager/worker protocol, dispatch, context budget, the roster | `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` |
| Token cost, measured | `docs/core/ops/TOKEN_ECONOMY.md` |
| Which language a document is written in; a document with two audiences | `docs/core/playbook/LANGUAGE.md` |
| The task-pack or card format itself | `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` §4 — and re-measure with `./scripts/ops/pack-measure.sh` before claiming it is tighter |
| Watching sessions, operators, reporting | `docs/core/ops/SESSION_OVERSIGHT.md` · `AGENT_FARM.md` |
| Which app now has a module at which layer; something that is ready for core | the ledger — `./scripts/ops/ledger.sh add …` (§5 below), never a hand-edited table |
| A repeated check or query | a script in `scripts/ops/`, with a row in `scripts/README.md` |
| Behaviour a worker must always follow | `.claude/skills/impl-worker-contract/SKILL.md` |
| Behaviour one agent tier must follow | that agent's file in `.claude/agents/` |
| Something mechanically enforceable | a hook in `.claude/settings.json` — but only if the data says it would actually fire |

## 4. Write it as a rule, with its evidence

Each entry states what happened, what it cost, and the rule. Keep the cost — a rule
without its evidence gets argued away by the next session.

```
**<what was done>.** (<date>, <which session>.) <what happened, one or two sentences,
with the number if there is one.>
→ **<the rule, in the imperative.>**
```

Match the file's existing language: the playbook and `docs/core/ops/` are Persian, the
agent and skill files are English.

## 5. Record the layers you touched

This is part of closing a phase, not a separate ritual. You are the only one who can do
it: you saw the cards, so you know what state each module is actually in. Nothing infers
this from signals — a wrong layer is worse than an empty cell, because the next manager
will trust it and copy from the wrong app.

For every module this phase touched:

```bash
./scripts/ops/ledger.sh add --app <app> --module <slug> --layer L<n> \
  --core <local|candidate|in-core> --why '<one sentence>' \
  --evidence 'commit:<sha>' --session '<CODE>'
```

```bash
./scripts/ops/ledger.sh add-session --code '<APP>-M<n>' --app <app> \
  --title '<session title>' --cards '<1-4>' --commits '<sha,sha>' \
  --modules '<app/module,...>' --session "$CLAUDE_CODE_SESSION_ID"
```

Three rules, and they are the whole value of the ledger:

- **Evidence or nothing.** A row needs a commit, a repeatable acceptance test, or a doc
  line. `ledger.sh add` refuses a row without one — do not work around it by inventing a
  reference. A module you cannot evidence simply gets no row this time.
- **L3 needs a repeatable acceptance test**, not "it worked when I looked". Without one
  it is L2. The criteria are in
  [`MATURITY_LEDGER.md`](../../docs/core/ops/MATURITY_LEDGER.md) §2 — read them there;
  do not judge from the names.
- **Reached L4 and still `local`?** Mark it `candidate` in the same command. That is the
  moment the platform's DRY rule stops being advice and becomes a queue —
  `ledger.sh core-candidates` is that queue.

Also fill in any `unknown` the ledger gave you when you ran `ledger.sh best <module>` at
the start of the phase (§2 step 1 of
[`IMPLEMENTATION_MANAGEMENT.md`](../../docs/core/ops/IMPLEMENTATION_MANAGEMENT.md)).
An empty cell you hit and left empty will cost the next session the same search.

The files are append-only. Never edit a line — if a row is wrong, append a corrected one.

## 6. Commit, and say what you did not write

One commit, `docs(playbook): …` or `docs(ops): …`, listing the lessons. Then tell the
human the findings you **discarded** and why — that list is how they check your filter,
and it is the part that keeps the playbook short enough to be read.

## Standing rule

A phase is not finished until its retro has landed, and a retro is not finished until
the layers are in the ledger. `IMPLEMENTATION_MANAGEMENT.md` §7
says nothing invented should stay in a transcript; this command is how that is honoured
for lessons, the way `scripts/ops/` is how it is honoured for tools.
