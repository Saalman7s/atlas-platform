## ETB-04 — `SharePurchase.organizationId` افزایشی + backfill
`agent:` impl-build · `commit:` `feat(etebar-db):` · موج ۲
`paths:` `packages/core/database/prisma/etebar/schema.prisma` · `apps/etebar/prisma/schema.prisma` (کپی استقرار، هم‌گام) · `apps/etebar/prisma/migrations/<تازه>/**` · یک اسکریپت backfill در `packages/core/database/prisma/etebar/` · نوشتن‌های `SharePurchase` در `apps/etebar/{app/api/shares,lib/shares}/**` فقط برای پر کردن فیلد
`spec:` `../PILOT_ETEBAR.md` §۲ بند ۲ و §۴ · `docs/core/DATABASE_MIGRATIONS.md`

سنجیده (۱۴۰۵/۰۸/۲۵): `SharePurchase` ستون `organizationId` ندارد؛ tenant فقط از `Share.organizationId` می‌رسد. پکیج `@atlas/shares` (ETB-05) و هر گزارش چندمستأجری به آن نیاز دارد. `apps/etebar/prisma/schema.prisma` را entrypoint dev و Dockerfile prod برای `migrate deploy` می‌خوانند.

`must:`
- پیش از هر کار: روش جاری etebar برای تغییر schema را بسنج (آخرین migration `20260413…` است؛ از آن به بعد `db push` یا migrate؟ `docs/etebar/deployment/` و آخرین HANDOFF ی ETB). همان روش را دنبال کن و در `outcome:` بنویس.
- `organizationId String?` + `@@index([organizationId])`؛ **nullable**، بی FK اجباری، بی حذف هیچ‌چیز.
- backfill idempotent: `UPDATE "SharePurchase" sp SET "organizationId" = s."organizationId" FROM "Share" s WHERE sp."shareId" = s.id AND sp."organizationId" IS NULL`.
- هر `create` ی `SharePurchase` در اپ فیلد را از `Share` پر کند. خواندن‌ها عوض نشوند.
- Prisma فقط با اسکریپت‌های `packages/core/database` (`db:migrate:etebar` / `db:generate:etebar`).

`test:`
```bash
cd /home/saeed/projects/atlas-platform/apps/etebar && ../../node_modules/.bin/tsc --noEmit; echo "etebar=$?"
cd /home/saeed/projects/atlas-platform && diff <(grep -v "^ *url" packages/core/database/prisma/etebar/schema.prisma) <(grep -v "^ *url" apps/etebar/prisma/schema.prisma) && echo synced
# روی etebar_db ی dev پس از backfill:
#   SELECT count(*) FROM "SharePurchase" WHERE "organizationId" IS NULL;   -- باید 0
```
پاس = tsc صفر، `synced`، شمارش صفر. برگشت: revert کد؛ ستون nullable در DB بی‌ضرر می‌ماند.

`outcome:` ≤۵ خط: روش migration، تعداد ردیف backfill، فایل‌هایی که create را پر کردند.
