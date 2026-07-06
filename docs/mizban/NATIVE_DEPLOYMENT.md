# Mizban — راهنمای استقرار Native (بدون Docker)

> برای مواردی که نصب Docker روی سیستم مشتری ممکن نیست (ویندوز Home بدون Hyper-V/WSL2،
> virtualization غیرفعال در BIOS، یا محدودیت دسترسی ادمین). این روش همان معماری
> `DEPLOYMENT.md` (Next.js standalone + PostgreSQL + بکاپ خودکار) را بدون کانتینر پیاده می‌کند.
> منابع سخت‌افزاری کم (۲ هسته / ۸ گیگ رم) برای این حجم کاربری کاملاً کافی است؛ مشکل فقط
> نصب‌نشدن Docker است، نه کمبود منابع.

## پیش‌نیاز: بسته‌ی آماده

این سند فرض می‌کند بسته‌ی build‌شده از قبل آماده شده (توسط توسعه‌دهنده، روی سیستمی با
دسترسی به رجیستری npm داخلی شرکت — دقیقاً مثل build گرفتن ایمیج Docker). بسته شامل:

```
mizban-native/
├── app/                      ← خروجی Next.js standalone (self-contained؛ فقط node لازم دارد)
│   └── apps/mizban/
│       ├── server.js         ← نقطه‌ی ورود
│       ├── seed-prod.js      ← ساخت SUPERADMIN اولیه
│       └── .next/, public/
├── db-migrations/            ← فایل‌های SQL به ترتیب اجرا (بدون نیاز به Prisma CLI)
│   ├── 01_..._init_mizban.sql
│   ├── 02_..._add_vehicle_and_person_photo.sql
│   └── 03_..._add_person_status_and_tenant_slug.sql
├── scripts/                  ← اسکریپت‌های PowerShell (init، start، بکاپ، restore)
└── .env.mizban-native.example
```

⚠️ نکته‌ی فنی مهم: پرایسما برای هر پلتفرم یک باینری engine جدا دارد. اگر این بسته دوباره
build شود، باید `binaryTargets` در `packages/core/database/prisma/mizban/schema.prisma`
موقتاً شامل `"windows"` هم باشد (در کنار `"native"` برای build لینوکسی توسعه‌دهنده)، وگرنه
اپ روی ویندوز مشتری با خطای «engine not found» بالا نمی‌آید. بسته‌ی فعلی از قبل شامل هر دو
باینری است.

## ۱) نصب پیش‌نیازها روی سیستم مسجد (بدون Docker، بدون virtualization)

- **Node.js 22 LTS** — نصب‌کننده‌ی رسمی از nodejs.org (سبک، هیچ virtualization لازم ندارد).
- **PostgreSQL** — نصب‌کننده‌ی رسمی از postgresql.org برای ویندوز (یک سرویس ویندوزی معمولی؛
  همراه با `psql`, `pg_dump`, `createdb` در `C:\Program Files\PostgreSQL\<version>\bin`).
  در نصب، همان `POSTGRES_USER`/`POSTGRES_PASSWORD` دلخواه را ست کنید (مطابق مرحله‌ی بعد).
- **NSSM** (اختیاری ولی توصیه‌شده) — برای اجرای اپ به‌عنوان سرویس ویندوزی: nssm.cc

## ۲) کپی بسته و تنظیم Environment

پوشه‌ی `mizban-native` را (از فلش/شبکه) در مسیر دلخواه کپی کنید، مثلاً `C:\mizban\`.

```powershell
cd C:\mizban
copy .env.mizban-native.example .env.mizban-native
notepad .env.mizban-native
```

مقادیر زیر را حتماً عوض کنید:
- `POSTGRES_PASSWORD` — همان رمزی که هنگام نصب PostgreSQL ست کردید
- `NEXTAUTH_SECRET` — رشته‌ی تصادفی ۶۴ کاراکتری
- `NEXTAUTH_URL` و `PORT` — آدرس IP سیستم روی LAN (با `ipconfig`)، مثلاً `http://192.168.1.50:3015`
- `MIZBAN_UPLOAD_DIR` — یک مسیر ویندوزی برای عکس مددجو/مهمان، مثلاً `C:\mizban\uploads\photos`
  (پوشه را از قبل بسازید: `mkdir C:\mizban\uploads\photos`)

## ۳) ساخت دیتابیس + اجرای migration ها + کاربر اولیه

```powershell
cd C:\mizban\scripts
.\1-init-database.ps1
```

این اسکریپت: دیتابیس را می‌سازد (اگر نبود) → فایل‌های `db-migrations/*.sql` را به ترتیب
اجرا می‌کند → `seed-prod.js` را اجرا می‌کند که (فقط اگر هیچ SUPERADMIN‌ای وجود نداشته باشد)
یک کاربر `admin` با پسورد رندوم امن می‌سازد و پسورد را **فقط همان یک‌بار** در خروجی چاپ
می‌کند — همان لحظه در جای امنی ذخیره کنید.

## ۴) تست دستی

```powershell
cd C:\mizban\scripts
.\2-start-mizban.ps1
```
از مرورگر `http://<IP-سیستم>:<PORT>` را باز کنید. اگر بالا آمد، Ctrl+C بزنید و به مرحله‌ی
بعد (اجرای دائمی به‌عنوان سرویس) بروید.

## ۵) اجرا به‌عنوان سرویس ویندوز (تا با ریستارت سیستم بالا بیاید)

با NSSM:
```powershell
nssm install Mizban powershell.exe "-ExecutionPolicy Bypass -File C:\mizban\scripts\2-start-mizban.ps1"
nssm set Mizban AppDirectory C:\mizban\scripts
nssm start Mizban
```
برای توقف/حذف: `nssm stop Mizban` / `nssm remove Mizban confirm`

## ۶) دسترسی

از هر دستگاه روی همان LAN/Wi-Fi: `http://<IP-سیستم>:<PORT>`

## ۷) بکاپ روزانه (Windows Task Scheduler)

```powershell
schtasks /create /tn "MizbanBackup" /tr "powershell.exe -ExecutionPolicy Bypass -File C:\mizban\scripts\backup-mizban.ps1" /sc daily /st 03:00
```
بکاپ‌ها در `C:\mizban\backups\mizban_db_<timestamp>.sql.zip` ذخیره می‌شوند (پیش‌فرض ۱۴ نسخه‌ی آخر نگه داشته می‌شود).

بکاپ دستی فوری: `.\scripts\backup-mizban.ps1`

بازیابی: `.\scripts\restore-mizban.ps1 -BackupZip C:\mizban\backups\mizban_db_20260701_030000.sql.zip`
(⚠️ دیتابیس فعلی را drop/recreate می‌کند.)

## ۸) بروزرسانی نسخه

توسعه‌دهنده نسخه‌ی جدید `app/` + فایل‌های SQL migration جدید (اگر بود) را می‌فرستد:
1. سرویس را متوقف کنید: `nssm stop Mizban`
2. پوشه‌ی `app/` قدیمی را با نسخه‌ی جدید جایگزین کنید (`.env.mizban-native` و `backups/` دست‌نخورده می‌مانند)
3. اگر migration جدیدی اومده: `psql -U atlas -d mizban_db -f db-migrations/0X_....sql`
4. `nssm start Mizban`

## ۹) توقف / خاموش کردن

```powershell
nssm stop Mizban
```
(داده‌ها در PostgreSQL باقی می‌مانند.)

---

## چرا این روش به‌جای Docker؟

| | Docker Desktop | Native (این سند) |
|---|---|---|
| نیاز به Hyper-V/WSL2/virtualization | ✅ بله | ❌ خیر |
| نیاز به ویندوز Pro | معمولاً بله | خیر، هر نسخه‌ای |
| مصرف رم اضافه‌ی runtime کانتینر | چند صد مگابایت | صفر |
| نصب PostgreSQL/Node | داخل کانتینر (خودکار) | native، با نصب‌کننده‌ی رسمی |
| بکاپ | سرویس sidecar در compose | Task Scheduler + اسکریپت |

با ۲ هسته و ۸ گیگ رم منابع کافی‌ست؛ این روش صرفاً وابستگی به virtualization/Docker Desktop
را حذف می‌کند.
