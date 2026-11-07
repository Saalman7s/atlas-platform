# PACK — bazaar / phase 21 — fixed assets and depreciation

> spec: [`docs/bazaar/features/fixed-assets.md`](../../features/fixed-assets.md). Cite its sections as `spec §<n>`. Its §۸ holds the eight open questions **with a decided default each** — no card is blocked on an answer.
> upstream spec this phase changes the behaviour of: [`purchasing-costing-and-investors.md`](../../features/purchasing-costing-and-investors.md) §۸-۴, and [`tasks/phase-17/PACK.md`](../phase-17/PACK.md) decisions ق۱ · ق۳ · ق۱۰ · ق۱۲ · ق۱۴ (read the one your card cites, not all).
> phase status: **only** in [`ROADMAP.md`](../../ROADMAP.md) row ۲۱. **Card** status: only the ownership table below.
> **Copy reference is `apps/bazaar` itself** — this is net-new domain logic with a very close in-app analogue (phase 17 step 5). `ledger.sh best` has no row for `fixed-assets`/`depreciation`.
> Commit prefix: `feat(bazaar):` unless a card says otherwise. Written by the architect session for `BZR-M19`, 1405/07/27.

## The one thing every card must not get wrong

🔴 **Depreciation reaches `netProfit` as a `PERIOD_COST` `ExpenseDoc`, not as a new term in `computePeriodPL`.** `AccountingPeriod.depreciationExpense` is a **display breakout of `periodExpenses`**, never a second subtraction. Reason and the four things this inherits for free: spec §۵-۲, §۵-۴. This sentence is about **depreciation** and is still binding on every card.

> **Amended 1405/07/28 by ۰۴'s answer to س۲ — see ق۱۰.** The second half of this box used to read "`apps/bazaar/lib/periods/period-pl.ts` is owned by no card in this pack and is not edited". That is now true of every card **except card [20](./cards/20.md)**, which owns it, and whose edit adds a *non-operating* term — never a depreciation one.

## Execution environment — read before writing any test command

- **Postgres is reachable on this station** at `localhost:15432` (`atlas-postgres-dev`, user/pass `atlas`/`atlas`), unlike when phase 17 started. `prisma migrate dev` still must **not** be used for the schema card — hand-write `migration.sql` (card 01) so the SQL shape stays reviewable, then `migrate deploy` onto a scratch DB and prove `migrate diff` is empty.
- Builder cards are accepted by `vitest` over pure logic in `apps/bazaar/lib/**` plus `tsc --noEmit`. Live flows are cards 15–18 (`impl-verify`), on the fixture of card 14.
- `cd apps/bazaar && npx vitest run lib/<dir>` · `cd apps/bazaar && npx tsc --noEmit`.
- 🔴 **`tsc --noEmit` carries one pre-existing error** — `lib/sponsor/import-roster.ts:21`, missing `@atlas/excel-import` types (phase 17 RETRO finding 5, still open). It is **not yours**. `pass:` conditions in this pack say "no new errors beyond that one"; do not fix it and do not argue about it.
- **Start the `nexus` container before any host `pnpm` run** — the repo `.npmrc` points at it and nothing auto-starts it. `npx vitest`/`npx tsc` against the existing `node_modules` do not need it.
- Verify app port for this phase is **4106** (`4105` is still serving the phase-17 verify fixture; `4101` is also taken; measured with `ss -ltn`, and neither appears in `docker-compose.dev.yml`).

## Ownership table — the only place card status lives

| card | owned paths (exclusive, file-level) | agent | wave | status | commit |
|---|---|---|---|---|---|
| [01](./cards/01.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261019000000_phase21_fixed_assets/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱ | ✅ | `3233030e` |
| [02](./cards/02.md) | `apps/bazaar/lib/assets/depreciation-schedule.ts` + `.test.ts` | `impl-build` | ۲ | ✅ | `791cb229` + fix `0aede172` |
| [03](./cards/03.md) | `apps/bazaar/lib/assets/period-depreciation.ts` + `.test.ts` | `impl-build` | ۲ | ✅ | `83dc3911` |
| [04](./cards/04.md) | `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/api/settings/route.ts` · `apps/bazaar/app/(protected)/settings/page.tsx` · `apps/bazaar/app/(protected)/settings/hooks/use-store-settings-form.ts` · `apps/bazaar/components/layouts/layout-14/components/sidebar-primary-menu.tsx` · `apps/bazaar/config/menu.ts` | `impl-chore` | ۲ | ✅ | `8a0e884a` |
| [05](./cards/05.md) | `apps/bazaar/lib/assets/run-depreciation.ts` · `apps/bazaar/lib/assets/system-expense-category.ts` · `apps/bazaar/app/api/assets/depreciation/route.ts` | `impl-build` | ۳ | ✅ | `20a67a92` |
| [06](./cards/06.md) | `apps/bazaar/app/api/assets/route.ts` · `apps/bazaar/app/api/assets/[id]/route.ts` · `apps/bazaar/app/api/asset-groups/route.ts` · `apps/bazaar/app/api/asset-groups/[id]/route.ts` | `impl-feature` | ۳ | ✅ | `f3451cff` |
| [07](./cards/07.md) | `apps/bazaar/lib/assets/dispose-asset.ts` + `.test.ts` · `apps/bazaar/app/api/assets/[id]/dispose/route.ts` | `impl-build` | ۳ | ✅ | `c18634c0` + `7c833280` |
| [08](./cards/08.md) | `apps/bazaar/app/api/expenses/[id]/route.ts` · `apps/bazaar/app/api/expense-categories/[id]/route.ts` | `impl-feature` | ۳ | ✅ | `ef5e2bd5` |
| [09](./cards/09.md) | `apps/bazaar/lib/periods/collect-period-inputs.ts` · `apps/bazaar/lib/periods/close-period.ts` · `apps/bazaar/app/api/reports/period/route.ts` | `impl-build` | ۴ | ✅ | `a701030c` |
| [10](./cards/10.md) | `apps/bazaar/app/(protected)/assets/page.tsx` · `.../assets/types.ts` · `.../assets/hooks/**` · `.../assets/components/**` | `impl-feature` | ۴ | ✅ | `b6cf1e26` + fix `d0d1191c` |
| [11](./cards/11.md) | `apps/bazaar/app/(protected)/assets/[id]/**` | `impl-feature` | ۵ | ✅ (files landed in manager commit by mistake) | `033b12d5` |
| [11b](./cards/11b.md) | `apps/bazaar/app/api/assets/[id]/route.ts` · `.../assets/types.ts` · `.../assets/[id]/**` | `impl-feature` | ۵ | ✅ | `6d0061e1` |
| [12](./cards/12.md) | `apps/bazaar/app/(protected)/assets/depreciation/**` | `impl-feature` | ۵ | ✅ | `bc6725e3` |
| [13](./cards/13.md) | `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `apps/bazaar/app/(protected)/periods/[id]/components/close-period-panel.tsx` | `impl-build` | ۵ | ✅ (+3 unowned call sites, justified) | `9ce01370` |
| [14](./cards/14.md) | `packages/core/database/prisma/bazaar/scripts/phase21-verify-fixture.ts` · `docs/bazaar/tasks/phase-21/VERIFY_ENV.md` · `apps/bazaar/.env.local` (uncommitted) | `impl-build` | ۶ | ✅ | `82a48c73` + `975d31de` |
| [15](./cards/15.md) | — (verification only) | `impl-verify` | ۷ | ✅ 5/5 (row ۵ cost-lock: precondition absent until 16) | — |
| [16](./cards/16.md) | — (verification only) | `impl-verify` | ۷ | ✅ 5/5 + cost-lock 409 | — |
| [17](./cards/17.md) | — (verification only) | `impl-verify` | ۸ | ✅ 5/5 (A closed COVERED Σ 5,249,999, net −5,442,864; C blocked OPEN; B closed NO_ASSET_REGISTER) | — |
| [18](./cards/18.md) | — (verification only) | `impl-verify` | ۸ | ✅ 5/5 (reopen×2 + re-close identical −5,442,864; month ۷ did not leak; disposal loss 3,666,668 / gain 3,000,000 not in P&L. Row ۱ closed-period 409 proven by API only — UI alert unreachable by click) | — |
| [19](./cards/19.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261020000000_phase21_non_operating_disposal/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۹ | ✅ (Prisma 7.8 `migrate diff` flags: `--from-config-datasource --to-schema`, the card's old flags are removed) | `8c9ca435` |
| [20](./cards/20.md) | `apps/bazaar/lib/periods/period-pl.ts` + `.test.ts` · `apps/bazaar/lib/periods/collect-period-inputs.ts` · `apps/bazaar/lib/periods/close-period.ts` · `apps/bazaar/app/api/reports/period/route.ts` | `impl-build` | ۱۰ | ✅ (+ audit fix: `-0` when no loss, guarded in `computePeriodPL`) | `47b6cd3d` + `4a2e73a9` |
| [21](./cards/21.md) | `apps/bazaar/lib/assets/dispose-asset.ts` + `.test.ts` · `apps/bazaar/app/api/assets/[id]/dispose/route.ts` | `impl-build` | ۱۰ | ✅ | `c769cc7d` |
| [22](./cards/22.md) | `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `apps/bazaar/app/(protected)/periods/types.ts` · `apps/bazaar/app/(protected)/assets/[id]/components/asset-detail.tsx` | `impl-build` | ۱۱ | ✅ | `01603f97` |
| [23](./cards/23.md) | — (verification only) | `impl-verify` | ۱۲ | ✅ 5/5 (migration applied to verify DB, 4106 restarted; A ف۳ live: −1,958,333 + 3,000,000 − 3,666,668 = −2,625,001 «زیان خالص دوره»; org C `FA21C-001` disposed in مهر, gain 1,000,000. Found stale `disposal-sheet.tsx` caption → folded into 24) | — |
| [24](./cards/24.md) | `apps/bazaar/lib/periods/collect-period-inputs.ts` · `apps/bazaar/lib/periods/close-period.ts` · the close API route + its client hook · `apps/bazaar/app/(protected)/periods/[id]/components/close-period-panel.tsx` · `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `apps/bazaar/app/(protected)/assets/[id]/components/disposal-sheet.tsx` · tests beside touched `lib/` files | `impl-build` | ۱۳ | ✅ (route `app/api/periods/[id]/close/route.ts`, hook `periods/[id]/hooks/use-period-detail.ts`; also fixed the stale loss caption; ack resets when the warning's months change) | `9ea27507` |
| [25](./cards/25.md) | — (verification only) | `impl-verify` | ۱۴ | ✅ 5/5 (C ف۲ closed with ack: PARTIAL, depr 166,667, net −61,667; close without ack → 422; PARTIAL caveat shown; A unchanged) | — |
| [26](./cards/26.md) | `docs/bazaar/features/data/article-149/table.csv` · `docs/bazaar/features/data/article-149/SOURCE.md` | `impl-build` | ۱۵ | ✅ 170 rows / 25 groups, regulation.tax.gov.ir circular 200/95/78 (table of ماده ۱۴۹ اصلاحی 1394/04/31, effective 1395/01/01); no decimal rates or years; 18 rows carry a `note` (non-schedule rules, STRAIGHT_LINE placeholder, see SOURCE.md) | `c0b9d88b` (WIP) + `27189568` |
| [27](./cards/27.md) | — (verification only: transcription vs official source) | `impl-verify` ×2 (groups 1–12 · 13–25, parallel) | ۱۶ | ✅ 170/170 matched at 300dpi, 0 missing, all 9 interpretations agreed; 27a re-downloaded both PDFs, sha256 identical; status «معتبر (دائمی)»; the two group-20/21 amendments found are older and نامعتبر. Nit: SOURCE.md's "after 1395/11/04" framing is loose for one quoted title | — |
| [28](./cards/28.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261021000000_phase21_article149_table/**` · `packages/core/database/prisma/bazaar/scripts/article149-to-sql.ts` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱۷ | ✅ audit clean; 170 rows, 13 placeholders seeded NULL (SOURCE.md prose says "ten", its own list is 13), no rowNo collisions; `onDelete: Restrict` explicit | `60ac60d7` |
| [29](./cards/29.md) | `apps/bazaar/app/api/tax-depreciation-rates/route.ts` · `apps/bazaar/app/api/asset-groups/route.ts` · `.../asset-groups/[id]/route.ts` · `apps/bazaar/app/(protected)/assets/components/asset-group-sheet.tsx` · `.../assets/hooks/use-asset-groups.ts` · `.../assets/hooks/use-tax-depreciation-rates.ts` · `.../assets/types.ts` | `impl-feature` | ۱۸ | ✅ audit clean; Popover+Command (journal-line-grid pattern). curl rows left to 30. ⚠️ worker applied migrations 28+31 to `bazaar_phase21_verify` (outside its card) | `4baae034` |
| [30](./cards/30.md) | — (verification only) | `impl-verify` | ۱۹ | ✅ 5/5 (170 rows; group 7 ب-1-1 fills نزولی 15%; override 22 kept with taxRateId; placeholder fills nothing; GET 170 / 401 / POST 405 / bogus id 400). 🔴 Found: a placeholder row leaves the form **unsaveable** (required method field empty), a business question for ۰۴. Groups left in org A: «تست بازبینی کارت ۳۰ — فرودگاهی», «… — نرخ دستی». :4106 restarted, log in job `780025b6` tmp | — |
| [31](./cards/31.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261021000001_phase21_depreciation_approval/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۲۰ | ✅ audit clean; md5 guard over (netProfit, operatingProfit) before/after | `9975106b` |
| [32](./cards/32.md) | `apps/bazaar/app/api/periods/[id]/depreciation-approval/route.ts` · `apps/bazaar/app/api/periods/[id]/close/route.ts` · `apps/bazaar/lib/periods/close-period.ts` · `apps/bazaar/lib/periods/reopen-period.ts` · `apps/bazaar/lib/periods/collect-period-inputs.ts` · `apps/bazaar/app/api/reports/period/route.ts` · `apps/bazaar/app/(protected)/periods/types.ts` · period-detail payload route · tests beside touched `lib/` | `impl-build` | ۲۱ | ✅ audit clean; 79/79 vitest. Approval route takes the period advisory lock; close flag on non-COVERED → 422 (403 already by `requireAdmin` on close). Detail route = `api/periods/[id]/route.ts` (carries `depreciationApproval`). `preflight/route.ts` untouched: card 33 reads approval from `reports/period` + detail, not from preflight. `collect-period-inputs.ts` unchanged | `dceaee0d` |
| [33](./cards/33.md) | `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `.../periods/[id]/components/period-detail.tsx` · `.../periods/[id]/components/close-period-panel.tsx` · `.../periods/[id]/components/depreciation-approval.tsx` · the reopen dialog component · `.../periods/[id]/hooks/use-period-detail.ts` · `.../reports/period/components/period-report-client.tsx` | `impl-feature` | ۲۲ | ✅ `3907f3d4`, audited clean by BZR-M22 (7 files, all in paths; reopen dialog = `reopen-period-panel.tsx`; coverage read from the period row, not the report, so close/reopen panels are right before the P&L query resolves) | |
| [34](./cards/34.md) | — (verification only) | `impl-verify` | ۲۳ | ✅ 5/5 behaviour (3 resumes: 60-turn cap ×2, rate limit ×1). Row ۱: the card's precondition was wrong, not the app. A ف۳ is PARTIAL (one run, month 7, out of 7–9), so it correctly shows the PARTIAL caveat. Row ۴: org C has no SUPER_ADMIN, so the worker promoted `admin-c` temporarily and reverted it (DB-checked). It also created an A ف۳ `AccountingPeriod` row (`2fc43289…`, OPEN). End state: A ف۲ CLOSED COVERED **approved** −5,442,864 · B ف۲ untouched +120,000 · C ف۲ CLOSED PARTIAL (ack) −61,667. Log: `~/.claude/jobs/22b8f09b/tmp/card34-results.md` | — |
| [35](./cards/35.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261022000000_phase21_in_service_date/**` · `apps/bazaar/prisma/schema.prisma` · `apps/bazaar/lib/assets/run-depreciation.ts` · `apps/bazaar/app/api/assets/depreciation/route.ts` · `packages/core/database/prisma/bazaar/scripts/phase21-verify-fixture.ts` | `impl-build` | ۲۴ | ✅ `11c277dc`, audited clean by BZR-M22. Migration guards were proven on a scratch DB, which was then dropped. **The migration is NOT applied to `bazaar_phase21_verify` yet**, so card 42 must deploy it. The run loop also has a runtime NULL guard on top of the `where` | |
| [36](./cards/36.md) | `apps/bazaar/lib/assets/period-depreciation.ts` + `.test.ts` · `apps/bazaar/lib/periods/collect-period-inputs.ts` | `impl-build` | ۲۵ | ✅ `4c130bb2`, audited clean by BZR-M22. vitest 120/120. The new `PeriodInputs` fields are named `depreciationAssetCount` / `depreciationNoneSubject`, and card 43 must use these names. `monthIsExpected` walks the real `monthlyDepreciation` | |
| [37](./cards/37.md) | `apps/bazaar/app/api/assets/[id]/in-service/route.ts` (new) · `apps/bazaar/app/api/assets/[id]/route.ts` · `apps/bazaar/app/api/assets/route.ts` | `impl-feature` | ۲۵ | ✅ `b42f2e46`, audited clean by BZR-M22. 🔴 One gap was found at audit and handed to card 41, which re-owns `api/assets/route.ts`: a half-set start (only year or only month) passes the 422 check, because the missing half is filled from the acquisition month, and is then saved as half-NULL. That breaks the both-or-neither CHECK and returns a 500 | |
| [38](./cards/38.md) | `apps/bazaar/app/(protected)/assets/types.ts` · `.../assets/components/asset-form-sheet.tsx` · `.../assets/components/asset-list.tsx` · `.../assets/[id]/components/asset-detail.tsx` · `.../assets/[id]/components/in-service-sheet.tsx` (new) · `.../assets/[id]/hooks/use-asset-detail.ts` | `impl-feature` | ۲۶ | ✅ audited clean by BZR-M22. 38 = `c8ac3ceb` (in-service sheet names the closed-quarter months but still saves; badge in list + detail card view) · 39 = `895da4e4` (non-blocking warning alert with linked names) | |
| [39](./cards/39.md) | `apps/bazaar/app/(protected)/assets/depreciation/components/depreciation-run-page.tsx` · `.../assets/depreciation/hooks/use-depreciation.ts` | `impl-feature` | ۲۶ | ✅ audited clean by BZR-M22. 38 = `c8ac3ceb` (in-service sheet names the closed-quarter months but still saves; badge in list + detail card view) · 39 = `895da4e4` (non-blocking warning alert with linked names) | |
| [40](./cards/40.md) | `apps/bazaar/app/(protected)/assets/components/asset-group-sheet.tsx` | `impl-chore` | ۲۴ | ✅ `23c3b920`, audited clean by BZR-M22. Text: «این ردیف در جدول مادهٔ ۱۴۹ نرخ یا عمر مفید ندارد» / «روش استهلاک و عمر مفید/نرخ را خودتان انتخاب و پر کنید؛ ارجاع ردیف ثبت شده است» | |
| [41](./cards/41.md) | `apps/bazaar/app/api/assets/route.ts` · `apps/bazaar/app/(protected)/assets/components/asset-form-sheet.tsx` (both re-owned from 37/38) | `impl-feature` | ۲۷ | ✅ `663f4f12` + `1e42e7c3`, audited clean by BZR-M22. The half-set pair now returns 400, proven by curl. ⚠️ The worker **deployed card 35's migration to `bazaar_phase21_verify`**, regenerated the client and restarted :4106. It also created test assets through curl: one with prior 2,000,000 starting 1405/04, and one with prior 0 and NULL start | |
| [42](./cards/42.md) | — (verification only) | `impl-verify` | ۲۸ | ✅ 5/5 (2 resumes, 60-turn cap). Row ۲ has one gap: A مهر was already run (card 23) before the new asset existed, so the enabled «ثبت اجرا» was shown through the preview API instead of the button. Card 41's "two curl assets" do not match the DB: only one non-fixture asset (`123-456` «صندلی») exists. Left behind: org A asset `b938260e…` (in-service مرداد, no entries) · org C asset `07c869f5…` (in-service آبان, locked) + run `4ba3653c…` (C آبان 500,000) · org C group `293c4f89…` (Art.149 12/14). Log: `~/.claude/jobs/22b8f09b/tmp/card42-results.md` | — |
| [43](./cards/43.md) | `apps/bazaar/app/api/reports/period/route.ts` · `apps/bazaar/app/(protected)/periods/types.ts` · `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `.../periods/[id]/components/period-detail.tsx` · `.../reports/period/components/period-report-client.tsx` (last three re-owned from 22/33) | `impl-build` | ۲۷ | ✅ `0894e2e5`, audited clean by BZR-M22. The caveat renders on its own, above the five-branch chain, and coexists with «در انتظار تأیید» per OQ-7 = الف. The closed-snapshot branch published `false/0`, and **OQ-9** (۰۴: show it on closed periods too) moved that to card 45 | |
| [45](./cards/45.md) | schema ×2 · migration `20261023000000_phase21_none_subject_snapshot` · `lib/periods/close-period.ts` · `lib/periods/reopen-period.ts` · `api/reports/period/route.ts` (closed branch) | `impl-build` | ۲۸ | ✅ `3adcb876`, audited clean by BZR-M22. Migration applied to the verify DB; its md5 guard covers 5 columns. :4106 was restarted (log in BZR-M22's job tmp). A ف۲ keeps −5,442,864, COVERED and approved | |
| [44](./cards/44.md) | — (verification only) | `impl-verify` | ۲۹ | ✅ 4/4, plus row ۵ OQ-9 PASS (3 resumes). Row ۳: on the **live** ف۳ there is no `AccountingPeriod` row yet, so the «در انتظار تأیید» caveat shows but there is no approve button. After the close, both appear (OQ-7 = الف holds). Row ۵: close persisted `true/1`, and reopen reset it to `false/0`. B's ف۳ row was then deleted, so B again has only ف۲ (+120,000). Left behind: org B `featureFixedAssets = true` and asset `edafb80f…` (prior = cost = 10,000,000). The `admin-b` role was reverted. Log: `~/.claude/jobs/22b8f09b/tmp/card44-results.md` | — |

## Waves — what is parallel and why the next one waits

| wave | parallel cards | why the next wave waits |
|---|---|---|
| **۱** | 01 | everything needs the generated client (`FixedAsset`, `DepreciationRun`, `AccountingPeriod.depreciationCoverage`, `Organization.featureFixedAssets`) |
| **۲** | 02 · 03 · 04 | two disjoint pure-logic modules plus the flag wiring. None imports another |
| **۳** | 05 · 06 · 07 · 08 | 05 and 07 import card 02's schedule; 08 only needs card 01's `isSystem`/marker columns, not 05's writer |
| **۴** | 09 · 10 | 09 imports card 03's resolver; 10 needs card 06's routes and ships the `types.ts`/`hooks` that 11 and 12 consume |
| **۵** | 11 · 12 · 13 | 11/12 consume card 10's types; 13 needs the fields card 09 publishes |
| **۶** | 14 | fixture needs every writer committed |
| **۷** | 15 · 16 | register+schedule and the depreciation run. 16 leaves posted runs behind, which 17 needs |
| **۸** | 17 · 18 | the close/caveat run and the reopen/disposal run. **17 before 18** — 18 reopens the period 17 closed |
| **۹** | 19 | the س۲ addendum opens here: everything after it needs the three new `AccountingPeriod` columns in the generated client |
| **۱۰** | 20 · 21 | disjoint and neither imports the other: 20 is the P&L chain, 21 is the disposal writer. 20 is **one** card and not four because `PeriodInputs extends PeriodPLInput` — splitting it leaves `tsc` red between waves |
| **۱۱** | 22 | the UI needs the four keys card 20 publishes on all three report payloads |
| **۱۲** | 23 | live verification of the whole addendum, on the card-14 DB as cards 17–18 left it |
| ۱۳–۲۳ | 24 … 34 | not written up here — the ownership table's `wave` column and each card's own `wave:` line carry them |
| **۲۴** | 35 · 40 | 35 makes the two columns nullable — 36–39 all need the regenerated client. 40 shares no file and no payload with any of them (the Art.149 form), so it rides along |
| **۲۵** | 36 · 37 | coverage and the in-service route. Disjoint paths, neither imports the other; both need 35's client |
| **۲۶** | 38 · 39 | the asset screens need 37's two verbs, the run page needs 35's `notInService` payload. 39 keeps its payload types in its own hook so it does not touch 38's `types.ts` |
| **۲۷** | 41 · 43 | both need 36/37/38 landed; disjoint paths (41 = the create path and the form, 43 = the report payload chain and the caveat component). 41 is unblocked by **OQ-1 = ج**; 43 carries one bullet blocked on **OQ-7** and ships the rest |
| **۲۸** | 42 | live verification of the **asset** side, on the card-14 DB as card 34 left it. It deploys the card-35 migration onto `bazaar_phase21_verify` |
| **۲۹** | 44 | live verification of the **period** side (OQ-1/5/6 and the OQ-7 observation). Serial after 42 — same DB, same app on :4106 |

**The one file two cards come near:** `apps/bazaar/config/menu.ts`. Card **04** makes the single edit (`/assets` loses `comingSoon`, gains `feature: 'fixedAssets'`, and the depreciation row is added). Cards 10–12 touch no menu file.

**The one file no card owned, deliberately — until ق۱۰:** `apps/bazaar/lib/periods/period-pl.ts` is owned by card [20](./cards/20.md) and by nothing else. See the red box at the top.

## Decisions of this pack — what a worker would otherwise re-derive, wrongly

### ق۱ — a fixed asset is not inventory, and the proof is one required column

`PurchaseInvoiceItem.productId` is **required** (`schema.prisma:1053`) and confirming a purchase invoice writes an inbound `StockMove` per line. So registering a fridge as a purchase line would create a `Product`, put it in stock, and add its cost to that quarter's `purchasesValue` — one full pass through `cogs`, like a sack of flour. `FixedAsset` is therefore a standalone document whose `cost` never touches `purchasesValue`, `cogs` or any `StockMove`. spec §۲.

### ق۲ — but the money side must stay connected, or a stakeholder's contribution vanishes

`PaymentOut` gets a nullable `fixedAssetId` beside the existing `purchaseInvoiceId`/`expenseDocId` (`schema.prisma:1076-1079`). This is not for reporting: `app/api/payments-out/route.ts` already creates a `CapitalMove` of kind `CONTRIBUTION` for any payment carrying `paidByStakeholderId`. A fridge bought with an investor's money must weigh in phase 17's time-weighted capital. Without the column that contribution is unrecordable.

### ق۳ — one clock, and it is the one `PERIOD_COST` already uses

Period membership of a depreciation charge is `ExpenseDoc.occurredAt`, set to the **last instant of its Jalali month** (`jalaliMonthRange().endDate`). This is not a new rule — it is phase 17's ق۳ row for `periodExpenses`, unchanged. Do not introduce a second date column, and do not filter depreciation by `DepreciationRun.createdAt`: a run executed in Mehr for Shahrivar must land in Shahrivar's period.

### ق۴ — `jalaliMonthRange` already exists. Do not write a Jalali month helper

`apps/bazaar/lib/periods/jalali-quarter.ts:52` exports `jalaliMonthRange(jalaliYear, jalaliMonth): JalaliRange`, with tests (`jalali-quarter.test.ts`, 29 cases, stable under `TZ=UTC`, including the 1404/12/30 leap rollover). Every card that needs month boundaries imports it. A second implementation is how the leap-year bug comes back.

### ق۵ — the system-generated expense doc must be unforgeable *and* undeletable

Three separate holes, all closed by card 01's columns plus card 08:

1. a user deletes the depreciation `ExpenseDoc` (`app/api/expenses/[id]/route.ts` DELETE) ⟹ `periodExpenses` silently drops;
2. a user flips the «استهلاک دارایی ثابت» category's `stage` to `PACKAGING` ⟹ `expenseKindForStage` makes it `PRODUCT_COST` ⟹ the whole charge silently leaves `periodExpenses` and lands in landed cost instead. This is precisely the bug class the `ExpenseCategory.kind` comment at `schema.prisma:1152` exists to prevent;
3. a hand-made doc titled «استهلاک» gets counted as coverage ⟹ the caveat is removed on a number nobody computed. So coverage is keyed on `depreciationRunId: { not: null }`, never on a category name.

### ق۶ — no `JournalEntry`, no `PostingRule`, and this was measured

`grep -c "model PostingRule" packages/core/database/prisma/bazaar/schema.prisma` → **`0`**. Phase 24 was closed by Saeed at the end of step 3; step 4 (`PostingRule`) never got a pack. Building a posting engine for depreciation would be phase 24 step 4 under another name. So `DepreciationRun.entriesPostedAt DateTime?` is a **flag** — `null` means "no accounting voucher issued yet" — exactly the precedent of `AccountingPeriod.entriesReissueRequired` (`schema.prisma:1544-1548`). One nullable column, no engine. spec §۴.

### ق۷ — `PARTIAL` coverage blocks the close, and the close screen offers the fix

> 🔴 **Superseded by ۰۴'s answer to س۳ (1405/07/28):** a missing month does **not** block the close; it raises a warning the user must explicitly acknowledge before the close proceeds. The «run the missing months» action stays. The text below is the implemented (old) behaviour until the addendum card lands.

A period closed with half its depreciation posted freezes a wrong `netProfit` and distributes it. So a missing month is a preflight **blocker** (`DEPRECIATION_MONTHS_MISSING`), in the same `PreflightFinding[]` shape card 06 of phase 17 built — not a warning with an acknowledgement. To keep it from being a dead end, card 13 puts a "run the missing months" action next to the finding. spec §۵-۴ and open question س۳.

### ق۸ — reopen deletes the valuation snapshot but **not** the depreciation

`lib/periods/reopen-period.ts` deletes the `PERIOD_END` snapshot because it is derived from the close. Depreciation runs are derived from the **asset register**, not from the close, so they survive untouched, and a re-close recomputes `periodExpenses` from the same `ExpenseDoc` rows and lands on the same `netProfit`. Phase 17 card 13 row ۲۳ ("re-close of ف۲ left netProfit unchanged at 81,430") must still pass after this phase. The only way a re-close moves the number is a user running a missing month while the period is open — which is the whole point of reopening. spec §۵-۵.

### ق۹ — the caveat gate stays structural

Today `components/reports/period-pl-breakdown.tsx:96` renders «استهلاک لحاظ نشده» **unconditionally**, and phase 17's ق۱۰ says that unconditionality is the only reason three separate screens cannot forget it. Making it conditional reopens that guard. So: the coverage prop is **required with no default**, and if it is `undefined` at runtime the component renders the **phase 17 caveat**, not nothing. Card 13 owns this and its `pass:` greps the string is still in the file.

### ق۱۰ — سود و زیان واگذاری غیرعملیاتی‌اند و هر دو جزء `netProfit`‌اند (افزودهٔ ۱۴۰۵/۰۷/۲۸، کارت‌های ۱۹–۲۳)

پاسخ ۰۴ به س۲ (بخش ۸ سند): **سود و زیان واگذاری دارایی ثابت، درآمد/هزینهٔ غیرعملیاتی است، در بخش جدای «درآمدها و هزینه‌های غیرعملیاتی» گزارش سود و زیان نمایش داده می‌شود، و جزء سود یا زیان خالص است** (اصلاح عبارت ۰۴ همان روز: `netProfit` علامت‌دار است و منفی‌اش «زیان خالص دوره» نمایش داده می‌شود). نامتقارنیِ ق۵/ق۸ بند ۶ (زیان = `ExpenseDoc`، سود = بیرون از سود) با این پاسخ نمی‌خواند و برمی‌گردد. چهار تصمیمِ مشتق، با شاهد:

**۱. زیان دیگر `ExpenseDoc` نیست — هیچ‌کدام از دو طرف سند نمی‌سازد.** `periodExpenses` طبق جدول ق۳ فاز ۱۷ «`ExpenseDoc` با `expenseCategory.kind = PERIOD_COST`» است، یعنی عدد **عملیاتی**. اگر زیان واگذاری داخل آن بماند و هم‌زمان در بخش غیرعملیاتی نشان داده شود، یا دوباره‌شماری است یا باید دوباره از بخش عملیاتی کم شود. پس تنها منبع هر دو علامت `AssetDisposal.result` است — همان قاعدهٔ «یک منبع» که ق۵ برای استهلاک گذاشت (`DepreciationRun.totalAmount`، نه نام دسته). جانبی: مسئلهٔ `amount: z.number().int().min(1)` (`app/api/expenses/route.ts:19`) که دلیل اصلی نامتقارنی بود، کلاً موضوعیتش را از دست می‌دهد.

**۲. ساعت، همان ساعت ق۳ است: `AssetDisposal.disposedAt`.** روی مسیر واگذاری از قبل `startOfTehranDay(...)` است (`app/api/assets/[id]/dispose/route.ts:77`)، پس با `{ gte: startDate, lte: endDate }` ی `jalaliQuarterRange` دقیقاً مثل بقیهٔ جدول رفتار می‌کند. هیچ ستون تاریخ تازه‌ای ساخته نمی‌شود و `createdAt` خوانده نمی‌شود.

**۳. دو ستون مثبت، نه یک ستون علامت‌دار.** `AccountingPeriod` سه ستون می‌گیرد: `operatingProfit`, `nonOperatingIncome`, `nonOperatingExpense`. اتحاد تازه:

```
operatingProfit    = grossProfit − periodExpenses          ← دقیقاً netProfit فاز ۱۷، با نام درستش
nonOperatingResult = nonOperatingIncome − nonOperatingExpense
netProfit          = operatingProfit + nonOperatingResult
```

چرا دو ستون و نه یک `nonOperatingResult` علامت‌دار: ۰۴ یک **بخش** با دو ردیف خواسته (سود واگذاری، زیان واگذاری)؛ از یک عدد علامت‌دار نمی‌شود دو ردیف ساخت بی‌آنکه صفحهٔ نمایش دوباره از `AssetDisposal` کوئری بزند — و آن دقیقاً «پرسش موازی» ای است که ق۶ فاز ۱۷ ممنوع کرده. چرا `operatingProfit` هم ذخیره می‌شود با اینکه مشتق است: هر عدد مشتق دیگر این جدول (`cogs`، `grossProfit`، `purchasesValue`) هم ذخیره شده، و شاخهٔ snapshot مسیر گزارش باید یک **خواندن ستون** بماند، نه یک فرمول دوم کنار فرمول `computePeriodPL` (فاز ۱۷ RETRO یافتهٔ ۴: این دو شاخه دو بار از هم فاصله گرفته‌اند). نام‌ها عمداً عمومی‌اند (`nonOperating*`، نه `disposal*`): امروز تنها منبعشان واگذاری است، فاز ۲۴ می‌تواند منبع دوم اضافه کند بی‌آنکه ستون عوض شود.

**۴. `revenue` و `depreciationExpense` تکان نمی‌خورند.** `revenue` سختگیرانه «فروش تأییدشده منهای مرجوعی» می‌ماند (ق۳ فاز ۱۷) — سود واگذاری هرگز به آن اضافه نمی‌شود و گزارش فروش همان عدد را می‌خواند. `depreciationExpense` هم همچنان **تفکیک نمایشی** `periodExpenses` است و ردیف جمع‌شونده نمی‌شود (تلهٔ ۲ بند ۹ سند).

**دادهٔ موجود — migration لازم است، بازنویسی دورهٔ بسته نه.** سه ستون با `DEFAULT 0` اضافه می‌شوند و یک backfill تک‌عبارتی `operatingProfit = grossProfit − periodExpenses` روی همهٔ ردیف‌ها می‌نشیند. این backfill **عمداً بی‌اثر** است: زیر قاعدهٔ قدیم، زیان داخل `periodExpenses` بود و سود هیچ‌جا، پس برای هر ردیف موجود اتحاد تازه از قبل با دو ستون صفر برقرار است و `netProfit` هیچ دورهٔ بسته‌ای عوض نمی‌شود (س۷ بخش ۸: «هیچ دورهٔ بسته‌ای بازنویسی نمی‌شود»، و سود تقسیم‌شده هم نه). کارت ۱۹ همین را با یک `DO $$ … RAISE EXCEPTION` داخل خود migration اثبات می‌کند، نه با یک کامنت امیدوار.

**سند هزینهٔ زیانِ قبلاً نوشته‌شده پاک نمی‌شود، از `periodExpenses` کنار گذاشته می‌شود.** کوئری `periodExpenses` شرط `assetDisposalId: null` می‌گیرد. حذف ردیف تاریخچه را از بین می‌برد؛ نگه‌داشتنِ بی‌فیلتر دوباره‌شماری می‌سازد. و این انتخاب یک خاصیت گران را نجات می‌دهد: یک دورهٔ بستهٔ قدیمی که بازگشایی و دوباره بسته شود، زیانش فقط **دسته** عوض می‌کند (`periodExpenses` منهای L، `nonOperatingExpense` به‌علاوهٔ L) و `netProfit`‌اش **عیناً همان** درمی‌آید — یعنی ق۸ و ردیف ۲۳ کارت ۱۳ فاز ۱۷ زنده می‌مانند. ⚠️ ولی دوره‌ای که **سود** واگذاری داشته، با بستن دوباره `netProfit` بالاتری می‌دهد (به اندازهٔ همان سود) و توزیع سودش دوباره محاسبه می‌شود. این خودِ اصلاحِ خواسته‌شدهٔ س۲ است، نه رگرسیون — ولی اگر سازمان واقعی چنین دوره‌ای داشته باشد، بازگشایی‌اش تصمیم ۰۴ است نه کار کارگر.

**چطور بفهمیم سازمان واقعی اصلاً دادهٔ قدیمی دارد** (روی `bazaar_db` و روی production، پیش از deploy):

```sql
SELECT o.slug,
       count(*) FILTER (WHERE d.result > 0) AS gains,
       count(*) FILTER (WHERE d.result < 0) AS losses,
       count(*) FILTER (WHERE d."expenseDocId" IS NOT NULL) AS legacy_expense_docs
FROM "AssetDisposal" d JOIN "Organization" o ON o.id = d."organizationId" GROUP BY o.slug;
```

صفر ردیف ⟹ هیچ دادهٔ قدیمی‌ای نیست و backfill واقعاً no-op است. در DB ی زنده‌سنجی `bazaar_phase21_verify` (سنجیده ۱۴۰۵/۰۷/۲۸) دقیقاً یک زیان **۳٬۶۶۶٬۶۶۸** و یک سود **۳٬۰۰۰٬۰۰۰** هست، هر دو با `disposedAt` ی ۱۴۰۵/۰۷/۲۸ یعنی داخل ف۳ ی باز — نه داخل ف۲ ی بسته. پس هیچ عدد فریزشده‌ای در آن DB هم تکان نمی‌خورد، و کارت ۲۳ همین را ردیف ۱ و ردیف ۴ می‌سنجد.

**و `period-pl.ts` حالا یک مالک دارد: کارت ۲۰.** قاعدهٔ «هیچ کارتی مالکش نیست» برای جلوگیری از افزودن ترم **استهلاک** به فرمول گذاشته شده بود (تلهٔ ۲ بند ۹)، و آن منع سر جایش است. ترم غیرعملیاتی چیز دیگری است و تصمیم ۰۴ آن را خواسته. برداشتن قاعده بدون نام‌بردن از یک مالکِ یکتا، همان فایل را به سه کارت باز می‌کرد.

### ق۱۱ — جدول مادهٔ ۱۴۹ یک جدول مرجع سراسری و فقط‌خواندنی است، نه ردیف `AssetGroup` (افزودهٔ ۱۴۰۵/۰۷/۲۸، کارت‌های ۲۶–۳۰)

پاسخ ۰۴ به س۱ (بخش ۸ سند): «بله جدول ماده 149 را seed کن». شکل seed را ۰۴ همان روز پذیرفت («پیشنهاد اول فعلا قبول است»).
منبع را هم خودش تعیین کرد: «جدول ماده 149 را دانلود کن». تصمیم‌های مشتق:

**۱. یک مدل سراسری `TaxDepreciationRate` بی `organizationId`.** این تنها استثنای قاعدهٔ «هر مدل `organizationId` دارد» در این فاز است.
دلیلش این است که متن قانون برای همهٔ tenantها یکی است و هیچ tenant ی آن را نمی‌نویسد: نه API نوشتن دارد، نه صفحهٔ ویرایش.
کپی کردنش در `AssetGroup` هر سازمان یعنی نرخ رسمی در N جا. اصلاحیهٔ بعدی جدول آن‌وقت N ردیف کهنه می‌گذاشت.

**۲. نسخه‌دار.** هر ردیف `tableVersion` دارد (تاریخ تصویب نسخه‌ای که از آن رونویسی شده) و کلید یکتا `(tableVersion, groupNo, rowNo)` است.
اصلاحیهٔ بعدی ردیف تازه اضافه می‌کند و ردیف قدیم را پاک نمی‌کند، چون یک `AssetGroup` موجود ممکن است به آن اشاره کند.

**۳. `AssetGroup` اشاره می‌کند و مقدار را کپی می‌کند.** فیلد اختیاری `taxRateId` اضافه می‌شود.
انتخاب ردیف در فرم، `defaultMethod` و نرخ یا عمر را **پر می‌کند**. کاربر هنوز می‌تواند آن‌ها را عوض کند، چون جدول سقف مجاز مالیاتی است نه دستور حسابداری.
استهلاک همچنان از ستون‌های خود `AssetGroup`/`FixedAsset` حساب می‌شود، نه از جدول مرجع (ق۵: یک منبع).
`taxTableRef` متنی می‌ماند و فرم آن را از ردیف انتخاب‌شده پر می‌کند.

**۴. داده از متن رسمی، با سند منبع.** `BRIEF ت۲` همچنان پابرجاست: هیچ عددی از حافظهٔ مدل نمی‌آید.
کارت ۲۶ متن را از منبع رسمی دانلود و رونویسی می‌کند و نشانی، تاریخ دریافت و sha256 فایل را ثبت می‌کند.
کارت ۲۷ یک agent دیگر است که **همهٔ ردیف‌ها** را مستقل با منبع می‌سنجد. تا ۲۷ سبز نشود، هیچ عددی وارد migration نمی‌شود.

**۵. seed داخل migration است، نه `seed.ts`.** این داده مرجع است، پس production هم باید آن را با `migrate deploy` بگیرد.
`INSERT … ON CONFLICT DO NOTHING` تولیدشده از CSV کارت ۲۶ (کارت ۲۸).

### ق۱۲ — برداشتن قید استهلاک تأیید مدیر می‌خواهد؛ تأیید هنگام بستن یا روی دورهٔ بسته‌ی `COVERED` است و بازگشایی آن را پاک می‌کند (افزودهٔ ۱۴۰۵/۰۷/۲۸، کارت‌های ۳۱–۳۴)

پاسخ ۰۴ به س۸: «برداشتن قید استهلاک محاسبه نشده یک دوره، جهت اطمینان از صحت انجام آن نیاز به تایید مدیر خواهد داشت». ق۹ (دروازه‌ی ساختاری) سر جایش است و این شرطی است که به آن اضافه می‌شود:

**۱. «مدیر» یعنی `requireAdmin` (`ADMIN` و `SUPER_ADMIN`).** نقش‌ها مال فاز ۲۳ است و از این کار بیرون است. اگر فاز ۲۳ نقش «مدیر مالی» بسازد، فقط همین یک guard عوض می‌شود.
> ✅ **بندهای ۱–۴ این تصمیم را ۰۴ خودش گرفت (پرسش و پاسخ، ۱۴۰۵/۰۷/۲۸)، نه مدیر.** نسخه‌ی اول ق۱۲ که مدیر نوشته بود، با این پاسخ‌ها جایگزین شد.
> از همین تاریخ قاعده این است: پرسش‌های تعیین‌کننده از ۰۴ پرسیده می‌شوند و هیچ پیش‌فرضی بی‌پرسش اجرا نمی‌شود.

**۲. تأیید دو راه دارد، و هر دو فقط وقتی `depreciationCoverage = COVERED`:**
- **(الف) هنگام بستن:** در همان مرحله‌ی بستن، یک تیک «تأیید استهلاک توسط مدیر» هست. دوره **بی آن تیک هم بسته می‌شود**.
- **(ب) بعد از بستن:** روی دوره‌ی بسته‌ی تأییدنشده، دکمه‌ی «تأیید استهلاک دوره» هست. تأیید هیچ‌وقت روی دوره‌ی **باز** نیست. هر حالت دیگر ⟹ `409`.
**۳. دو ستون روی `AccountingPeriod`:** `depreciationApprovedAt DateTime?` و `depreciationApprovedById String?` (FK به `User`، کارت ۳۱). صفحه‌ی دوره‌ی بسته نمایش می‌دهد چه کسی و کی تأیید کرده.
**«لغو تأیید» وجود ندارد.** تأیید فقط با بازگشایی پاک می‌شود (پاسخ ۰۴).
**۴. بازگشایی هر دو ستون را `NULL` می‌کند.** بستن دوباره یعنی عدد تازه، پس تأیید تازه لازم است. این همان منطق ق۸ است: snapshot پاک می‌شود، تأییدِ روی snapshot هم پاک می‌شود.
**۴ب. اطلاع به کاربر «در هر صورت»** (پاسخ ۰۴: «اگر استهلاک دوره محاسبه نشده در هر صورت به کاربر اطلاع بده مگر اینکه دارایی ثابت نداشته باشد»).
هر جا دوره‌ی یک سازمانِ دارای دارایی، استهلاکِ کامل و تأییدشده ندارد، کاربر باخبر می‌شود. یعنی در گزارش‌ها (جدول بند ۵)، در پنل بستن (وضعیت پوشش و تأیید، کنار تیک)، و در پنجره‌ی تأیید بازگشایی («تأیید استهلاک این دوره — نام، تاریخ — پاک می‌شود و پس از بستن دوباره باید دوباره تأیید شود»).
`NO_ASSET_REGISTER` از همه‌ی این‌ها معاف است.
**۵. نمایش قید** (`period-pl-breakdown.tsx`):

| coverage | تأیید | نمایش |
|---|---|---|
| `undefined` | — | قید فاز ۱۷ (ق۹، بی‌تغییر) |
| `PARTIAL` | — | قید ماه‌های جامانده (بی‌تغییر) |
| `NO_ASSET_REGISTER` | — | alert اطلاعاتی فعلی (بی‌تغییر). سازمان دارایی ندارد، پس ادعای «استهلاک درست محاسبه شد» در کار نیست |
| `COVERED` | ندارد (دوره‌ی باز یا بسته‌ی تأییدنشده) | قید تازه: «استهلاک ثبت شده، در انتظار تأیید مدیر» |
| `COVERED` | دارد | بدون قید، و سطر «تأیید استهلاک: نام · تاریخ جلالی» |

`approved` یک prop **الزامی بی پیش‌فرض** است، همان قاعده‌ی ق۹.
**۶. داده‌ی موجود:** دوره‌های بسته‌ی `COVERED` فعلی تأیید ندارند، پس قیدشان «در انتظار تأیید» برمی‌گردد. این درست همان چیزی است که پاسخ ۰۴ می‌خواهد. backfill در کار نیست، چون تأییدِ ساختگی بدتر از نبودنش است. `netProfit` و توزیع سود تکان نمی‌خورند: تأیید فقط نمایشی است.

### ق۱۳ — دارایی تازه «نه مشمول استهلاک» است تا مدیر «تاریخ آمادهٔ بهره‌برداری» بدهد (افزودهٔ ۱۴۰۵/۰۷/۲۸، پاسخ ۰۴ به س۵/س۶/س۷ و یافتهٔ کارت ۳۰؛ کارت‌های ۳۵ به بعد)

همه‌ی بندها پاسخ خود ۰۴ است (پرسش و پاسخ، ۱۴۰۵/۰۷/۲۸)، نه انتخاب مدیر. متن کامل پاسخ: spec `fixed-assets.md` §۸ س۵.

1. **پیش‌فرض «نه مشمول».** دارایی تازه تا وقتی تاریخ آمادهٔ بهره‌برداری ندارد، در اجرای استهلاک هیچ ماهی نمی‌گیرد و در پوشش دوره (`depreciationCoverage`) هم ماه جامانده حساب نمی‌شود.
2. **ماه شروع = ماه جلالیِ تاریخی که مدیر وارد می‌کند**، و آن ماه کامل است. تاریخ می‌تواند گذشته باشد. ⛔ پیش‌فرض قبلی «ماه بعد از اکتساب» (spec §۳) لغو است.
3. **فقط `ADMIN`+** وضعیت را عوض می‌کند (`requireAdmin`). تا وقتی هیچ `DepreciationEntry` برای دارایی ثبت نشده، تاریخ قابل ویرایش و برگشت به «نه مشمول» است. بعد از آن قفل می‌شود (`409`)، مثل قفل بها.
4. **یادآوری در صفحهٔ اجرای استهلاک:** هشدار با تعداد و فهرست دارایی‌های فعالِ «نه مشمول». اجرا را **نمی‌بندد**.
5. **دارایی قدیمی** با `priorAccumulatedDepreciation > 0` **مستقیم مشمول** است.
6. **س۶ = دستی** (پیاده‌سازی فعلی، کارتی ندارد). **س۷ = پیش‌فرض تأیید شد** (کارتی ندارد، جز بند ۵).
7. **ردیف بی‌جدول مادهٔ ۱۴۹ (یافتهٔ کارت ۳۰) = گزینهٔ الف:** کاربر روش و سال‌ها را دستی پر می‌کند. فرم یک پیام راهنما نشان می‌دهد.

**پیاده‌سازی (نوشتهٔ معمار، ۱۴۰۵/۰۷/۲۹): کارت‌های ۳۵–۴۲.** شکل داده = **همان دو ستون موجود، اختیاری**؛ هیچ ستون تازه. `depreciationStartJalaliYear`/`…Month` هر دو `Int?` می‌شوند و «هر دو NULL» یعنی «نه مشمول استهلاک»؛ یک `CHECK` تضمین می‌کند هر دو با هم پر یا هر دو NULL‌اند. migration هیچ ردیفی را `UPDATE` نمی‌کند — پس هر دارایی موجود (و هر دوره‌ی بستهٔ توزیع‌شده) دقیقاً همان‌جا می‌ماند که هست و دارایی‌های `FA21A-*`/`FA21C-001` ی DB بازبینی به استهلاک گرفتن ادامه می‌دهند. روز تاریخِ ورودی مدیر ذخیره نمی‌شود، چون موتور عمداً ماه‌شمار است (`schema.prisma:1847`). `lib/assets/depreciation-schedule.ts` دست‌نخورده می‌ماند: NULL را خواننده (`computeDepreciationRun`) فیلتر می‌کند، عیناً مرزی که `disposedAtJalali*` از قبل دارد. در پوشش دوره، یک ماه «انتظار می‌رود» اگر و فقط اگر دستِ‌کم یک دارایی در آن ماه در خدمت بوده باشد (`start ≤ ماه` و واگذار نشده پیش از آن) — ماهی که انتظار نمی‌رود و اجرا هم ندارد، «جامانده» نیست.

#### پرسش‌های باز ق۱۳ — ۰۴ باید جواب بدهد، معمار جواب نداده

| # | پرسش | گزینه‌ها و پیامد | کارت |
|---|---|---|---|
| **OQ-1** | دارایی با `priorAccumulatedDepreciation > 0` «مستقیم مشمول» است (بند ۵) — از **کدام ماه**؟ | (الف) **ماه اکتساب** `acquiredAt`: دفترِ کامل‌ترین، ولی اگر آن ماه داخل دوره‌ی بسته باشد هرگز قابل اجرا نیست (`assertPeriodOpen` ۴۰۹ می‌دهد) و دارایی کم‌استهلاک می‌شود · (ب) **ماه ثبت در سیستم**: هیچ ماه غیرقابل‌اجرایی نمی‌سازد، ولی فاصلهٔ بین اکتساب و ثبت را از دست می‌دهد (برای آوین، همان چیزی که س۷ می‌گوید «در گذشته هزینه ثبت شده») · (ج) **مدیر در همان فرم ثبت تاریخ را وارد می‌کند** و تا وارد نکند دارایی «نه مشمول» می‌ماند: هیچ قاعدهٔ ضمنی، یک فیلد اجباری بیشتر | 🚫 [41](./cards/41.md) |
| **OQ-2** | تاریخ آمادهٔ بهره‌برداری می‌تواند داخل یک **دورهٔ بستهٔ** قبلی باشد؟ | (الف) **بله، بدون قید** (= رفتار امروز، کارت ۳۷): آن ماه‌ها هرگز اجرا نمی‌شوند و دارایی کم‌استهلاک می‌ماند، بی هیچ هشداری · (ب) بله، ولی فرم ماه‌های غیرقابل‌اجرا را اسم ببرد · (ج) `422` — جلوترین ماهِ مجاز = اولین ماه دورهٔ باز | — (کارت ۳۷ گزینهٔ الف را پیاده کرد چون قید تازه‌ای نگذاشتن تصمیم نیست) |
| **OQ-3** | تاریخ آمادهٔ بهره‌برداری می‌تواند **قبل از `acquiredAt`** باشد؟ | (الف) بله (= رفتار امروز؛ فرم قدیمی هر ماهی را می‌پذیرفت) · (ب) `422` «قبل از تاریخ اکتساب» — ساده و یک خط، ولی برای دارایی‌ای که پیش از فاکتور رسمی تحویل شده دست مدیر را می‌بندد | — |
| **OQ-4** | **واگذاری** دارایی‌ای که هرگز مشمول استهلاک نشده مجاز است؟ | (الف) بله (= رفتار امروز): `bookValueAtDisposal = cost − prior`، سود/زیانش غیرعملیاتی است (ق۱۰) و درست حساب می‌شود · (ب) `409` «اول تاریخ آمادهٔ بهره‌برداری را ثبت کنید» — ولی برای دارایی‌ای که هیچ‌وقت به بهره‌برداری نرسید و فروخته شد، قید بی‌معناست | — |
| **OQ-5** | ماهی که همهٔ دارایی‌های در خدمتش **عمر مفیدشان تمام شده** (استهلاک ۰ و `NothingToDepreciateError`) هنوز «جامانده» است و دوره را `PARTIAL` نگه می‌دارد — همین امروز، پیش از ق۱۳ | (الف) **بی‌تغییر** (کارت ۳۶): مدیر با تیک تأیید کارت ۲۴ دوره را می‌بندد · (ب) مثل «نه مشمول» از انتظار خارج شود ⟹ `COVERED` و قید هم برداشته می‌شود · (ج) اجازهٔ ثبت یک `DepreciationRun` با مبلغ ۰ | — |
| **OQ-6** | سازمانی که **همهٔ** دارایی‌هایش «نه مشمول»اند: پوشش `COVERED` با مبلغ ۰ می‌شود (نتیجهٔ مستقیم بند ۱) و صفحهٔ سود و زیان **هیچ** قیدی نشان نمی‌دهد | (الف) همین (کارت ۳۶) · (ب) یک قید خبری تازه «هیچ دارایی‌ای مشمول استهلاک نیست» — ولی این یک حالت چهارم در `DepreciationCoverage` می‌خواهد یا یک پرچم جدا | — |

هیچ‌کدام از OQ-2 تا OQ-6 کارتی را بلاک نمی‌کند: کارت‌ها همه‌جا رفتار امروز را نگه داشته‌اند، پس جواب «الف» صفر خط کد می‌خواهد و هر جواب دیگر یک تغییر کوچکِ بعدی است. فقط **OQ-1** بلاک‌کننده است، چون بدونش کارت ۴۱ باید یک عدد را از خودش دربیاورد.

> ✅ **پاسخ‌های ۰۴ (پرسش و پاسخ، ۱۴۰۵/۰۷/۲۹). جدول بالا فقط تاریخچه است و این پاسخ‌ها بر آن غالب‌اند:**
> - **OQ-1 = ج.** مدیر ماه شروع دارایی قدیمی (`prior > 0`) را در همان فرم ثبت وارد می‌کند. برای این دارایی‌ها فیلد اجباری است و استهلاک از ماه همان تاریخ شروع می‌شود. کارت ۴۱ از بلاک خارج است.
> - **OQ-2 = ب.** تاریخ داخل دورهٔ بسته مجاز است، ولی فرم ماه‌هایی را که داخل دورهٔ بسته‌اند و استهلاک نمی‌گیرند اسم می‌برد.
> - **OQ-3 = ب.** تاریخ آمادهٔ بهره‌برداری قبل از `acquiredAt` ⟹ `422`.
> - **OQ-4 = الف.** واگذاری دارایی‌ای که هرگز مشمول نشده مجاز است (رفتار امروز).
> - **OQ-5 = ب.** ماهی که همهٔ دارایی‌های در خدمتش عمر مفیدشان تمام شده، مثل «نه مشمول» جامانده حساب نمی‌شود.
> - **OQ-6 = ب.** قید اطلاعاتی تازه: «هیچ دارایی‌ای مشمول استهلاک نیست» (با تعداد).

#### پرسش‌های تازه‌ای که از همین پاسخ‌ها درآمدند — ۰۴ باید جواب بدهد، معمار جواب نداده (۱۴۰۵/۰۷/۲۹)

| # | پرسش | گزینه‌ها و پیامد | کارت |
|---|---|---|---|
| **OQ-7** | دوره‌ای که در آن **هیچ دارایی‌ای مشمول استهلاک نبود** (قید تازهٔ OQ-6): باز هم برای برداشتن قید به **تأیید مدیر** (ق۱۲) نیاز دارد، یا قید اطلاعاتی تازه کل ماجراست؟ چنین دوره‌ای `COVERED` است، پس امروز زنجیرهٔ کارت ۳۳ قید «در انتظار تأیید مدیر» را هم زیر آن نشان می‌دهد و دکمهٔ تأیید را هم می‌دهد | (الف) **بله، تأیید لازم است** (= رفتار امروز، صفر خط کد): مدیر تأیید می‌کند که «هیچ دارایی‌ای مشمول نبود» را دیده است · (ب) **نه**: برای چنین دوره‌ای قید «در انتظار تأیید» و دکمهٔ تأیید نمایش داده نمی‌شود و فقط قید اطلاعاتی می‌ماند — یعنی یک شرط تازه در `period-pl-breakdown.tsx` و در دکمهٔ کارت ۳۳ · (ج) تأیید اختیاری بماند ولی متن قید از «با احتیاط خوانده شود» به یک جملهٔ خبری تغییر کند | 🚫 یک بند از [43](./cards/43.md) (بقیهٔ کارت آزاد است). کارتِ پیاده‌سازی گزینهٔ ب/ج هنوز نوشته نشده |
| **OQ-8** | OQ-3 = ب گفت «تاریخ آمادهٔ بهره‌برداری پیش از `acquiredAt` ⟹ ۴۲۲». مقایسه در **کدام دقت**؟ ستون فقط ماه را نگه می‌دارد، پس کارت‌های ۳۷/۴۱ ماه‌به‌ماه مقایسه می‌کنند: تاریخی در **همان ماهِ** اکتساب ولی روزِ جلوتر، پذیرفته می‌شود | (الف) **تأیید همین** (= پیاده‌سازی کارت‌های ۳۷/۴۱): سازگار با چیزی که ذخیره می‌شود · (ب) دقت روزشمار: روزِ قبل از `acquiredAt` هم ۴۲۲ بگیرد — یک شرط یک‌خطی بیشتر، ولی تاریخی را رد می‌کند که ماهش قانونی است | — (تأییدی، بلاک‌کننده نیست) |

> ✅ **OQ-9 (۰۴، ۱۴۰۵/۰۷/۲۹):** قید اطلاعاتی «هیچ دارایی‌ای مشمول استهلاک نیست» روی **دورهٔ بسته هم** می‌ماند. هنگام بستن در snapshot دوره ذخیره می‌شود و بازگشایی پاکش می‌کند (کارت ۴۵).
>
> ✅ **پاسخ‌های ۰۴ (۱۴۰۵/۰۷/۲۹):** **OQ-7 = الف.** دوره‌ای که هیچ دارایی مشمولی نداشته هم، مثل هر دورهٔ کامل، تأیید مدیر (ق۱۲) لازم دارد: قید «در انتظار تأیید مدیر» و دکمهٔ تأیید سر جایشان می‌مانند و قید اطلاعاتی تازه **کنار** آن‌ها نمایش داده می‌شود. کارت ۴۳ دیگر بلاک نیست. **OQ-8 = الف.** مقایسه با تاریخ اکتساب ماهی است.

OQ-7 فقط **یک بند** از کارت ۴۳ را بلاک می‌کند (تعامل با تأیید ق۱۲)؛ خودِ قید اطلاعاتی و زنجیرهٔ payload بلاک نیستند و کارت ۴۳ همین حالا قابل‌واگذاری است. کارت ۴۴ در ردیف ۳ عیناً ثبت می‌کند که امروز چه چیزی زیر قید تازه دیده می‌شود — شاهدِ همین پرسش، بی‌قضاوت.

### ق۱۴ — بازگشایی دورهٔ قدیمِ دارای سود واگذاری: مجاز، با هشدار و تأیید صریح (پاسخ ۰۴ به بند آخر ق۱۰، ۱۴۰۵/۰۷/۲۹، BZR-M23)

پرسش: دورهٔ بسته‌ای که **پیش از ق۱۰** بسته شده و `AssetDisposal` با `result > 0` در بازه‌اش دارد، اگر بازگشایی و دوباره بسته شود، `netProfit`‌اش به اندازهٔ همان سود بالا می‌رود و توزیع سودش دوباره محاسبه می‌شود. گزینه‌ها: اجازه با هشدار و تأیید · بی‌تغییر بی‌هشدار · بازگشایی ممنوع · نگه‌داشتن قاعدهٔ قدیم برای دورهٔ قدیم.

**پاسخ ۰۴: «اجازه با هشدار و تأیید».** بازگشایی مجاز است؛ پیش از **بستن دوباره**، سود خالص قبلی (snapshot) و سود خالص تازه کنار هم نشان داده می‌شوند و مدیر باید صریحاً تأیید کند که تقسیم سود دوباره حساب شود. بی تأیید، بستن انجام نمی‌شود. زیانِ واگذاری مشمول این هشدار نیست (`netProfit` عیناً همان می‌ماند).

پیش از کارت: ۰۴ خواست اول دادهٔ dev سنجیده شود (کوئری بند «چطور بفهمیم» ق۱۰ روی `bazaar_db`). نتیجه و کارت‌ها زیر همین بند نوشته می‌شوند. جزئیاتی که هنوز تصمیم ۰۴ است و بی‌پرسش ساخته نمی‌شود: نقش مجاز به تأیید، و اینکه «دورهٔ قدیم» با چه معیاری شناخته شود.

**سنجش dev (impl-scout، ۱۴۰۵/۰۷/۲۹):** `bazaar_db` جدول `AssetDisposal` ندارد و حتی `_prisma_migrations` ندارد؛ هیچ‌کدام از شش migration فاز ۲۱ رویش نیست. پس در dev هیچ دورهٔ قدیمِ دارای سود واگذاری وجود ندارد. وضع production سنجیده نشده (دسترسی نداریم)؛ کوئری بند «چطور بفهمیم» ق۱۰ را ۰۴/سعید پیش از deploy روی production می‌زنند.

**پاسخ نهایی ۰۴ (۱۴۰۵/۰۷/۲۹):** «در production هم نداریم پس کلا نیازی نیست بسازی» ⟹ **برای ق۱۰ کارتی ساخته نمی‌شود؛ ق۱۴ بسته است.** دو جزئیات که همان‌جا گفت، برای وقتی که «بستن دوبارهٔ دورهٔ بازگشایی‌شده» کار شود (هنوز کارت نیست):
- در بستن دوباره، **همهٔ تغییراتی که از لحظهٔ بازگشایی تا بستن دوباره در آن دوره رخ داده** در یک فهرست نمایش داده شود و به تأیید کاربر مدیر برسد (نه فقط سود واگذاری).
- تأییدکننده: **ADMIN و بالاتر**.
