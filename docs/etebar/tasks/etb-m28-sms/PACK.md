# etebar / ETB-M28 — panel SMS settings + bulk campaigns
design: ./DESIGN_SUMMARY.md (fa, decisions) · reference feature: docs/mizban/features/EVENT_REPORT_SURVEY_SMS.md
copy reference for this phase: **apps/mizban** for SMS shape (settings form, validations, service), **apps/etebar** for everything UI/API-shaped (promotions = list/table/filters/detail, credits-table = selectable DataGrid, identity-batch = chunked long job).
parallel sessions: 2. Commit prefix: `feat(etebar):` unless a card says otherwise.

> 🔴 **`vendor/metronic/` does not exist in this clone** (gitignored, never checked out). No card may name a
> `vendor/metronic/...` path as a `copy:` source. Every UI card copies from an **already-Metronic-derived
> etebar page** named in its `copy:` line. That is why no card is assigned `impl-metronic`.
>
> 🔴 **`sendVerify` in `@atlas/sms` ignores `devMode`** (`packages/core/sms/src/providers/sms-ir.ts:89`,
> `melipayamak.ts:104` — only `sendOTP`/`sendBulk` short-circuit). Every existing etebar SMS uses
> `sendVerify`, so dev already hits the real API when a key is set. Card 02 fixes this **before** any
> campaign code exists; nothing in waves 4+ is safe to test until it lands.
>
> 🔴 **Backward compatibility is a release gate.** OTP, registration approve/reject, share paid/approved and
> the shareholder reminder must keep working with **only** env vars set and an empty `SmsSetting` row.
> `apps/etebar/lib/shares/purchase-sms.spec.ts` already exists and must stay green (card 04).
>
> ⏳ **Four business questions are unanswered** (DESIGN_SUMMARY §۷). Cards 01, 06 and 07 carry a
> `pending:` line each. Implement the recommended default, leave the `TODO(ETB-M28-Qn)` comment the card
> names, and do not remove it — the answer may change the behaviour.

## Ownership table — the only place status lives

| # | title | owned paths | agent | status | commit |
|---|---|---|---|---|---|
| [01](./cards/01.md) | Schema + idempotent migration (SmsSetting, SmsCampaign, SmsCampaignRecipient, optOut) | `packages/core/database/prisma/etebar/schema.prisma` · `packages/core/database/prisma/etebar/migrations/20261125120000_add_sms_settings_campaigns/**` · `apps/etebar/prisma/schema.prisma` | impl-build | ✅ | f1b35d12 |
| [02](./cards/02.md) | `devMode` guard for `sendVerify` + `ETEBAR_SMS_ENC_KEY` plumbing | `packages/core/sms/src/providers/sms-ir.ts` · `packages/core/sms/src/providers/melipayamak.ts` · `.env.example` · `.env.development.example` · `.env.production.example` · `docker-compose.prod.yml` · `docker-compose.etebar-onprem.yml` | impl-build | ✅ | 22496239 |
| [03](./cards/03.md) | Secret crypto + purpose constants + zod + config resolution order | `apps/etebar/lib/sms/crypto.ts` · `apps/etebar/lib/sms/settings.ts` · `apps/etebar/lib/sms/resolve.ts` · `apps/etebar/lib/sms/resolve.spec.ts` · `apps/etebar/lib/constants/sms.ts` · `apps/etebar/lib/validations/sms.ts` | impl-build | ✅ | 8419856d |
| [04](./cards/04.md) | Settings API + test-send + legacy sender refactor onto the resolver | `apps/etebar/app/api/settings/sms/route.ts` · `apps/etebar/app/api/sms/test/route.ts` · `apps/etebar/lib/sms.ts` · `apps/etebar/lib/sms-config.ts` · `apps/etebar/lib/registration/approval-sms.ts` · `apps/etebar/lib/shares/purchase-sms.ts` · `apps/etebar/lib/shares/purchase-sms.spec.ts` · `apps/etebar/lib/shares/remind-sms.ts` · `apps/etebar/app/api/shares/needs-correction/route.ts` | impl-build | ✅ | f1983c31 + afd0e0b6 |
| [05](./cards/05.md) | SMS settings tab in the panel (admin only, masked key) | `apps/etebar/app/dashboard/settings/_components/sms-settings-form.tsx` · `apps/etebar/app/dashboard/settings/_components/settings-tabs.tsx` · `apps/etebar/hooks/use-sms-settings.ts` | impl-feature | ✅ | b8313c7b |
| [06](./cards/06.md) | Recipient resolution + chunked send engine + campaign API | `apps/etebar/lib/sms/recipients.ts` · `apps/etebar/lib/sms/recipients.spec.ts` · `apps/etebar/lib/sms/campaign.ts` · `apps/etebar/app/api/sms/campaigns/route.ts` · `apps/etebar/app/api/sms/campaigns/[id]/route.ts` · `apps/etebar/app/api/sms/campaigns/[id]/next/route.ts` · `apps/etebar/app/api/sms/recipients/preview/route.ts` | impl-build | ✅ | 5cef2a46 |
| [07](./cards/07.md) | Campaign pages — list, new (picker + progress), detail (per-recipient log) | `apps/etebar/app/dashboard/sms/**` · `apps/etebar/hooks/use-sms-campaigns.ts` | impl-feature | ✅ | ec9c6a62 |
| [08](./cards/08.md) | Sidebar entry + docs index row | `apps/etebar/config/menu.ts` · `docs/etebar/INDEX.md` | impl-chore | ✅ | 813a12b1 |
| [09](./cards/09.md) | One integrated browser test for the whole phase | `docs/etebar/tasks/etb-m28-sms/BROWSER_NOTEBOOK.md` · `apps/etebar/scripts/sms/check.mjs` | impl-tester | ⬜ | |

## Waves

| wave | cards | parallel-safe? |
|---|---|---|
| 1 | 01, 02 | ✅ disjoint (prisma/ vs packages/core/sms + root env/compose) |
| 2 | 03 | single — needs the generated client from 01 |
| 3 | 04 | single — needs 03's resolver; touches 5 live senders |
| 4 | 05, 06 | ✅ disjoint (`settings/_components/` + `hooks/use-sms-settings.ts` vs `lib/sms/{recipients,campaign}` + `app/api/sms/**`) |
| 5 | 07, 08 | ✅ disjoint (`app/dashboard/sms/**` + `hooks/use-sms-campaigns.ts` vs `config/menu.ts` + docs) |
| 6 | 09 | single — after wave 5 is merged |

**Note on `apps/etebar/lib/sms/`**: card 03 owns `crypto.ts`, `settings.ts`, `resolve.ts`, `resolve.spec.ts` in
that directory; card 06 owns `recipients.ts`, `recipients.spec.ts`, `campaign.ts` in the same directory. Ownership is
**per file**, not per directory, and the two cards never run in the same wave. `apps/etebar/lib/sms.ts` (the
existing OTP file) is card 04's, not card 03's — the names are one character apart, do not confuse them.

## Phase-wide contract (applies to every card — not repeated inside them)

- Roles: everything in this phase is `SUPER_ADMIN` + `ADMIN` only, via `requireRole` / `FINANCE_ADMIN_ROLES`
  from `apps/etebar/lib/authz/roles.ts`. ⏳ Q2 may widen this.
- The decrypted API key never leaves the server: no API response field, no `console.log`, no error message,
  no React prop. Responses carry `apiKeySet: boolean` and `apiKeyMasked: string` only.
- No real mobile numbers, API keys or template ids in any file, test, fixture or commit message.
  Test numbers use the `0912xxxxxxx`-shaped placeholders already used in `apps/mizban/app/api/sms/test/route.ts`.
- Jalali dates via `@atlas/persian-date` (`toJalali`, `toJalaliDateTime`); RTL spacing `ps-*`/`me-*`, never `pl-*`/`mr-*`.
- UI imports from `@atlas/ui` (per `docs/core/AGENT_TEMPLATE.md` rule 5 — the older
  `@/components/ui/` advice in `ETEBAR_CONVENTIONS.md` is the stale side of that documented contradiction).
- Typecheck gate for every card that touches `apps/etebar`: `cd apps/etebar && npx tsc --noEmit` → 0 errors.
- No worker starts `next dev`, a browser, or a real send. Card 09 is the only live flow in this phase.
