# راهنمای Database Migrations در اعتبار

این سند نحوه کار با Prisma migrations در پروژه اعتبار را توضیح می‌دهد.

## قوانین مهم

### ❌ هرگز از `prisma db push` در production استفاده نکنید
- `db push` فقط برای development است
- در production باید از `prisma migrate deploy` استفاده شود
- `db push` migration file ایجاد نمی‌کند

### ✅ همیشه migration بسازید
- هر تغییر schema باید یک migration داشته باشد
- Migration ها باید در git commit شوند
- Migration ها باید idempotent باشند (قابل اجرای مجدد)

## ساختار فایل‌ها

```
packages/core/database/
├── prisma/
│   └── etebar/
│       ├── schema.prisma          # Schema اصلی (canonical)
│       └── migrations/            # Migration files
│           ├── migration_lock.toml
│           └── 20260515000001_*/
│               └── migration.sql
apps/etebar/
└── prisma/
    └── schema.prisma              # کپی برای prisma studio
```

## Workflow صحیح

### 1. تغییر Schema

```bash
# ویرایش schema اصلی
vim packages/core/database/prisma/etebar/schema.prisma

# همزمان‌سازی با app-local copy
cp packages/core/database/prisma/etebar/schema.prisma apps/etebar/prisma/schema.prisma
```

### 2. ایجاد Migration (Development)

```bash
# روش 1: Migration خودکار (توصیه می‌شود)
docker exec atlas-etebar-dev bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate dev --schema prisma/etebar/schema.prisma \
  --name add_new_feature"

# روش 2: Migration دستی (برای تغییرات پیچیده)
# 1. ایجاد دایرکتوری
mkdir -p packages/core/database/prisma/etebar/migrations/20260515000001_add_new_feature

# 2. نوشتن SQL دستی
vim packages/core/database/prisma/etebar/migrations/20260515000001_add_new_feature/migration.sql

# 3. اعمال migration
docker exec atlas-etebar-dev bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate resolve --applied 20260515000001_add_new_feature \
  --schema prisma/etebar/schema.prisma"
```

### 3. Generate Prisma Client

```bash
# بعد از هر تغییر schema
pnpm --filter @atlas/database db:generate:etebar

# یا در Docker
docker exec atlas-etebar-dev bash -c "cd /app && \
  pnpm --filter @atlas/database db:generate:etebar"
```

### 4. Restart Development Server

```bash
docker restart atlas-etebar-dev
```

### 5. Test Migration

```bash
# چک کردن وضعیت
docker exec atlas-etebar-dev bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate status --schema prisma/etebar/schema.prisma"

# تست اپلیکیشن
# - لاگین کنید
# - عملیات CRUD انجام دهید
# - خطاهای Prisma را چک کنید
```

## Production Deployment

### 1. در CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml یا Gitea Actions
- name: Run Database Migrations
  run: |
    docker exec atlas-etebar-prod bash -c "cd /app/packages/core/database && \
      pnpm exec prisma migrate deploy --schema prisma/etebar/schema.prisma"
```

### 2. دستی (اگر CI/CD نداریم)

```bash
# SSH به سرور production
ssh user@production-server

# اجرای migration
docker exec atlas-etebar-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate deploy --schema prisma/etebar/schema.prisma"

# Restart container
docker restart atlas-etebar-prod
```

## الگوی Migration SQL

### ساختار استاندارد

```sql
-- CreateEnum: نام Enum
DO $$ BEGIN
 CREATE TYPE "EnumName" AS ENUM ('VALUE1', 'VALUE2');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterEnum: اضافه کردن مقدار جدید
ALTER TYPE "EnumName" ADD VALUE IF NOT EXISTS 'NEW_VALUE';

-- CreateTable: جدول جدید
CREATE TABLE IF NOT EXISTS "TableName" (
    "id" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "TableName_pkey" PRIMARY KEY ("id")
);

-- AlterTable: اضافه کردن ستون
ALTER TABLE "TableName" ADD COLUMN IF NOT EXISTS "newField" TEXT;

-- AlterTable: تغییر ستون به nullable
ALTER TABLE "TableName" ALTER COLUMN "field" DROP NOT NULL;

-- AlterTable: حذف ستون
ALTER TABLE "TableName" DROP COLUMN IF EXISTS "oldField";

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TableName_field_idx" ON "TableName"("field");

-- CreateIndex: Unique
CREATE UNIQUE INDEX IF NOT EXISTS "TableName_field_key" ON "TableName"("field");

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'TableName_foreignId_fkey'
    ) THEN
        ALTER TABLE "TableName" ADD CONSTRAINT "TableName_foreignId_fkey" 
        FOREIGN KEY ("foreignId") REFERENCES "OtherTable"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- DropForeignKey
ALTER TABLE "TableName" DROP CONSTRAINT IF EXISTS "TableName_foreignId_fkey";

-- DropIndex
DROP INDEX IF EXISTS "TableName_field_idx";

-- DropTable
DROP TABLE IF EXISTS "TableName";
```

### نکات مهم SQL

1. **همیشه از `IF NOT EXISTS` / `IF EXISTS` استفاده کنید**
   - Migration باید idempotent باشد
   - اجرای مجدد نباید خطا دهد

2. **برای Foreign Key از DO block استفاده کنید**
   - چک می‌کند constraint وجود دارد یا نه
   - از خطای duplicate جلوگیری می‌کند

3. **برای Enum از exception handling استفاده کنید**
   - `EXCEPTION WHEN duplicate_object THEN null`
   - برای `ADD VALUE` از `IF NOT EXISTS` استفاده کنید

## رفع مشکلات رایج

### مشکل: Drift detected

```bash
# علت: دیتابیس با migration ها sync نیست
# راه‌حل 1: Reset database (فقط development!)
docker exec atlas-etebar-dev bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate reset --schema prisma/etebar/schema.prisma"

# راه‌حل 2: ایجاد migration برای تغییرات موجود
# (همین کاری که در این PR انجام دادیم)
```

### مشکل: Column does not exist

```bash
# علت: Prisma client generate نشده
# راه‌حل:
pnpm --filter @atlas/database db:generate:etebar
docker restart atlas-etebar-dev
```

### مشکل: Migration failed in production

```bash
# 1. چک کردن لاگ
docker logs atlas-etebar-prod 2>&1 | grep -i "migration\|prisma"

# 2. چک کردن وضعیت
docker exec atlas-etebar-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate status --schema prisma/etebar/schema.prisma"

# 3. اگر migration نیمه‌کاره ماند
docker exec atlas-etebar-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate resolve --rolled-back MIGRATION_NAME \
  --schema prisma/etebar/schema.prisma"

# 4. اجرای مجدد
docker exec atlas-etebar-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate deploy --schema prisma/etebar/schema.prisma"
```

## چک‌لیست قبل از Commit

- [ ] Schema اصلی ویرایش شده (`packages/core/database/prisma/etebar/schema.prisma`)
- [ ] Schema app-local sync شده (`apps/etebar/prisma/schema.prisma`)
- [ ] Migration file ایجاد شده
- [ ] Migration در development تست شده
- [ ] Prisma client generate شده
- [ ] Application restart شده و تست شده
- [ ] Migration status: "Database schema is up to date!"
- [ ] هیچ خطای Prisma در لاگ نیست

## چک‌لیست قبل از Production Deploy

- [ ] همه migration ها در git commit شده‌اند
- [ ] Migration ها در staging تست شده‌اند
- [ ] Backup از production database گرفته شده
- [ ] Rollback plan آماده است
- [ ] Downtime window (اگر لازم است) اعلام شده
- [ ] Migration idempotent است (قابل اجرای مجدد)

## مثال‌های واقعی

### مثال 1: اضافه کردن ستون ساده

```sql
-- AlterTable: Personnel - Add workCity
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "workCity" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Personnel_workCity_idx" ON "Personnel"("workCity");
```

### مثال 2: تغییر ستون به nullable

```sql
-- AlterTable: Personnel - Make mobile nullable
ALTER TABLE "Personnel" ALTER COLUMN "mobile" DROP NOT NULL;
```

### مثال 3: اضافه کردن جدول با relation

```sql
-- CreateTable
CREATE TABLE IF NOT EXISTS "OrganizationalUnit" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "OrganizationalUnit_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'OrganizationalUnit_organizationId_fkey'
    ) THEN
        ALTER TABLE "OrganizationalUnit" ADD CONSTRAINT "OrganizationalUnit_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") 
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
```

## منابع

- [Prisma Migrate Docs](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [PostgreSQL ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)
- Migration اخیر: `packages/core/database/prisma/etebar/migrations/20260515000001_add_organizational_unit_and_employment_status/`

---

**آخرین به‌روزرسانی:** 2025-01-15  
**نگهدارنده:** Atlas Platform Team
