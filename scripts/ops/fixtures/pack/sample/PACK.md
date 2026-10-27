# sample / fixture — pack.py test pack (`TST-M1`)
spec: `docs/sample/features/FIXTURE.md` (fixture only) · gateway contract: `docs/sample/notes/x.md` §۱ · plan: `docs/sample/PLAN.md` (§۴ traps, §۵ ownership)
status: **only this file's ownership table**. Not in `PLAN.md`, not in card bodies.
copy reference for this phase: `services/sample-api` (fixture reference) · `apps/sample/` for the UI
parallel sessions: up to 2 (waves ۱ and ۲). Commit prefix: `feat(sample):` unless a card says otherwise.

> note: a blockquote in the header, must not break header parsing.

## Ownership / status

Every card's paths are exclusive. A path appears in exactly one row.

| # | paths (exclusive) | agent | wave | status | commit |
|---|---|---|---|---|---|
| [۱](./cards/01.md) | `apps/sample/one/**` | `impl-build` | ۱ | ✅ | `aaa11111` |
| [۲](./cards/02.md) | `apps/sample/two/**` | `impl-build` | ۱ | ✅ | |
| [۳](./cards/03.md) | `apps/sample/three/**` | `impl-chore` | ۲ | 🔄 | |
| [۴](./cards/04.md) | `apps/sample/four/**` | `impl-build` | ۲ | ✅ | `ddd44444` |
| [۹](./cards/09.md) | `apps/sample/nine/**` | `impl-build` | ۳ | ⬜ | |

## Decisions recorded by `TST-1` (۱۴۰۵/۰۱/۰۱)

**Card ۱ and card ۲ both landed clean.** Note: phase-0 card ۳ is a different pack's numbering and must be ignored by the archive heuristic's phase-0 guard.

| # | decision |
|---|---|
| ۱ | Card ۱ finished first. |
| ۲ | Card ۲ followed, no deviation. |

## Outcomes recorded by `TST-2` (۱۴۰۵/۰۱/۰۲)

Card ۴ shipped clean, verified independently.

### Outcome of card ۴ (`TST-2`)

| # | commit | notes |
|---|---|---|
| ۴ | `ddd44444` | clean, in scope |

## Decisions recorded by `TST-3` (۱۴۰۵/۰۱/۰۳)

Card ۳ is still in progress (🔄) — this section must stay (not eligible), since not all its referenced cards are done.

## Outcome of TST-4 (۱۴۰۵/۰۱/۰۴)

Card ۱ again, mentioned here too — this is one of the newest two sections and must stay regardless of done-ness (protection rule).

## Decisions recorded by `TST-5` (۱۴۰۵/۰۱/۰۵)

Card ۴ again — the newest section, always protected.

## Not ours

This section has neither "Decisions" nor "Outcome" in its title and must never be touched by the archiver.
