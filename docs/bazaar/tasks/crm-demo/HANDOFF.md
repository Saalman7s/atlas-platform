# HANDOFF — bazaar CRM demo shell → its own manager `CRM-M1`

> Written by `BZR-M16` (bazaar phase-17 manager) on 1405/07/25 (2026-10-17), at technician ۰۴
> Mr. Erfanian's request: «ساخت دموی crm را کلاً به سشن دیگری جدا از بازار تبدیل کن».
> From here on the CRM demo is **only** `CRM-M1`'s. `BZR-M16` keeps phase 17 and does not touch this pack.
> English by policy; Mr. Erfanian gets his reports in Persian.

## Where you work

- Worktree: `/home/tech01/projects/atlas-platform/.claude/worktrees/crm-demo`, branch **`bazaar/crm-demo`**.
  It branched from `bazaar/bzr-m16-phase17` at `c33ce9dd`, so it also contains phase-17
  commits; that is expected — do not revert them, do not touch `apps/bazaar/lib/**`, `app/api/**`,
  `packages/core/database/**`, `docs/bazaar/tasks/phase-17/**` (BZR-M16's, live in the sibling worktree `bzr-m16`).
- `node_modules` is installed. `pnpm install` re-adds `services/claude-runner: {}` to `pnpm-lock.yaml` —
  not ours; `git checkout -- pnpm-lock.yaml`. Mr. Erfanian will decide about it later; never commit it.
- Ledger code `CRM-M1` is already claimed for you on this branch (`docs/core/ops/ledger/sessions.jsonl`,
  new prefix row `crm CRM` in `apps.tsv`) — **do not claim again**. `add-session` only at your end.
- Plain `git commit` (identity is set). Do not push without Mr. Erfanian's go-ahead
  (review flow when he says so: push the branch to `fork`, PR to `atlas-programming/atlas-platform` `main`).

## State

- Pack: [`PACK.md`](./PACK.md) (hard limits, ownership, and the **card-۰۱ findings** section — read it).
- Card ۰۱ ✅ `a8f9ec53` + `8fadb306`: `/customers` list, 25 customers / 181 invoices, all derived.
- Card ۰۲ ⏸ — an `impl-metronic` worker died on an API session limit mid-card. Its partial files are
  **on disk, uncommitted**, in this worktree:
  `customers/[id]/components/customer-header.tsx` (98 lines), `components/customer-overview-tab.tsx` (225),
  `lib/statement.ts` (208, the running-balance builder). No `page.tsx`, no history/account tabs yet.
  Dispatch a fresh `impl-metronic` on `cards/02.md`, tell it these files exist and are its to keep or rewrite.
- Card ۰۳ ⬜ — `impl-verify` browser walk. Needs `atlas-dc up -d db redis` + a native dev server on a free port.

## Deadline and open question

- ✅ **Answered 1405/07/25 by Mr. Erfanian (to CRM-M1):** «منظورم از آماده استفاده همان داده نمایشی جهت جلسه پرزنت مشتری بود» — the demo shell with sample data, for a customer presentation meeting. Real records (phase ۸) are not in scope.
- 🔀 **Direction set 1405/07/25 by Mr. Erfanian:** «تصمیم بر این شده که در نهایت crm قابلیت اتصال و کار با بازار را داشته باشد ولی بصورت جدا هم قابل استفاده باشد بنابراین ادغام با بازار فعلا منتفی است». So: no PR of this branch into `main` for now; the demo must stay viewable repeatedly. ⚠️ A standalone CRM app collides with the AGENTS.md rule «New customer-facing surfaces become tenants of an existing app» (Saeed, 1405/07/18) — needs Saeed's/PMO confirmation and the `docs/core/playbook/NEW_APP.md` process before any card. Out of CRM-M1's demo-shell domain.

- 🔴 **Usable by 1405/07/28 (2026-10-20)**, Mr. Erfanian's top priority.
- ❓ Asked, not yet answered: does «آماده‌ی استفاده» mean a convincing demo (this pack), or real customer
  records? Real records = ROADMAP phase ۸ and needs a privacy decision (national ID, OCR, card images are
  forbidden until then). Ask him again in your first message; until he answers, finish the demo shell.

## Traps

- `vendor/metronic/` does not exist on this station — copy from bazaar's own Metronic-derived pages.
- Acceptance greps match comments too; phrase "no national ID" comments without the forbidden words.
- API session limits kill workers mid-card (twice on 1405/07/23). After any worker failure, check
  `git status` for orphaned files before redispatching.
