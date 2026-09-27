# نقطهٔ بازگشت روی prod — پیش از مهاجرت داده ۱۴۰۵/۰۷/۰۲ (2026-09-24)

> ⚠️ **زیرساخت روی ۱۴۰۵/۰۷/۰۵ تغییر کرد.** این سند گزارش کاری‌ای از ۲۶ سپتامبر است. برای تاپولوژی جدید [`deployment/ONPREM.md`](./ONPREM.md) را ببینید.

> کارت ۴ از [`docs/kalapix/tasks/closeout/PACK.md`](../tasks/closeout/PACK.md).
> این سند **فقط ثبت وضعیت پیش از مهاجرت + ساخت نقطهٔ بازگشت** است. هیچ
> کانتینری ری‌استارت نشد، هیچ build ای انجام نشد، هیچ چیزی deploy نشد.
> دسترسی از راه `ssh tavonigas-local` (192.168.100.70) — `tavonigas-remote`
> (تونل وایرگارد) همان روز timeout بود.

## ⚠️ توالی کارت‌ها که این سند در آن نشسته

ترتیب فعال همان روز عوض شد: **۴ → ۷ → ۱۳ → ۸**. کارت ۵ (رساندن کد به prod با
build روی سرور) و کارت‌های ۶/۹/۱۱/۱۲ **آن روز اجرا نشدند** — فقط دیتا (دیتابیس
و بعداً باکت تصاویر) منتقل شد، از راه LAN تعاونی، نه تونل.

**با این‌حال هر سه تگ ایمیج زیر زده شدند**، با اینکه دلیل اصلی‌شان (rollback ی
کارت ۵) آن روز موضوعیت نداشت: تگ‌زدن ارزان است، و اگر کارت ۵ روزی دیگر از راه
تونل اجرا شود، آن نشست این پنجره را ندارد که ایمیج build‌شدهٔ ۲۰۲۶-۰۸-۳۱ را قبل
از این‌که `docker image prune -f` ی خودِ `deploy-onprem-remote.sh` حذفش کند نجات
دهد. این عمداً «زودتر از نیاز» انجام شد.

---

## کارهای انجام‌شده روی سرور

### ۱. تگ‌زدن ایمیج‌های فعلی (نقطهٔ بازگشت کارت ۵)

```
ssh tavonigas-local 'docker tag atlas/kalapix:local        atlas/kalapix:pre-1405-07-02
                      docker tag atlas/kalapix-api:local    atlas/kalapix-api:pre-1405-07-02
                      docker tag atlas/kalapix-worker:local atlas/kalapix-worker:pre-1405-07-02'
```

نتیجه (`docker images --format "{{.Repository}}:{{.Tag}}" | grep pre-1405-07-02`):

```
atlas/kalapix-worker:pre-1405-07-02
atlas/kalapix:pre-1405-07-02
atlas/kalapix-api:pre-1405-07-02
```

سه تگ، هر سه موجود.

### ۲. بکاپ `kalapix_db` (حتی با اینکه «خالی» فرض می‌شود)

```
ssh tavonigas-local 'mkdir -p /home/atlas/backups
  docker exec atlas-postgres-prod pg_dump -U atlas -Fc kalapix_db \
    > /home/atlas/backups/kalapix_db-pre-1405-07-02.dump'
```

نتیجه: `/home/atlas/backups/kalapix_db-pre-1405-07-02.dump` — **۶۴٬۷۲۹ بایت**،
`file` آن را `PostgreSQL custom database dump - v1.16-0` تشخیص داد. غیرصفر است
چون شمای دیتابیس (جدول‌ها، migrationها) حتی بدون رکورد داده هم فضا می‌گیرد.

### ۳. بکاپ `.env.production`

```
ssh tavonigas-local 'cp /home/atlas/projects/atlas-platform/.env.production \
     /home/atlas/projects/atlas-platform/.env.production.bak-1405-07-02'
```

نتیجه: فایل بکاپ با همان اندازهٔ مبدأ (۷۲۵۰ بایت) کنار اصلی روی سرور نشست.

> **محتوای این فایل در هیچ سندی نوشته نشده و نمی‌شود.** `.env.production` فقط
> روی سرور زندگی می‌کند، در هیچ مخزنی نیست. پایین‌تر فقط **نام کلیدها** آمده —
> برای این‌که اگر روزی فایل گم شد، معلوم باشد چه چیزی باید از `docker inspect`
> کانتینرهای در حال اجرا بازسازی شود (مسیر بازیابی‌ای که قبلاً یک بار جواب داده).

---

## وضعیت «پیش از» — ثبت‌شده ۱۴۰۵/۰۷/۰۲ (2026-09-24)

### دیسک و داکر

```
$ df -h /
Filesystem                         Size  Used Avail Use% Mounted on
/dev/mapper/ubuntu--vg-ubuntu--lv  114G   52G   58G  48% /

$ docker system df
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          14        8         15.68GB   5.716GB (36%)
Containers      8         8         237.6kB   0B (0%)
Local Volumes   4         3         122.9MB   0B (0%)
Build Cache     279       0         26.63GB   18.79GB
```

(`/` قبلاً همین روز با `lvextend` از ۸۹G/۳۲G‌آزاد به ۱۱۴G/۵۸G‌آزاد رسیده بود —
شرح در `PACK.md`، بخش «دیسک سرور تعاونی».)

### کانتینرها

```
$ docker ps --format "{{.Names}}\t{{.Status}}\t{{.CreatedAt}}"
atlas-etebar-prod            Up 46 hours (healthy)   2026-09-21 11:30:01 +0000 UTC
atlas-bazaar-prod            Up 46 hours (healthy)   2026-09-04 12:52:38 +0000 UTC
atlas-kalapix-worker-prod    Up 46 hours             2026-08-31 16:09:33 +0000 UTC
atlas-kalapix-prod           Up 46 hours (healthy)   2026-08-31 14:15:01 +0000 UTC
atlas-kalapix-api-prod       Up 46 hours (healthy)   2026-08-31 14:00:16 +0000 UTC
atlas-minio-prod             Up 46 hours (healthy)   2026-08-18 11:51:42 +0000 UTC
atlas-postgres-prod          Up 46 hours (healthy)   2026-08-18 11:51:27 +0000 UTC
atlas-redis-prod             Up 46 hours (healthy)   2026-08-18 11:51:27 +0000 UTC
```

هیچ‌کدام لمس نشد — همه در همان حالتی که پیش از این کارت بودند.

### دیتابیس `kalapix_db`

```
select count(*) from _prisma_migrations;   → 4

select migration_name from _prisma_migrations order by finished_at;
  20260823000001_init
  20260829173155_add_product_sources
  20260829173441_fix_taxonomy_map_unique_constraint
  20260830222025_add_undo_log
```

شمار سطر جدول‌های اصلی:

| جدول | شمار سطر |
|---|---|
| `products` | ۰ |
| `sites` | ۰ |
| `images` | ۰ |
| `store_products` | ۰ |
| `users` | جدول وجود ندارد (`relation "users" does not exist`) |
| `source_domains` | جدول وجود ندارد (`relation "source_domains" does not exist`) |

این با راستی‌آزمایی‌های قبلی (`۰۶/۲۶` و `۰۷/۰۲` بالای `PACK.md`) کاملاً هم‌خوان
است: prod دو migration (`add_user_auth`, `add_source_domains`) را ندارد و به
همین دلیل این دو جدول اصلاً وجود ندارند.

### باکت‌های MinIO

```
$ docker exec atlas-minio-prod mc ls local
[2026-06-19 10:16:30 UTC]     0B aip-assets/
[2026-06-19 10:17:25 UTC]     0B invoices/
[2026-07-20 18:33:19 UTC]     0B personnel/
```

باکت `kalapix-images` وجود ندارد — طبق انتظار.

### `.env.production` — فقط نام کلیدها (نه مقدار)

```
NODE_ENV, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB,
ETEBAR_DATABASE_URL, PAYROLL_DATABASE_URL, AI_PRINT_DATABASE_URL, AATILIS_DATABASE_URL,
NEXTAUTH_SECRET, ETEBAR_NEXTAUTH_URL, PAYROLL_NEXTAUTH_URL, AIPRINT_NEXTAUTH_URL, AATILIS_NEXTAUTH_URL,
REDIS_PASSWORD, MINIO_ROOT_USER, MINIO_ROOT_PASSWORD, AATILIS_MINIO_BUCKET,
SSH_HOST, SSH_PORT, SSH_USER, SSH_PRIVATE_KEY,
AAPANEL_URL, AAPANEL_API_KEY, AAPANEL_WWWROOT,
AATILIS_MAIN_SITE_URL, AATILIS_PANEL_BASE_DOMAIN, PHPMYADMIN_URL,
AIPRINT_DB_NAME, AIPRINT_MINIO_BUCKET, AIPRINT_DEFAULT_TENANT_NAME, AIPRINT_DEFAULT_TENANT_SLUG,
AIPRINT_API_TOKEN, AIPRINT_WEBHOOK_SECRET, AIPRINT_AI_PROVIDER_MOCK, AIPRINT_PUBLIC_API_BASE_URL,
OPENAI_API_KEY, OPENAI_MODEL, STABILITY_API_KEY, GEMINI_API_KEY, GEMINI_MODEL,
GAPGPT_API_KEY, GAPGPT_BASE_URL, GAPGPT_BASE_URLS, GAPGPT_MODEL, GAPGPT_IMAGE_SIZE, GAPGPT_TIMEOUT_MS,
WORDPRESS_DB_NAME, WORDPRESS_DB_USER, WORDPRESS_DB_PASSWORD, WORDPRESS_DB_ROOT_PASSWORD,
PAYROLL_SMS_API_KEY, PAYROLL_SMS_LINE_NUMBER, PAYROLL_SMS_TEMPLATE_ID, PAYROLL_SMS_DEV_MODE, PAYROLL_SMS_API_URL,
AIPP_ENCRYPTION_KEY, AIPP_ADMIN_TOKEN,
BAZAAR_DATABASE_URL, BAZAAR_NEXTAUTH_URL,
KALAPIX_DATABASE_URL, KALAPIX_NEXTAUTH_URL, KALAPIX_MINIO_BUCKET, ENABLE_KALAPIX_WATCHERS,
ETEBAR_SMS_DEV_MODE, ETEBAR_SMS_LINE_NUMBER, ETEBAR_ZIBAL_MERCHANT, ETEBAR_SMS_API_URL,
ETEBAR_SMS_TEMPLATE_ID, ETEBAR_SMS_API_KEY, ETEBAR_KYC_PROVIDER, ETEBAR_ZOHAL_TOKEN
```

(همهٔ اپ‌های روی همین سرور یک `.env.production` مشترک دارند — کالاپیکس فقط
سه‌تای `KALAPIX_*` را مصرف می‌کند، بقیه مال `etebar`/`bazaar`/سرویس‌های دیگر است.)

### `sudo -n`

`sudo -n true` روی کاربر `atlas` بدون درخواست رمز موفق بود — طبق فرض کارت
تأیید شد.

---

## تست پذیرش

```
$ ssh tavonigas-local 'ls -l /home/atlas/backups/kalapix_db-pre-1405-07-02.dump; \
    docker images --format "{{.Repository}}:{{.Tag}}" | grep -c pre-1405-07-02'
-rw-rw-r-- 1 atlas atlas 64729 Sep 24 10:03 /home/atlas/backups/kalapix_db-pre-1405-07-02.dump
3
```

فایل dump با اندازهٔ غیرصفر (۶۴٬۷۲۹ بایت) موجود است **و** شمارش تگ‌های
`pre-1405-07-02` برابر `3` است. **قبول.**

---

## rollback

این کارت فقط اضافه کرده — چیزی برای برگشت نیست. اگر لازم شد:

```
ssh tavonigas-local 'rm /home/atlas/backups/kalapix_db-pre-1405-07-02.dump
  rm /home/atlas/projects/atlas-platform/.env.production.bak-1405-07-02
  docker rmi atlas/kalapix:pre-1405-07-02 atlas/kalapix-api:pre-1405-07-02 atlas/kalapix-worker:pre-1405-07-02'
```

**بازیابی از این نقطه (اگر کارت ۷ چیزی را خراب کرد):**

```
ssh tavonigas-local 'docker exec -i atlas-postgres-prod pg_restore -U atlas -d kalapix_db \
  --clean --if-exists < /home/atlas/backups/kalapix_db-pre-1405-07-02.dump'
```

(دیتابیس در آن لحظه «خالی» بود، پس بازیابی این dump عملاً یعنی برگشت به شمای
چهار-migrationی فعلی — نه بازگشت داده‌ای، چون داده‌ای نبود. ارزش این dump در
حفظ **دقیق همین شمای پیش از مهاجرت** است، برای مقایسه اگر migration ی کارت ۷
چیزی را نامتقارن اعمال کرد.)

---

## چیزی که کارت پیش‌بینی نکرده بود و می‌تواند کارت ۷ را بشکند

**دو migration ی غایب روی prod (`20260903230730_add_user_auth` و
`20260918022246_add_source_domains`) یعنی این dump شمایی متفاوت با dev دارد.**
کارت ۷ قرار است `kalapix_db` را از dev به prod منتقل کند («جایگزینی کامل»)، ولی
این سند فقط dump ی prod را نگه می‌دارد. اگر کارت ۷ به‌جای «drop و restore کامل
از dev dump» یک مسیر افزایشی/merge بزند، این dump به‌تنهایی برای rollback کافی
نیست چون شمای prod و دیتای dev با هم سازگار نبودند تا لحظهٔ مهاجرت. توصیه: کارت
۷ باید صراحتاً یک `DROP DATABASE` + `CREATE DATABASE` + `pg_restore` از dev
dump باشد (که PACK هم همین را برای کارت ۷ نوشته)، نه merge — و پیش از آن باید
یک `pg_dump` تازه از dev هم گرفته شود (این سند فقط طرف prod را پوشش داد).

