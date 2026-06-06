# Scripts Directory

مجموعه‌ای از اسکریپت‌های کمکی برای مدیریت پروژه Atlas Platform.

## seed-org-units.sh

اسکریپت seed کردن واحدهای سازمانی از فایل JSON به دیتابیس.

### استفاده

**برای محیط Development:**

```bash
# استفاده از اولین سازمان موجود در دیتابیس
./scripts/seed-org-units.sh

# استفاده از ID سازمان مشخص
./scripts/seed-org-units.sh "organization-uuid-here"
```

**نمونه خروجی:**

```
🌱 Seed Organizational Units
================================
✓ Found organization: b7e83154-2d07-42d4-ac0a-5c227a804bc6
Organization name: تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی
Current units: 0
✅ Seeded 97 organizational units
================================
✅ Seed completed successfully!
Total units: 97
================================
```

### پیش‌نیازها

- Docker و Docker Compose در حال اجرا باشند
- Container `atlas-etebar-dev` در حال اجرا باشد
- Container `atlas-postgres-dev` در حال اجرا باشد
- فایل JSON واحدها موجود باشد: `packages/core/database/prisma/etebar/seeds/organizational-units.json`

### نکات

- اگر سازمان قبلاً واحدهایی داشته باشد، اسکریپت تأیید می‌خواهد که آیا حذف و seed مجدد انجام شود یا نه.
- واحدها به صورت سلسله‌مراتبی ایجاد می‌شوند و `level` به صورت خودکار محاسبه می‌شود.
- اسکریپت پس از اتمام، فایل‌های موقت را پاک می‌کند.

### خطاها

**خطای "No organization found":**
```bash
# ابتدا یک سازمان ایجاد کنید
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -c "INSERT INTO \"Organization\" (id, name, ...) VALUES (...);"
```

**خطای "Cannot find module @prisma/etebar-client":**
```bash
# Prisma Client را regenerate کنید
pnpm --filter @atlas/database db:generate:etebar
```

**خطای "Column description does not exist":**
```bash
# Schema را به دیتابیس push کنید
ETEBAR_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/etebar_db" \
  pnpm --filter @atlas/database db:push:etebar
```

---

## backup.sh, restore.sh, ...

سایر اسکریپت‌های موجود در این دایرکتوری برای backup، restore و مدیریت production استفاده می‌شوند.
