# اسکریپت‌های ابزاری Atlas Platform

این پوشه شامل اسکریپت‌های bash برای مدیریت و نگهداری پروژه است.

## 📋 فهرست اسکریپت‌ها

### 🔧 fix-prisma-cache.sh

رفع مشکلات Prisma cache و Turbopack در محیط‌های dev و production.

**زمان استفاده:**
- وقتی خطای `PrismaClientInitializationError` می‌گیرید
- وقتی Turbopack نمی‌تواند Query Engine را پیدا کند
- وقتی پیام‌های `corrupted database or bug` می‌بینید
- بعد از تغییرات بزرگ در Prisma schema
- بعد از توقف ناگهانی کانتینر

**استفاده:**

```bash
# رفع مشکل etebar در محیط dev (پیش‌فرض)
./scripts/fix-prisma-cache.sh

# رفع مشکل etebar در محیط production
./scripts/fix-prisma-cache.sh -e prod

# رفع مشکل payroll در محیط dev
./scripts/fix-prisma-cache.sh -a payroll

# رفع مشکل ai-print در محیط production
./scripts/fix-prisma-cache.sh -e prod -a ai-print

# فقط cache را پاک کن، regenerate نکن
./scripts/fix-prisma-cache.sh -s

# فقط cache را پاک کن، restart نکن
./scripts/fix-prisma-cache.sh -n

# نمایش راهنما
./scripts/fix-prisma-cache.sh -h
```

**آپشن‌ها:**

| آپشن | توضیح | مقدار پیش‌فرض |
|------|-------|---------------|
| `-e, --env` | محیط اجرا: `dev` یا `prod` | `dev` |
| `-a, --app` | نام اپلیکیشن: `etebar`, `payroll`, `ai-print` | `etebar` |
| `-s, --skip-generate` | از regenerate کردن Prisma client صرف‌نظر شود | `false` |
| `-n, --no-restart` | کانتینر را restart نکند | `false` |
| `-h, --help` | نمایش راهنما | - |

**عملیات انجام شده:**

1. ✅ پاک کردن `.next/dev` و `.next/cache`
2. ✅ Regenerate کردن Prisma client (اختیاری)
3. ✅ Restart کردن کانتینر (اختیاری)

---

## 🚀 اسکریپت‌های دیگر

### backup.sh
پشتیبان‌گیری از دیتابیس‌ها

### restore.sh
بازیابی دیتابیس از فایل backup

### cron-backup.sh
پشتیبان‌گیری خودکار با cron job

---

## 📝 نکات مهم

- همه اسکریپت‌ها باید از root پروژه اجرا شوند
- اسکریپت‌ها نیاز به دسترسی Docker دارند
- برای محیط production حتماً از flag `-e prod` استفاده کنید
- قبل از اجرا، مطمئن شوید که کانتینر مورد نظر در حال اجرا است

---

## 🐛 عیب‌یابی

### خطا: "کانتینر یافت نشد"
```bash
# لیست کانتینرهای در حال اجرا
docker ps

# لیست تمام کانتینرها (حتی متوقف شده)
docker ps -a
```

### خطا: "Permission denied"
```bash
# اضافه کردن permission اجرا
chmod +x scripts/fix-prisma-cache.sh
```

### کانتینر بالا نمی‌آید
```bash
# بررسی لاگ‌های کانتینر
docker logs atlas-etebar-dev --tail 50

# بررسی وضعیت کانتینر
docker inspect atlas-etebar-dev
```

---

## 📚 منابع بیشتر

- [مستندات Prisma](https://www.prisma.io/docs)
- [مستندات Next.js Turbopack](https://nextjs.org/docs/architecture/turbopack)
- [مستندات Docker](https://docs.docker.com)

