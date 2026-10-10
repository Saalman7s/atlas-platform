# HANDOFF — core / infrastructure line (`CORE-M4`)

> Written by manager session `a67f4edc` on 2026-10-10 (۱۴۰۵/۰۷/۱۸), at 28% context, $10.10.
> Predecessor handoff: [`../ledger/HANDOFF.md`](../ledger/HANDOFF.md) (`CORE-M3`, closed out by `CORE-M5`).
> Pack: [`PACK.md`](./PACK.md) — **card 1 is done; this pack is closed.**
> Handed off early at Saeed's request, not at a context limit.

## Where the phase stands

This is an **infrastructure session**, not an app phase (protocol §۱: audience is Saeed's
decision, not a phase), so this document covers the whole `CORE-M4` session and not just
the one-card pack it is filed under. Everything dispatched has landed. What remains is
**one decision for Saeed** and **one documentation item blocked on another session's
uncommitted work** — no cards are in flight.

The session was given two tasks: a 502 on `vekalat-khaneh.ir`, and a company-intro page
for `aatilis.ir`. The first resolved itself with no cause found; the second turned out
not to belong to this line at all. The session's real output was infrastructure
correctness: a tool bug fix and three protocol findings.

## Cards

| # | status | agent used | commit | note |
|---|---|---|---|---|
| ledger-claim 1 | ✅ done | `impl-build` | `73e82d40` | `claim` no longer counts the calling session as its own collision. Verified by the manager on the live ledger, not just on report. Two defects in the card itself are recorded in its `outcome:` line. |
| — | ✅ done | manager | `a478e2d4` | `CORE-M2`'s orphaned §۲-۶ + token-economy rule 9, committed with attribution. |
| — | ✅ done | manager | `78cd8644` | §۲-۰: three `open --json` keys, plus two shared-code findings. |
| `AAT-M2` | 🔄 in flight | **separate session** (chip started by Saeed 2026-10-10) | | wp-mirror phase 2b. Not this line's work any more — do not dispatch into it. |
| `AAT-M3` | 🔄 in flight | **separate session** (chip started by Saeed 2026-10-10) | | ai-site phase 3. Same — hands off. |

## Decisions already made — do not relitigate

- **The `claim` self-collision fix belongs in `classify_running_sessions()`**, the shared
  chokepoint, not duplicated into `compute_next_free_code()`. Filtering at the shared
  source fixes `claim`, `open` and `next-code` at once. The worker confirmed this placement
  against the code rather than taking it on faith.
- **`ledger-claim` is its own pack, not card 15 of [`../ledger/`](../ledger/PACK.md).** That
  phase was closed explicitly ("کارت ۱۵ وجود ندارد") and §۴-۵ forbids reopening a closed pack.
- **Three concurrent managers on `aatilis-panel` is a deliberate exception** to
  `impl-manager-chip` §۲, which says stop when `open --app` shows a live code. Justified
  because the paths are disjoint: `AAT-M1` holds `apps/aatilis-panel/**` + the
  `onboarding-uzify` removal, `AAT-M2` creates `services/wp-mirror/**`, `AAT-M3` fills
  `packages/aatilis/ai-site/src/generate/**`. Each chip names its one point of contact.
- **The `aatilis.ir` intro page is `SMO-M2`'s**, via the smart-org landing module. `AAT-M1`
  refused it correctly: a shared *rule* about tenancy does not create shared *ownership*,
  and the hosting app is `smart-org`. This line proposed the wrong architecture before
  being corrected — see the `onboarding-uzify` note in root `AGENTS.md`.
- **`vekalat-khaneh.ir` is a decision for Saeed, not a card.** Re-architecting a temporary
  deployment was explicitly out of scope for the task that found it.
- **Commercial binaries and plaintext credentials do not enter git** in the
  `wp-builder`/`wordpress` migration. Both chips carry the path lists.

## Open questions

1. **`vekalat-khaneh.ir` — awaiting Saeed.** It was 502, then hung, then recovered on its
   own; no cause was found and no evidence trail exists. The deployment is temporary, on
   another project's infrastructure (بنیاد رشد cluster), behind a single wireguard tunnel
   and one DNAT rule, with backups explicitly out of scope and never done, and no uptime
   monitoring. Resolution: either add monitoring with history so the next occurrence leaves
   evidence, or move it off borrowed infrastructure. One request of five measured 5.8s
   against ~0.5s for the rest — the profile is not flat.
2. **`cpu-powerlimit.service`'s malformed `Documentation=` URL** — a one-line `sudo` fix
   still open from `CORE-M2`. Not this repo's business; mention only if it comes up.
3. **`س۴` is closed** (`fd199c83`), so ignore any older handoff that still lists it as
   pending.

## Traps found this session

- **ت۴۲ is NOT yet written and should be, by whoever can.** A scout stopping at its ~20-turn
  limit having produced *nothing* hit **four** separate sessions on 2026-10-10 (three of five
  scouts in the sibling `CORE-M4`, one here, and `AAT-M1` at ~76k wasted subagent tokens).
  The guardrail now exists in [`../../playbook/PROMPTS.md`](../../playbook/PROMPTS.md) §۷
  (`a103ce84`) — give every scout an explicit call cap and "report partial rather than
  stopping silently". It belongs in `PITFALLS.md` too, because it hits *every* session and
  not only the one writing prompts. **It was deliberately not written here: `PITFALLS.md`
  has uncommitted edits from another live session and pitfall numbers collide.** Next free
  number was ت۴۲ at the time of writing — re-check before claiming it.
- **`close` keys on the code, not the session id.** Two live sessions shared the code
  `CORE-M4`; when one finished and ran `close --code CORE-M4`, it closed *this* session's
  ledger row too. A shared code does not merely produce two rows — either session can
  delete the other from the ledger. Documented in §۲-۰.
- **"Live" has two different meanings.** The ledger's cross-check
  (`session-report.sh --manager`) measures recent transcript activity; `ListAgents` measures
  reachability. `CORE-M2`/`CORE-M5` showed as running in the first and absent from the
  second. This session wrongly concluded `CORE-M2` had ended on the strength of `ListAgents`
  alone before committing its orphaned work. Absence from `ListAgents` is **not** sufficient
  grounds to call work ownerless. Documented in §۲-۰.
- **You cannot commit your own edit to a file another live session has uncommitted changes
  in.** An explicit path still takes the whole file. This blocked §۲-۰ for most of the
  session. The workaround that worked: commit the other session's finished work as its own
  attributed commit first, then your own on top — but only after reading all of it and
  confirming it is complete, and only when its author is genuinely gone.
- **ت۲۴ re-confirmed, and it cuts both ways.** `aatilis.ir` and `vekalat-khaneh.ir` are both
  behind ArvanCloud on the *same* edge IP pair (`185.143.233.x`/`185.143.234.x`).
  `aatilis.ir`'s `200` describes the CDN edge, not the origin (`server: ArvanCloud`,
  `x-turbo-charged-by: LiteSpeed`). A `502` from such a host is the CDN reporting its
  upstream. Judge the origin from the origin; `x-cache: BYPASS` is what tells you a response
  was a real origin round-trip.
- **An acceptance condition must not depend on machine state.** This session's card 1 `pass:`
  assumed the calling session was the only live `CORE` session, so its literal numbers did
  not reproduce. §۴-۶ب already says this.

## Tools and scripts created or changed this session

- `scripts/ops/ledger.sh` — `self_session_id()` added (line ~282) and the calling session
  filtered out of `classify_running_sessions()`. Degrades safely: if
  `session-report.sh --self` fails, `claim` still exits 0 with a stderr `note:`.
- `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` — §۲-۰ gained the three-keys table and the
  shared-code findings; §۲-۶ and the channel-selection table landed from `CORE-M2`.
- `docs/core/ops/TOKEN_ECONOMY.md` — rule 9 (do not message a session unless you need its
  accumulated context; subscribe with `notify_when_idle` instead), from `CORE-M2`.
- `docs/core/tasks/ledger-claim/` — this pack.

## Do this first

1. **Ask Saeed for the `vekalat-khaneh.ir` decision** (open question 1). It is the only
   item blocking on him and it concerns a live contracted customer site.
2. **Write ت۴۲ in `PITFALLS.md`** as soon as that file is clean — `git status --short
   docs/core/playbook/PITFALLS.md`. Re-check the next free pitfall number first; it was ت۴۲
   on 2026-10-10 but another session was mid-edit.
3. **Claim a fresh code.** This session's row is **closed-but-alive** — the sibling
   `CORE-M4` closed the shared code. Run `./scripts/ops/ledger.sh open --app core` and
   `claim` a new code rather than reusing `CORE-M4`; the `claim` self-collision bug is fixed
   now, so the number you get is trustworthy.
4. **Do not touch `AAT-M2` / `AAT-M3`.** Both are live sessions with their own managers. If
   they report something that belongs to the infrastructure line, take it as a handover, not
   as your own card.
