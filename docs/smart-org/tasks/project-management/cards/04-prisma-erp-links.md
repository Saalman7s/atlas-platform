# کارت ۴ — Prisma: `ErpSiteLink` و `ErpUserLink` + migration

> SMO-M41 · موج الف · کارگر impl-build · مالک مسیر: `packages/core/database/prisma/smart-org/**` (schema + پوشه‌ی migration تازه) · برنامه: `../PLAN.md` §۴.۲
> پیش از کار: `docs/core/DATABASE_MIGRATIONS.md` را بخوان. فقط اسکریپت‌های `packages/core/database` (هرگز `--schema`، هرگز اسکیمای کپی اپ).

## مدل‌ها (الگو: `WorkspaceAiTenantLink` در همان schema — توضیح `///` فارسی، رمز‌شده‌ها با پسوند `Enc`)
```prisma
model ErpSiteLink {
  id                String   @id @default(cuid())
  workspaceId       String   @unique
  /// آدرس پایه‌ی سایت ERPNext (مثل http://192.168.1.9:8084)
  baseUrl           String
  /// هدر Host اگر چند سایت پشت یک frontend اند (dev)
  hostHeader        String?
  /// کلید API ی atlas-provisioner (عمومی، رمز نشده)
  provisionerKey    String
  /// secret ی provisioner — رمزنگاری‌شده با lib/ai/crypto.ts، هرگز خام برنگردد
  provisionerSecretEnc String
  /// secret ی HMAC ی Webhook ها — رمزنگاری‌شده
  webhookSecretEnc  String
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
}

model ErpUserLink {
  id            String    @id @default(cuid())
  membershipId  String    @unique
  /// نام User در ERPNext (ایمیل)
  erpUser       String
  apiKey        String
  /// رمزنگاری‌شده — هرگز خام برنگردد
  apiSecretEnc  String
  provisionedAt DateTime  @default(now())
  revokedAt     DateTime?
  membership Membership @relation(fields: [membershipId], references: [id], onDelete: Cascade)
  @@index([erpUser])
}
```
(تفاوت آگاهانه با PLAN §۴.۲: `provisionerKeyEnc` به `provisionerKey` + `provisionerSecretEnc` شکست، چون key عمومی و secret رمز است؛ و `hostHeader`.)
رابطه‌ی معکوس: `erpSiteLink ErpSiteLink?` روی `Workspace`، `erpUserLink ErpUserLink?` روی `Membership`. مدل‌ها را کنار
`WorkspaceAiTenantLink` با سرعنوان بخش «مدیریت پروژه (ERPNext)» بگذار. به مدل `Task` موجود **دست نزن**.

## اجرا
از `packages/core/database` روی میزبان: `pnpm --filter @atlas/database db:migrate:smart-org pm_erp_links` (دیتابیس dev ی smart-org باید بالا
باشد — core/db همیشه‌روشن‌اند؛ چیزی بالا/پایین نیاور). اگر migrate dev drift یا reset پیشنهاد کرد ⇒ **reset نکن**؛ بایست و گزارش کن.
سپس `db:generate:smart-org` و `node_modules/.bin/tsc --noEmit -p apps/smart-org` (اگر تایپ‌چک اپ از قبل خطای نامرتبط دارد، تعداد پیش/پس را گزارش کن).

## پذیرش
1. پوشه‌ی تازه `migrations/<ts>_pm_erp_links/migration.sql` فقط `CREATE TABLE` دو جدول + index/unique/FK (هیچ DROP/ALTER روی جدول دیگر).
2. `prisma migrate status --config prisma.config.smart-org.ts` ⇒ up to date.
3. generate و tsc سبز.

## کامیت
`git add packages/core/database/prisma/smart-org/schema.prisma packages/core/database/prisma/smart-org/migrations/<پوشه‌ی تازه>` فقط؛
`feat(smart-org): ErpSiteLink and ErpUserLink tables for ERPNext project management (SMO-M41 card 4)`. هیچ فایل دیگری stage نشود.
