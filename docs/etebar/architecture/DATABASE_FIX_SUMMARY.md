# خلاصه رفع مشکلات دیتابیس Production - 1405/03/17

## مشکلات شناسایی شده

### 1. OrganizationalUnit.title مفقود بود
**خطا:**
```
The column `OrganizationalUnit.title` does not exist in the current database.
```

**علت:** دیتابیس production دارای فیلد `name` بود ولی schema Prisma فعلی `title` را انتظار داشت.

**راه حل:** مایگریشن `20260606101317_fix_organizational_unit_title` ساخته شد که `name` را به `title` تغییر نام می‌دهد.

### 2. Personnel.createdById foreign key constraint violation
**خطا:**
```
Foreign key constraint violated on the constraint: `Personnel_createdById_fkey`
```

**علت:** زمانی که کاربری با JWT token قدیمی (که userId دیگر در دیتابیس وجود ندارد) سعی می‌کرد Personnel بسازد، خطا می‌داد.

**راه حل:**
1. مایگریشن `20260606101400_fix_invalid_created_by_references` برای پاک کردن ارجاعات نامعتبر (اگر وجود داشت)
2. اصلاح کد API در `apps/etebar/app/api/personnel/route.ts` برای چک کردن وجود User قبل از set کردن `createdById`

## مایگریشن‌های ساخته شده

### 1. packages/core/database/prisma/etebar/migrations/20260606101317_fix_organizational_unit_title/migration.sql
```sql
ALTER TABLE "OrganizationalUnit" RENAME COLUMN "name" TO "title";
```

### 2. packages/core/database/prisma/etebar/migrations/20260606101400_fix_invalid_created_by_references/migration.sql
```sql
UPDATE "Personnel"
SET "createdById" = NULL
WHERE "createdById" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "User" WHERE "User"."id" = "Personnel"."createdById"
  );
```

## تغییرات کد

### apps/etebar/app/api/personnel/route.ts
اضافه شد: validation برای چک کردن وجود User قبل از استفاده از `session.user.id` به عنوان `createdById`:

```typescript
// Validate that createdById user exists if session.user.id is present
let createdById: string | null = null
if (session?.user?.id) {
  const userExists = await db.user.findUnique({ where: { id: session.user.id }, select: { id: true } })
  if (userExists) {
    createdById = session.user.id
  }
}
```

## اجرای مایگریشن در Production

مایگریشن‌ها به صورت دستی در production اجرا شدند:

```bash
# 1. rename name to title
ALTER TABLE "OrganizationalUnit" RENAME COLUMN "name" TO "title";

# 2. fix invalid references (0 rows affected - no invalid data found)
UPDATE "Personnel" SET "createdById" = NULL WHERE ...;

# 3. ثبت در _prisma_migrations
INSERT INTO _prisma_migrations (id, checksum, finished_at, migration_name, ...) VALUES (...);
```

## مراحل بعدی برای Deploy

1. کامیت تغییرات:
   ```bash
   git add .
   git commit -m "fix(etebar): resolve database schema mismatches in production"
   ```

2. در سرور:
   ```bash
   cd ~/projects/atlas-platform
   git pull
   ```

3. build و push:
   ```bash
   ./scripts/deploy/turbo-build.sh
   ```

4. deploy (مایگریشن‌ها از قبل اجرا شده‌اند، نیازی به migrate deploy نیست):
   ```bash
   ./scripts/deploy.sh
   ```

## نتیجه

- ✅ `OrganizationalUnit.title` حالا در دیتابیس وجود دارد
- ✅ Foreign key constraint مشکلی ندارد
- ✅ API endpoint برای create کردن Personnel اصلاح شد تا از JWT token های قدیمی نترسد
- ✅ مایگریشن‌ها در production اجرا و ثبت شدند
