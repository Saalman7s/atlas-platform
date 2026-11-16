# رشد ترازنامه — منبع داده و به‌روزرسانی

## منبع داده

- **فایل:** اکسل ترازنامه‌ی تلفیقی (دریافت‌شده از مدیر مالی؛ نمونه: `تراز 1402و1403و1405  سایت.xlsx`)
- **شیت‌ها:** یک شیت به ازای هر سال مالی — نام شیت را موقع اجرا با `--year` می‌دهید (مثلاً `1402=تراز 1402`)
- **ستون‌ها:** اسکریپت برچسب هر سلول را پیش از خواندن مقدار بررسی می‌کند؛ اگر ساختار شیت تغییر کند، اسکریپت متوقف می‌شود نه اینکه عدد اشتباه ذخیره کند. نگاشت فعلی در `apps/etebar/scripts/import-balance-sheet.ts` (ثابت `FIELD_SPECS`) مستند است.

## کلید تنظیمات

داده در جدول `SystemSetting` با کلید `finance.balanceSheetGrowth` ذخیره می‌شود (نوع `json`، گروه `finance`). این گروه در رابط کاربری تنظیمات عمومی نمایش داده نمی‌شود — تنها راه به‌روزرسانی اجرای اسکریپت یا SQL زیر است.

## نقش‌ها

**مشاهده‌ی کارت داشبورد:** از ۱۴۰۵/۰۸/۲۵ (تصمیم سعید، ETB-M24) همه‌ی اعضای لاگین‌کرده — از جمله `PERSONNEL`، `OPERATOR`، `ORGANIZATION_ADMIN`، `SUPER_ADMIN` و `ADMIN` — کارت رشد ترازنامه را می‌بینند. دسترسی ناشناس (`401`) هنوز مسدود است.

**ویرایش داده:** فقط نقش‌های `FINANCE_ADMIN_ROLES` (در `apps/etebar/lib/authz/roles.ts`: `SUPER_ADMIN` و `ADMIN`) مجاز به اجرای اسکریپت import یا SQL هستند.

## به‌روزرسانی روی dev

```bash
ETEBAR_DATABASE_URL=postgresql://atlas:atlas@localhost:5432/etebar_db \
  cd apps/etebar && node_modules/.bin/tsx scripts/import-balance-sheet.ts \
    --file "/مسیر/به/ترازنامه.xlsx" \
    --year "1402=تراز 1402" --year "1403=تراز1403 " --year "1404=تراز 1404" \
    --out /home/saeed/داده/etebar/balance-sheet-growth-1402-1404.json \
    --write-db
```

## به‌روزرسانی روی prod

**گام ۱ — ساخت SQL روی dev (بدون اتصال به prod):**

```bash
cd apps/etebar && node_modules/.bin/tsx scripts/import-balance-sheet.ts \
  --file "/مسیر/به/ترازنامه.xlsx" \
  --year "1402=تراز 1402" --year "1403=تراز1403 " --year "1404=تراز 1404" \
  --sql-out /home/saeed/داده/etebar/balance-sheet-growth-1402-1404.sql
```

**گام ۲ — انتقال و اجرا روی prod:**

```bash
# بکاپ پیش از تغییر (ضروری)
ssh -F ~/.claude/jobs/66438afd/tmp/ssh.cfg tav \
  "sudo -n docker exec atlas-postgres-prod pg_dump -U atlas -d etebar_db -t 'SystemSetting' > /tmp/SystemSetting-backup-\$(date +%Y%m%dT%H%M%S).sql"

# انتقال فایل SQL
scp -F ~/.claude/jobs/66438afd/tmp/ssh.cfg \
  /home/saeed/داده/etebar/balance-sheet-growth-1402-1404.sql \
  tav:/tmp/balance-sheet-growth.sql

# اجرا
ssh -F ~/.claude/jobs/66438afd/tmp/ssh.cfg tav \
  "sudo -n docker exec -i atlas-postgres-prod psql -U atlas -d etebar_db < /tmp/balance-sheet-growth.sql"
```

## نکته‌ی مهم — git

فایل‌های xlsx، JSON و SQL **نباید** در مخزن برود:

- xlsx: داده‌ی مالی واقعی
- JSON: مشتق از xlsx (محاسبه‌شده)
- SQL: مشتق از JSON (محاسبه‌شده)

همه در `/home/saeed/داده/etebar/` نگه داشته می‌شوند (خارج از مخزن).
