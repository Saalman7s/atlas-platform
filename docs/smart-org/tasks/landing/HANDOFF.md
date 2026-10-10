# HANDOFF — smart-org / landing module

> Written by manager session `538ad6a1` (`SMO-M2`) on ۱۴۰۵/۰۷/۱۸ (2026-10-10), at **28% context**.
> Predecessor handoff: none — first manager session of this module.
> ⚠️ **Naming:** the app is `smart-org`; `landing` is the **phase**, not an app. The
> `/impl-handoff` invocation came through with those two inverted (app=`landing`,
> phase=`module`) and there is no `docs/landing/` anywhere. Pack lives at
> `docs/smart-org/tasks/landing/`.

## Where the phase stands

The pack is written, verified and **not started**. All 13 cards are ⬜. Two architecture
decisions that blocked everything (و۷, و۶) are closed and committed, and four of the
brief's five open items were closed during this session — three of them by measurement
from manager `AAT-M1` rather than by me.

Nothing is in flight. **The module is blocked on one thing: phase-0 card ۵ (the app
skeleton), which holds 9 of the 13 cards, because `apps/smart-org/` does not exist on
disk at all.** Cards ۱, ۲ and ۱۳ do not need it and can start immediately.

The other reason nothing is running is not a decision: an **account-level rate limit**
killed three workers mid-flight tonight (see Traps). It resets ~4:50am Tehran.

## Cards

### This pack — `docs/smart-org/tasks/landing/PACK.md`

| # | status | agent used | commit | note |
|---|---|---|---|---|
| ۱ | ⬜ **not started** | `impl-build` (died) | — | Dispatched once; worker killed by rate limit **before writing anything**. No file, no commit, no partial state. Re-dispatch clean. Needs no phase-0 work |
| ۲ | ⬜ not started | — | — | Ready. Needs phase-0 card ۳ committed (it is, `f73b1971`) — but see its ⚠️ below |
| ۳ | ⬜ not started | — | — | Needs card ۲'s regenerated client |
| ۴ | ⬜ not started | — | — | 🔴 Needs phase-0 card ۵ |
| ۵ | ⬜ not started | — | — | 🔴 Needs phase-0 card ۵. Also consumes `packages/core/brand`, which does **not exist** — card carries a typed stand-in whose keys match brief §۷.۱ |
| ۶ | ⬜ not started | — | — | 🔴 Needs phase-0 card ۵, plus cards ۴ and ۵ |
| ۷–۱۱ | ⬜ not started | — | — | 🔴 Need card ۶'s `(showcase)/layout.tsx` and its i18n namespace stubs. Five-way parallel once it exists |
| ۱۲ | ⬜ not started 🟡 | — | — | Marked defer-candidate by the architect; the decision to drop it is the manager's, not taken |
| ۱۳ | ⬜ not started | — | — | Needs ۶–۱۱ to be real before the cutover can be described. Needs no code |

### The blocking dependency — `docs/smart-org/tasks/phase-0/PACK.md`

| # | status | commit | note |
|---|---|---|---|
| ۱, ۲, ۴, ۹ | ✅ done | `f078f5b0`, `31be486a`+`885f96f6`, `e18c74c5`, `05977816` | Pre-existing, not this session |
| ۳ | ⚠️ **code committed, acceptance test never run** | `f73b1971` | **Dispatched by me.** Commit scope verified clean (exactly its two owned files). But the worker was killed mid-edit and the `import 'dotenv/config'` it was adding **is not in the commit** — `seed.ts` runs from `packages/core/database/` while `.env` is at the repo root, so it may not resolve `SMART_ORG_DATABASE_URL`. **I transferred narrow ownership of the two seed files to phase-0 card ۵** for that one fix (same explicit-transfer pattern the pack uses for `sidebar-header.tsx`). Seed user: `09120000001` / `atlas1234` (`seed.ts:27-28`) |
| ۵ | ⬜ **not started — THE blocker** | — | `apps/smart-org/**`, `docker-compose.dev.yml`, root `dev:smart-org`, `.claude/launch.json`. Fully written and dispatchable. I deliberately held it: heavy Docker build on a thermally-limited laptop, and the rate limit was already killing workers |
| ۶, ۷, ۸, ۱۰, ۱۱, ۱۲, ۱۳ | ⬜ not started | — | Not mine; phase-0's own business |

## Decisions already made — do not relitigate

**و۷ — sessionless workspace resolution.** `ShowcaseHostname.hostname (@unique)` →
`ShowcaseSite.workspaceId (@unique)` → existing `Workspace`. Four enforced rules:
exact-equality `findUnique` only (no `split('.')`, no regex, no wildcard); no row or
`isPublished === false` ⇒ `notFound()` with **no default workspace ever**; the
host-resolved workspace is valid **only** for reading published showcase content, while
every authenticated route and every non-`Lead` write takes its workspace from the session
via `resolveActiveWorkspaceId`; and the mapping is **data, not code**.
*Reason the design is safe without trusting the CDN:* spoofing `Host` buys nothing,
because security comes from how little the host is permitted to do, not from the header
being trustworthy. Full text: `docs/smart-org/features/LANDING_DECISIONS.md` (`d8846786`).

**Resolver lives in `apps/smart-org/lib/public/`, not in `packages/core/workspace`.**
`core` may not import `next` (direction `core ← features ← api ← apps`), and the package
is deliberately I/O-free. `hostname` is a second index onto the existing `Workspace` —
**not a fourth tenancy model** (ت۲۶).

**Only `host` is read, named by `SMART_ORG_TRUSTED_HOST_HEADER`. Never
`x-forwarded-host`** — any client can set it. Measured by `AAT-M1`: `aatilis-panel` never
*reads* that header (its one occurrence, `app/api/db-manager/token/route.ts:58`, is the
panel *sending* it to phpMyAdmin), so stripping it at the origin vhost is free hardening,
not a fix for a live vulnerability. **Do not re-measure this.**

**Never key on a resolved IP.** `aatilis.ir` and `vekalat-khaneh.ir` resolve to the *same*
ArvanCloud pair (`185.143.233.132`/`185.143.234.132`). One edge, many domains.

**و۷-۲ — `www.aatilis.ir` is a redirect row in data, not a 301 at the Arvan edge.**
`AAT-M1` assigned `www` to the root and allowed either mechanism, with one constraint:
pick exactly one, because two indexable paths for one body of content is the SEO problem
Saeed cares about. I chose a `ShowcaseHostname.redirectToHostname String?` column.
*Reason:* و۷'s own rule ۴ says the mapping is data; an edge 301 moves it outside the repo
where no card owns it and no test sees it, and it never executes on `localhost` so the
behaviour would be untested until production. Also: each new customer wants their own
`www` — a row is an `INSERT`, an edge 301 is an ops ticket per customer.

**The showcase claims the `aatilis.ir` root ONLY — never the `*.aatilis.ir` wildcard.**
`aatilis-panel` puts its customers' WordPress sites on that wildcard
(`prisma/aatilis/schema.prisma:144`, `docker-compose.prod.yml:354`). Cards ۴ and ۱۰ carry
a **write-layer guard** rejecting any hostname suffixed `.{NEXT_PUBLIC_PANEL_BASE_DOMAIN}`:
rule ۱ never *matches* a wildcard, but nothing stops an operator *recording* one.
`AAT-M1` reviewed this guard and endorsed its shape.

**The root IS a managed `Site` row in `aatilis-panel`** — measured by `AAT-M1` on dev:
`aaPanelSiteName='aatilis.ir'`, `subdomain='aatilis-ir'`, `domain` **empty**, status
`ACTIVE` (recorded in `docs/aatilis-panel/tasks/consolidation/ROLLBACK.md`, `724e4501`).
"The root is free" survives as a *routing* statement — the panel does not serve it — but
"nobody knows the root" was false. ⇒ **Moving the root is a change inside `AAT-M1`'s panel,
not only DNS**, so Saeed's approval step routes through them too. Applied to card ۱۳.

**Export, not delete — and deletion is behind a gate.** Brief §۹ records Saeed's 🟢 that
the 70+ industry SEO pages are deleted with `410 Gone`. A 🟢 constraint relayed via
`AAT-M1` says extraction means export and nothing here may delete WordPress content. I
kept both by **sequencing**: card ۱ exports only, and deletion/410 sits behind the same
"build it → show Saeed an openable URL → explicit yes" gate as the root move. His decision
was not dropped; it was put behind his own confirmation. 🔴 **If the correct reading of §۹
is that deletion is already approved and needs no gate, this reverts** — it is a decision,
not a finding. Saeed was told and has not answered.

**Two cutovers are Saeed's decisions, not cards** (🟢): moving the `aatilis.ir` root off
WordPress, and moving WordPress to `/blog`. Card ۱۳ documents and flips nothing.

**No fabricated corporate facts** (🟢 via `AAT-M1`/`CORE-M4`): no invented customer names,
numbers or certifications in page content or sample data. A visible blank is correct.

**`apps/onboarding-uzify` is NOT the copy reference**, despite root `AGENTS.md` presenting
it as this repo's public-SEO reference. Decided on evidence, not on the §۰ history:
`ledger.sh best seo-public-pages` ranks it **L1, last** of three holders of that very slug
(`shaback` L2, `vakil-yar` L2), and its `app/` is five files with no database, no
per-entity resolution, no form submission and no auth — all four things every card needs.
Reference is `apps/vakil-yar` + `vendor/metronic/metronic-tailwind-nextjs-landings/saas/`.

**Agent assignment is deliberate and is argued per card in `PACK.md`.** Two worth not
second-guessing: cards ۵ and ۶ are `impl-metronic` — ۶ copies the vendored Metronic
landing template (§۳ is absolute about that), and ۵ is a high-volume eyes-on pass over
three themes against a numeric contrast rule, not one decision.

**و۶ — public AI path rate limiting** (phase 2 by Saeed's 🟢, designed now so phase 1 does
not build a retrofit). Counter table keyed `([scopeKind, scopeKey, action, windowStart])`
with `scopeKind ∈ {CLIENT_IP, BROWSER_SESSION, WORKSPACE}`; `action` is a plain `String`
so phase 2 reuses the table with a new value and no migration. Thresholds are data, not
code (ت۲۴). Designed against the `ai-hub` gateway, never calling a model directly (ت۵).

## Open questions

| 🔴 | What would resolve it |
|---|---|
| **The actual page copy — the biggest one, and no card substitutes for it.** No company intro text exists anywhere in the repo, Saeed has supplied none, and brief §۹ says the brand axis *changed* (to AI and custom software; web design and SEO move to `uzify.ir`) — so even card ۱'s exported WordPress text is historical record, **not a template**. Cards ۳/۶/۱۰ render blanks and forbid filler by design | Saeed. Without it the showcase can be built but not shown |
| **ArvanCloud's real-client-IP header name.** Undocumented in this repo; `docs/onboarding-uzify/architecture/ARVANCLOUD_INTEGRATION.md` covers DNS only. و۶ makes it `SMART_ORG_CLIENT_IP_HEADER` and degrades safely when unset, but the per-IP cap is not real until it is set | One check against the origin |
| **Production confirmation of the root's `Site` row.** Measured on **dev** only; `AAT-M1` holds the production check and it precedes any real root step | `AAT-M1` |
| **E-Namad effect of moving the root** (brief و۵). Listed in card ۱۳, not researched. Not cardable | Saeed / ops |
| **Whether `Site.domain` should be filled during the root move.** The row has `aaPanelSiteName='aatilis.ir'` but `domain` empty, and the schema calls that field «دامنه واقعی پس از migration» — so by the panel's own vocabulary this site was never migrated. `@unique`, so filling it locks the domain. Raised with `AAT-M1`; theirs, not ours | `AAT-M1` |
| **Does card ۱ have the access it needs at all?** The origin host and the WordPress disk path are both genuinely unverified (`193.151.145.132` was a scout guess about `mail.aatilis.ir`, and `CORE-M4` called it unverified). The card makes "write `BLOCKED.md`, report, stop" an explicitly **successful** outcome | Running card ۱ |

## Traps found this session

**An account-level rate limit killed three workers mid-flight, and retrying made it
worse.** HTTP 429 "session limit"; the reset moved **4:20am → 4:50am Tehran** as I
retried. Two died ~90% finished. The lesson that generalises: when a worker dies on 429,
**check the repo for what it committed before deciding anything** — phase-0 card ۳ had
already committed and looked identical to "lost", and the architect, on resume, produced
all four deliverables. Also: tell resumed workers to **commit each deliverable as it
finishes** rather than holding one commit at the end, so a second kill is recoverable from
disk.

🟡 **The limit is probably not blanket — try again before concluding anything.** Manager
`AAT-M1`, same night, same machine: two `impl-*` cards completed on **Sonnet**, and their
architect wrote a full 14-card pack on Sonnet *after* its Opus run was killed. Weigh that
against my own evidence, which is less clean: my three deaths were on
`claude-sonnet-4-6`, `claude-opus-5` and `claude-sonnet-5` — so **Sonnet died for me too**,
and the difference may be timing rather than model. Read it as "retry, and consider Sonnet
for cards whose inputs are already measured and whose decisions are already made", not as
"Sonnet is exempt".

**A worker killed mid-edit leaves a commit that passes scope review but is behaviourally
incomplete.** Phase-0 card ۳'s commit contains exactly its two owned files — a clean
`git show --stat` — while the `dotenv` import it was adding is absent. Scope-checking a
commit does not tell you the card is finished. Marking it ✅ would have handed card ۵ a
false green.

**`ledger.sh claim` allocated `SMO-M2`, not SMO-M1, because the session title was set
first.** `claim` saw a "running but unclaimed" SMO-M1 — me — and skipped the code. I
adopted SMO-M2 rather than rewriting an append-only ledger other live sessions write to.
**Already fixed by the ops session independently** (`73e82d40 fix(ops): claim must not
count the calling session as its own collision`), so nothing is owed here.

**The report's recipient can disappear mid-session.** `CORE-M4` was live when I started
and gone by the time the pack was ready — the peer list dropped 12 → 4 sessions with every
ref changed. The report went into `docs/smart-org/NOTES.md` (`d5a395e4`) instead, which
`INDEX.md` designates for exactly this. **Write the report where it lands, not only into a
message.**

**A single-file pack costs ~6.5× on this app specifically.** `docs/smart-org/tasks/phase-0/PACK.md`
is 632 lines and every worker reads all of it for one card — the measured figure in
`IMPLEMENTATION_MANAGEMENT.md` §۴-۰ is from this very pack. Mitigation without touching
another phase's pack: dispatch with explicit line ranges (`sed -n '149,181p'`). This
pack is one-file-per-card and does not have the problem.

**Editing a status row by card number hits the wrong row.** Both my pack edits used
assert-exactly-one-match anchors on unique strings. Worth keeping.

⚠️ **Two traps above are reusable beyond this phase and are NOT yet in
`docs/core/playbook/PITFALLS.md`** — the "429 killed a worker: check what it committed
before concluding anything" rule, and "a mid-edit kill leaves a scope-clean but
behaviourally incomplete commit". I did not add them because `PITFALLS.md` has
**uncommitted modifications from another live session** right now and editing it would
collide. **Successor: add them once that file is clean.**
> `AAT-M1` has separately relayed the rate-limit finding to `CORE-M4` as `PITFALLS.md`
> material, with the sharp version of why it belongs there: **the protocol covers a
> worker's turn limit but says nothing about an account rate limit, and the two demand
> opposite reactions** — a turn limit means resume, a rate limit means stop dispatching.
> Check whether it landed before writing it yourself, so it is not written twice.

## Tools and scripts created or changed this session

None. No `scripts/ops/` or `docs/core/ops/` file was created or modified by this session —
the ops changes in the log (`73e82d40`, `78cd8644`, `a478e2d4`, `a103ce84`) belong to the
infrastructure sessions, not to me.

## Do this first

1. **Dispatch phase-0 card ۵ (`impl-build`) — the app skeleton.** It unblocks 9 of 13
   cards and nothing else in this module can proceed without it. Read
   `docs/smart-org/tasks/phase-0/PACK.md` lines **1–61** (shared header) and **221–268**
   (the card) and dispatch with those ranges, not the whole file. Give the worker: the
   seed credentials `09120000001` / `atlas1234`, the transferred ownership of the two
   `seed*.ts` files for the `dotenv` fix, and port **3019** (measured free today against
   every host port in `docker-compose.dev.yml`: 3002–3009, 3011, 3913, 4010, 4020, 5432,
   8090, 9000, 9011). Its acceptance test is three-part and part ۳ is a **real browser
   login** — "typecheck is clean" is not done.
2. **Re-dispatch landing card ۱ (`impl-build`)** — clean, nothing on disk. It runs in
   parallel with card ۵ (no shared path) and is the only irreversibility-removing step.
   Re-state in the prompt: export only, read-only on a live production host, and
   `BLOCKED.md` + stop is a success.
   *On both ۱ and ۵:* if a worker dies on a 429, **check the repo before re-dispatching** —
   and tell every worker to commit each deliverable as it finishes rather than holding one
   commit for the end. See the 🟡 note in Traps on which model to reach for.
3. **Then landing card ۲** (schema). Only one card at a time may run `pnpm install` or
   the Prisma CLI on this host — `pgrep -af 'pnpm install'` first (phase-0 `PACK.md` line
   ۵۰ records two concurrent installs corrupting a generated client).
4. **Ask Saeed for the page copy** (first row of Open questions) and for a ruling on
   whether the §۹ deletion needs the approval gate I put in front of it. Both are blocking
   for later waves and neither is cardable.
5. Before any host `pnpm`: confirm the `nexus` container is up — it is not in
   `docker-compose.dev.yml`, nothing auto-starts it, and without it `pnpm install` stalls
   silently. It was up at handoff.
