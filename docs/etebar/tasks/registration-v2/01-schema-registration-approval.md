## کارت ۰۱ — اسکیما و migration: وضعیت تأیید ثبت‌نام خارج از فهرست

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `packages/core/database/prisma/etebar/schema.prisma`
- `packages/core/database/prisma/etebar/migrations/<timestamp>_add_registration_approval/migration.sql`
- `apps/etebar/prisma/schema.prisma`

`copy:` ساختار enum + فیلدهای snapshot را از همان فایل بردار — `enum IdentityReviewStatus` و بلوک
«snapshot مقدارهای تأییدشده» در `packages/core/database/prisma/etebar/schema.prisma` (مدل `Personnel`،
فیلدهای `identityReviewStatus`/`identityReviewNote`). تفاوت: این‌جا یک enum چهارحالته با `reviewedById` هم لازم است.
الگوی فایل migration افزایشی: `packages/core/database/prisma/etebar/migrations/20260915120000_add_personnel_registry_names/migration.sql`.

`spec:` `PACK.md` → «قرارداد مشترک کارت‌ها» (نام دقیق فیلدها و enum)

`must:`
- enum تازه در اسکیمای **کانونیک**:
  `enum RegistrationApprovalStatus { NONE PENDING APPROVED REJECTED }`
- فیلدهای تازهٔ `Personnel` (دقیقاً همین نام‌ها — کارت ۰۶ و ۰۷ رویشان حساب کرده‌اند):
  `registrationApprovalStatus RegistrationApprovalStatus @default(NONE)` ·
  `registrationRequestedAt DateTime?` · `registrationReviewedAt DateTime?` ·
  `registrationReviewedById String?` · `registrationReviewNote String?` ·
  `selfRegisteredOffRoster Boolean @default(false)`
- `@@index([registrationApprovalStatus])` اضافه شود (کارت ۰۷ روی همین فیلد فیلتر می‌کند).
- `registrationReviewedById` **بدون relation** بماند (مثل `rosterImportId` در همان مدل) — افزودن
  relation به `User` یعنی یک `@relation` تازه روی مدل `User` هم، و آن فایل مال این کارت نیست.
- **همان تغییر عیناً در کپی اپ** `apps/etebar/prisma/schema.prisma` هم اعمال شود (قاعدهٔ `AGENTS.md`).
- فایل migration **دستی یا با `--create-only`** ساخته شود و فقط `CREATE TYPE` + `ALTER TABLE … ADD COLUMN …
  DEFAULT …` داشته باشد. هیچ `DROP`، هیچ `ALTER TYPE` روی ستون موجود، هیچ `NOT NULL` بی `DEFAULT` —
  این فایل روی دیتابیس production با دادهٔ واقعی اجرا خواهد شد.
- `datasource` بی `url` می‌ماند؛ هر دستور prisma با `--config prisma.config.etebar.ts`، نه `--schema`.
- بعد از migration، `db:generate:etebar` روی **هاست** زده شود (نه داخل کانتینر).

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/database db:generate:etebar
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select count(*) from information_schema.columns where table_name='Personnel' and (column_name like 'registration%' or column_name='selfRegisteredOffRoster')"
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select 1 from pg_type where typname='RegistrationApprovalStatus'"
```
(migration را پیش از دستورهای psql با `prisma migrate deploy --config prisma.config.etebar.ts` از پوشهٔ
`packages/core/database` اعمال کن. پرانتز دور `OR` در کوئری اول لازم است، وگرنه ستون‌های جدول‌های دیگر هم شمرده می‌شوند.)

`pass:` کوئری اول `6` چاپ می‌کند، کوئری دوم `1`، و `pnpm --filter @atlas/etebar typecheck` با صفر خطا
تمام می‌شود.
