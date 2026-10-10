# راهنمای Database Migrations در Atlas Platform

این سند نحوه کار با Prisma migrations برای **همه‌ی اپ‌های پلتفرم** را توضیح می‌دهد. همه‌ی اپ‌ها از یک الگوی واحد multi-schema در `packages/core/database` استفاده می‌کنند — این سند مرجع مشترک است و نباید per-app کپی شود؛ فقط `<app>` را با نام اپ خودتان جایگزین کنید.

## نام‌گذاری per-app

| Placeholder | مقدار |
|---|---|
| `<app>` | نام اپ: `etebar`, `payroll`, `ai-print`, `aatilis`, `mizban`, یا اپ جدید |
| schema path | `packages/core/database/prisma/<app>/schema.prisma` (بدون `url` در `datasource` — Prisma 7) |
| config path | `packages/core/database/prisma.config.<app>.ts` (اینجا `datasource.url` تنظیم می‌شود) |
| generate script | `pnpm --filter @atlas/database db:generate:<app>` |
| migrate script | `pnpm --filter @atlas/database db:migrate:<app>` |
| dev container | `atlas-<app>-dev` |
| prod container | `atlas-<app>-prod` |

> اپ جدید می‌آورید؟ یک schema زیر `packages/core/database/prisma/<app>/` بسازید (بدون `url` در `datasource`)، یک `prisma.config.<app>.ts` کنار بقیه (طبق الگوی موجودها با `defineConfig`)، و اسکریپت‌های `db:generate:<app>` / `db:migrate:<app>` را در `packages/core/database/package.json` با `--config prisma.config.<app>.ts` اضافه کنید — بقیه‌ی این سند بدون تغییر برای آن اپ هم صدق می‌کند.

## قوانین مهم

### ⚠️ نام‌های پایگاه‌داده dev را از `docker/postgres/init-databases.sh` تأیید کنید، نه از حافظه

هر app ممکن است چندین کلید database داشته باشد درون `.env.development` که به پایگاه‌دادهٔ **مختلف** اشاره کنند. مثال واقعی: `AI_PRINT_DATABASE_URL` و `AIP_DATABASE_URL` دو پایگاه‌دادهٔ جداگانه را نشان می‌دهند (ترتیب تأریخی: `ai_print_db` رهاشده با ۵ migration، `aip_db` فعلی با ۹ migration و دادهٔ `Tenant` زنده). اگر کانفیگ اشتباه باشد و کسی دستور مستندِ `pnpm --filter @atlas/database db:migrate:ai-print` را اجرا کند، خاموش روی پایگاه‌دادهٔ اشتباه migration می‌زند و فکر می‌کند کارش انجام شده است — ولی schema واقعی بی‌تغییر می‌ماند. **نام‌های database باید همیشه از `docker/postgres/init-databases.sh` مقابل‌سنجی شوند، نه از memory یا سند قدیمی.**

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
├── prisma.config.<app>.ts         # datasource.url (env با fallback) + مسیر migrations/seed
└── prisma/
    └── <app>/
        ├── schema.prisma          # Schema اصلی (canonical) — بدون url در datasource
        └── migrations/            # Migration files
            ├── migration_lock.toml
            └── <timestamp>_<name>/
                └── migration.sql
apps/<app>/
└── prisma/
    └── schema.prisma              # کپی برای prisma studio (باید sync بماند)
```

## پیش‌نیاز: کانتینر dev بالاست؟

روش ۱ («Migration خودکار») به `docker exec atlas-<app>-dev ...` نیاز دارد؛ اگر آن کانتینر بالا نباشد (مثلاً چون فقط بعضی سرویس‌های `docker-compose.dev.yml` اجرا شده‌اند)، این دستور fail می‌شود و تنها راه، «روش ۲: Migration دستی» است — که هنوز هم رسمی و مجاز است، صرفاً باید آگاهانه انتخاب شود، نه به‌خاطر نبود کانتینر.

```bash
docker compose -f docker-compose.dev.yml ps -a   # همه‌ی سرویس‌ها را چک کنید
docker compose -f docker-compose.dev.yml up -d   # هرچه بالا نیست را بیاورید بالا
```

نکته‌ی مهم دیگر: برای چهار اپ (`mizban`، `ai-print`، `aatilis-panel`، `onboarding-uzify`) پورت host کانتینر Docker (`atlas-<app>-dev`) دقیقاً با پورت local dev در `.claude/launch.json` (که ابزار پیش‌نمایش مرورگر Claude Code با `pnpm --filter @atlas/<app> dev` اجرا می‌کند) یکی است — مثلاً mizban هر دو روی ۳۰۰۶. چون `.claude/launch.json` با `autoPort: true` تنظیم شده، اگر کانتینر Docker همان پورت را قبلاً گرفته باشد، اجرای local بی‌صدا روی یک پورت دیگر بالا می‌آید؛ چون `NEXTAUTH_URL` در `.env.local`/`.env.development` این اپ‌ها به همان پورت مستندشده (مثلاً `http://localhost:3006` برای mizban) hardcode شده، این جابه‌جایی خاموش می‌تواند لاگین را خراب کند. برای جلوگیری: قبل از اجرای local dev preview برای یکی از این چهار اپ، مطمئن شوید کانتینر `atlas-<app>-dev` متناظرش در حال اجرا نیست (`docker stop atlas-<app>-dev`)، یا برعکس.

(`etebar` و `payroll` این تناقض را ندارند — پورت local dev آن‌ها از پورت host کانتینر Docker متفاوت است.)

## ⚠️ چرا داخل کانتینرهای dev هیچ دستور `pnpm`ـیِ workspace-aware اجرا نمی‌کنیم

در همه‌ی کانتینرهای `atlas-<app>-dev`، دستورهایی مثل `pnpm exec ...`، `pnpm run ...` و
`pnpm --filter ...` **کار نمی‌کنند و نباید کار کنند**. علتش محیط نیست، طراحی است:

`./node_modules` از هاست bind-mount می‌شود و بین هاست و همه‌ی کانتینرها **مشترک** است. اما
`node_modules/.modules.yaml` وضعیت نصبِ هاست را ثبت کرده:

- `registries.default = http://localhost:8081/...` (از `.npmrc` هاست)
- `storeDir = /home/<user>/.local/share/pnpm/store/v11`

درحالی‌که داخل کانتینر `/app/.npmrc` (همان `docker/.npmrc`) رجیستری را
`http://host.docker.internal:8081/...` می‌دهد و آن مسیر store اصلاً وجود ندارد. pnpm این
ناهماهنگی را «modules dir نامعتبر» می‌بیند و قبل از هر کاری یک `pnpm install` می‌زند که
می‌خواهد `node_modules` را **پاک و بازسازی کند** — یعنی `node_modules` مشترکِ کل مونوریپو
روی هاست.

چیزی که در عمل دیده می‌شود:

- `pnpm --version` کار می‌کند (به workspace کاری ندارد).
- `pnpm exec ...` با `[EACCES] ... open '/app/_tmp_...'` می‌شکند — چون `/app` (از `WORKDIR`
  در `docker/core/Dockerfile`) مالکش root است و کانتینر با uid 1000 اجرا می‌شود.
- اگر `/app` را قابل‌نوشتن کنیم، خطا عوض می‌شود به
  `[ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY]` — یعنی pnpm واقعاً داشت `node_modules` را
  حذف می‌کرد و فقط نبودِ TTY جلویش را گرفت.

پس **root-owned بودن `/app` را عمداً درست نمی‌کنیم**: تنها چیزی است که این حذف را متوقف
می‌کند. مخصوصاً در سرویس‌هایی که `CI: "true"` دارند (`ai-print-api`، `kalapix-api`،
`kalapix-worker`) هیچ تأییدی پرسیده نمی‌شود و حذف بی‌صدا انجام می‌شد.

**قاعده:** داخل کانتینر dev همیشه باینری را مستقیم صدا بزنید —
`/app/node_modules/.bin/prisma`، `/app/node_modules/.bin/tsx`. همان کاری که
`docker/dev/entrypoint.sh` از اول می‌کند. هر اسکریپت `db:*:<app>` در
`packages/core/database/package.json` هم دقیقاً `prisma <cmd> --config prisma.config.<app>.ts`
است، پس ترجمه‌اش مکانیکی است.

دستورهای `pnpm --filter @atlas/database db:generate:<app>` در این سند فقط **روی هاست**
معنی دارند. اگر روی هاست هم `pnpm` با
`GET http://host.docker.internal:8081/repository/npm/pnpm: fetch failed` می‌شکند، مقصر
`~/.npmrc` کاربر است که رجیستری کانتینری را گرفته؛ باید `localhost:8081` باشد.

کانتینرهای `atlas-<app>-prod` این مشکل را ندارند — آنجا `node_modules` داخل image نصب شده و
مشترک با هاست نیست؛ به همین دلیل بخش Production در این سند همچنان `pnpm exec` دارد.

## Workflow صحیح

### 1. تغییر Schema

```bash
vim packages/core/database/prisma/<app>/schema.prisma

# همزمان‌سازی با app-local copy
cp packages/core/database/prisma/<app>/schema.prisma apps/<app>/prisma/schema.prisma
```

### 2. ایجاد Migration (Development)

```bash
# روش 1: Migration خودکار (توصیه می‌شود)
docker exec atlas-<app>-dev bash -c "cd /app/packages/core/database && \
  /app/node_modules/.bin/prisma migrate dev --config prisma.config.<app>.ts \
  --name add_new_feature"

# روش 2: Migration دستی (برای تغییرات پیچیده)
mkdir -p packages/core/database/prisma/<app>/migrations/<timestamp>_add_new_feature
vim packages/core/database/prisma/<app>/migrations/<timestamp>_add_new_feature/migration.sql
docker exec atlas-<app>-dev bash -c "cd /app/packages/core/database && \
  /app/node_modules/.bin/prisma migrate resolve --applied <timestamp>_add_new_feature \
  --config prisma.config.<app>.ts"
```

### 3. Generate Prisma Client

```bash
pnpm --filter @atlas/database db:generate:<app>
# یا در Docker
docker exec atlas-<app>-dev bash -c "cd /app/packages/core/database && \
  /app/node_modules/.bin/prisma generate --config prisma.config.<app>.ts"
```

### 4. Restart Development Server

```bash
docker restart atlas-<app>-dev
```

### 5. Test Migration

```bash
docker exec atlas-<app>-dev bash -c "cd /app/packages/core/database && \
  /app/node_modules/.bin/prisma migrate status --config prisma.config.<app>.ts"

# تست اپلیکیشن: لاگین، CRUD، چک خطاهای Prisma
```

## Production Deployment

### 1. CI/CD Pipeline

```yaml
- name: Run Database Migrations
  run: |
    docker exec atlas-<app>-prod bash -c "cd /app/packages/core/database && \
      pnpm exec prisma migrate deploy --config prisma.config.<app>.ts"
```

### 2. دستی (اگر CI/CD نداریم)

```bash
ssh user@production-server
docker exec atlas-<app>-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate deploy --config prisma.config.<app>.ts"
docker restart atlas-<app>-prod
```

## الگوی Migration SQL

```sql
-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "EnumName" AS ENUM ('VALUE1', 'VALUE2');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterEnum: اضافه کردن مقدار جدید
ALTER TYPE "EnumName" ADD VALUE IF NOT EXISTS 'NEW_VALUE';

-- CreateTable
CREATE TABLE IF NOT EXISTS "TableName" (
    "id" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TableName_pkey" PRIMARY KEY ("id")
);

-- AlterTable: اضافه/حذف/nullable کردن ستون
ALTER TABLE "TableName" ADD COLUMN IF NOT EXISTS "newField" TEXT;
ALTER TABLE "TableName" ALTER COLUMN "field" DROP NOT NULL;
ALTER TABLE "TableName" DROP COLUMN IF EXISTS "oldField";

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TableName_field_idx" ON "TableName"("field");
CREATE UNIQUE INDEX IF NOT EXISTS "TableName_field_key" ON "TableName"("field");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TableName_foreignId_fkey') THEN
        ALTER TABLE "TableName" ADD CONSTRAINT "TableName_foreignId_fkey"
        FOREIGN KEY ("foreignId") REFERENCES "OtherTable"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- DropForeignKey / DropIndex / DropTable
ALTER TABLE "TableName" DROP CONSTRAINT IF EXISTS "TableName_foreignId_fkey";
DROP INDEX IF EXISTS "TableName_field_idx";
DROP TABLE IF EXISTS "TableName";
```

### نکات مهم SQL

1. همیشه از `IF NOT EXISTS` / `IF EXISTS` استفاده کنید — migration باید idempotent باشد
2. برای Foreign Key از `DO $$ ... END $$` با چک `pg_constraint` استفاده کنید
3. برای Enum از `EXCEPTION WHEN duplicate_object THEN null` استفاده کنید و برای `ADD VALUE` از `IF NOT EXISTS`

### قراردادهای FK و مسیر حذف

**وقتی جدول واسط (junction table) با `onDelete: Restrict` می‌سازی، همان migration باید مسیر حذف والد را هم تعریف کند** — وگرنه اولین حذف یک `500` است، نه یک خطای معنادار. اگر فقط FK را `RESTRICT` کنی بدون اینکه حذفِ والد را محدود کنی، دیتابیس تناقضی می‌شود.

**مسئله:** جدول `AccountSubsidiaryBinding` با FK `RESTRICT` روی `accountId` — حذف `Account` ۵۰۰ می‌دهد، چون FK جلوی آن را می‌گیرد ولی هیچ آپلیکیشن‌سطحی constraint نیست که ابتدا subsidiary ها را پاک کند.

**حل:** 
- برای جدول واسط که `RESTRICT` شامل دارد: یا `CASCADE` استفاده کن (اگر حذف والد، حذف رابطه منطقی است)، یا یک trigger/قید حذف مشخص کن که ابتدا rows واسط را پاک می‌کند.
- اگر `RESTRICT` را انتخاب می‌کنی، توثیق‌شان کن: «حذفِ A فقط وقتی که تمام B های آن حذف شده باشند».

---

## رفع مشکلات رایج

### Drift detected

```bash
# راه‌حل 1: Reset database (فقط development!)
docker exec atlas-<app>-dev bash -c "cd /app/packages/core/database && \
  /app/node_modules/.bin/prisma migrate reset --config prisma.config.<app>.ts"
# راه‌حل 2: ایجاد migration برای تغییرات موجود دیتابیس
```

### چک‌سام ناهماهنگ («migration ... was modified after it was applied»)

اگر فایل یک migration **بعد از apply شدن** ویرایش شده باشد (مثلاً برای درست‌کردن ترتیب replay روی نصب تازه)، چک‌سام ذخیره‌شده در `_prisma_migrations` دیگر با فایل نمی‌خواند. `migrate status` این را نشان نمی‌دهد ولی `migrate dev` رد می‌شود و `migrate reset` می‌خواهد — یعنی عملاً همه مجبور به «روش ۲» می‌شوند.

اگر بررسی کردید و **وضعیت نهایی دیتابیس با محتوای فعلی فایل یکی است** (یعنی ویرایش فقط ترتیب/شرطی‌بودن را درست کرده، نه DDL مؤثر را)، فایل روی دیسک مرجع است و فقط باید چک‌سام را اصلاح کرد — نه reset، نه drop:

```bash
# ۱) کدام ردیف‌ها ناهماهنگ‌اند؟ (مقایسهٔ sha256 فایل با ستون checksum)
cd packages/core/database/prisma/<app>/migrations
docker exec atlas-postgres-dev psql -U atlas -d <app>_db -tAc \
  "select migration_name||' '||checksum from _prisma_migrations" |
while read -r n c; do
  d=$(sha256sum "$n/migration.sql" 2>/dev/null | cut -d' ' -f1)
  [ "$d" = "$c" ] || echo "DIFF $n db=$c disk=$d"
done

# ۲) اصلاح چک‌سام همان ردیف‌ها (نام migration را جایگزین کنید)
H=$(sha256sum <migration_dir>/migration.sql | cut -d' ' -f1)
docker exec atlas-postgres-dev psql -U atlas -d <app>_db -c \
  "UPDATE _prisma_migrations SET checksum='$H' WHERE migration_name='<migration_dir>';"
```

اگر وضعیت دیتابیس با فایل **یکی نبود**، چک‌سام را دست نزنید؛ اول با یک migration جدید دیتابیس را به وضعیت فایل برسانید.

> ⚠️ دو migration می‌توانند نام یکسان با timestamp متفاوت داشته باشند (مثل `..._phase7_payments_shift` در bazaar) — این duplicate نیست، دو migration واقعی و متفاوت است. هیچ ردیفی را به گمان تکراری‌بودن حذف نکنید.

### ایندکس/تغییر موجود در دیتابیس ولی غایب از schema

`migrate diff` پیشنهاد `DROP` می‌دهد، ولی معمولاً درست‌ترش این است که schema را با دیتابیس هم‌تراز کنید — مخصوصاً وقتی آن ایندکس را یک migration قبلی عمداً ساخته و فقط خطِ `@@index` در schema جا افتاده. بعد از افزودن به schema، `migrate dev --create-only` باید migration **خالی** بسازد (چون shadow DB با replay همان ایندکس را دارد)؛ آن فایل خالی را پاک کنید — هیچ migration تازه‌ای لازم نیست.

### Column does not exist

```bash
# علت: Prisma client generate نشده
pnpm --filter @atlas/database db:generate:<app>
docker restart atlas-<app>-dev
```

### Migration failed in production

```bash
docker logs atlas-<app>-prod 2>&1 | grep -i "migration\|prisma"
docker exec atlas-<app>-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate status --config prisma.config.<app>.ts"

# اگر migration نیمه‌کاره ماند:
docker exec atlas-<app>-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate resolve --rolled-back MIGRATION_NAME \
  --config prisma.config.<app>.ts"
docker exec atlas-<app>-prod bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate deploy --config prisma.config.<app>.ts"
```

## چک‌لیست قبل از Commit

- [ ] Schema اصلی ویرایش شده (`packages/core/database/prisma/<app>/schema.prisma`)
- [ ] Schema app-local sync شده (`apps/<app>/prisma/schema.prisma`)
- [ ] Migration file ایجاد و در development تست شده
- [ ] Prisma client generate شده و اپلیکیشن restart/تست شده
- [ ] `prisma migrate status` → "Database schema is up to date!"

## چک‌لیست قبل از Production Deploy

- [ ] همه migration ها در git commit و در staging تست شده‌اند
- [ ] Backup از production database گرفته شده و rollback plan آماده است
- [ ] Downtime window (اگر لازم است) اعلام شده
- [ ] Migration idempotent است (قابل اجرای مجدد)

## مثال‌های واقعی

```sql
-- اضافه کردن ستون ساده
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "workCity" TEXT;
CREATE INDEX IF NOT EXISTS "Personnel_workCity_idx" ON "Personnel"("workCity");

-- تغییر ستون به nullable
ALTER TABLE "Personnel" ALTER COLUMN "mobile" DROP NOT NULL;

-- جدول جدید با relation
CREATE TABLE IF NOT EXISTS "OrganizationalUnit" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrganizationalUnit_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OrganizationalUnit_organizationId_fkey') THEN
        ALTER TABLE "OrganizationalUnit" ADD CONSTRAINT "OrganizationalUnit_organizationId_fkey"
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
```

## منابع

- [Prisma Migrate Docs](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [PostgreSQL ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)

---

**نگهدارنده:** Atlas Platform Team
