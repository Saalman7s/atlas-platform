# دیپلوی KalaPix روی سرور on-premise تعاونی

> **تاریخ:** ۱۴۰۵/۰۶/۰۹ (2026-08-31)
> **تغییر مقصد:** پروداکشن کالاپیکس قرار بود روی «بنیاد رشد» برود
> (`ROADMAP.md` فاز ۸). به تصمیم سعید مقصد به همین سرور تعاونی
> (`server01-tavonigas`) تغییر کرد — همان سروری که `etebar` و `bazaar` رویش زنده‌اند.
>
> این سند تا پیش از این وجود نداشت: فاز ۸ فقط کد و build ایمیج را پوشش می‌داد و
> دستور دیپلوی جایی نوشته نشده بود. اسکریپت خودکارش:
> [`scripts/deploy/deploy-kalapix-onprem.sh`](../../../scripts/deploy/deploy-kalapix-onprem.sh)

---

## 🔴 دو تصمیم امنیتی که در این دیپلوی گرفته شد

### ۱. داشبورد روی `127.0.0.1` بسته است، نه شبکهٔ محلی

**`apps/kalapix` هیچ احراز هویتی ندارد** — نه NextAuth، نه صفحهٔ ورود، نه
`app/api/auth`. (تأیید شد: مسیر auth اصلاً وجود ندارد.) این برخلاف `bazaar` است که
NextAuth کامل دارد و به همین دلیل روی `0.0.0.0` منتشر شده.

باز کردن کالاپیکس روی شبکهٔ تعاونی یعنی هر کسی روی آن شبکه به یک پنل مدیریت بدون
رمز می‌رسد که خط لولهٔ تصاویر محصول و اتصال به فروشگاه ووکامرس را کنترل می‌کند.
پس عمداً فقط روی لوکال‌هاست سرور باز است.

**دسترسی از لپ‌تاپ:**

```bash
ssh -L 3018:127.0.0.1:3018 etebar-onprem
# سپس در مرورگر: http://localhost:3018
```

**برای برداشتن این محدودیت اول باید auth اضافه شود** — نه فقط پورت عوض شود.
تصمیم باز، در [`NOTES.md`](../NOTES.md) ثبت شده.

### ۲. `ENABLE_KALAPIX_WATCHERS=false` می‌ماند

روشن‌کردنش دو job تکرارشوندهٔ زندهٔ BullMQ را فعال می‌کند
(`image-fetch-watcher`, `wecobox-bulk-watcher`) که به سایت‌های شخص‌ثالث fetch می‌زنند
و روی فروشگاه واقعی `o2-market.ir` می‌نویسند — همان کلاس اکشنی که حادثهٔ فاز ۷ را
ساخت (شرح کامل در `ROADMAP.md`).

**این یک تصمیم جدا و صریح است، نه بخشی از دیپلوی روتین.** روشن‌کردنش:

```bash
ssh etebar-onprem
cd /home/atlas/projects/atlas-platform
sed -i 's/^ENABLE_KALAPIX_WATCHERS=false/ENABLE_KALAPIX_WATCHERS=true/' .env.production
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --no-build kalapix-worker
```

---

## وضعیت سرور — بررسی‌شده در ۱۴۰۵/۰۶/۰۹

| مورد | مقدار |
|---|---|
| دسترسی | `ssh etebar-onprem` (کاربر `atlas`) |
| IP شبکهٔ محلی | `192.168.100.70` |
| مسیر روی سرور | `/home/atlas/projects/atlas-platform` — **گیت نیست**، فایل‌ها با rsync/scp می‌روند |
| رجیستری | `registry.aatilis.ir` در دسترس نیست (۵۰۲) — ایمیج‌ها با `docker save \| ssh \| docker load` منتقل می‌شوند |
| منابع | ۶ هسته، ۱۵ گیگ رم، ~۶۴ گیگ دیسک آزاد |
| زنده از قبل | `atlas-etebar-prod`، `atlas-bazaar-prod`، `atlas-postgres-prod`، `atlas-redis-prod`، `atlas-minio-prod` |

**زیرساخت مشترک است:** کالاپیکس از همان `db`/`redis`/`minio` که برای etebar بالا
بودند استفاده می‌کند. هیچ سرویس جدید زیرساختی اضافه نمی‌شود و **هیچ سرویس موجودی
ری‌استارت نمی‌شود** — دیپلوی کاملاً افزایشی است.

**انجام‌شده در این نشست:**
- ✅ دیتابیس `kalapix_db` روی `atlas-postgres-prod` ساخته شد
- ✅ متغیرهای `KALAPIX_*` به `.env.production` اضافه شد (بک‌آپ:
  `.env.production.bak-before-kalapix-<تاریخ>`)
- ✅ سه بلاک سرویس به `docker-compose.etebar-onprem.yml` اضافه شد

---

## پورت‌ها

| سرویس | پورت | انتشار |
|---|---|---|
| `kalapix` (داشبورد) | 3018 | `127.0.0.1` — تونل SSH لازم است |
| `kalapix-api` | 4020 | `127.0.0.1` |
| `kalapix-worker` | — | بدون پورت (worker پس‌زمینه) |

پورت‌های گرفته‌شدهٔ قبلی روی این سرور: `3007` (bazaar)، `3012` (etebar)، `9011` (کنسول minio).

---

## اجرا

```bash
# روی لپ‌تاپ، در شبکهٔ تعاونی
./scripts/deploy/deploy-kalapix-onprem.sh            # build + انتقال + بالا آوردن + تأیید
./scripts/deploy/deploy-kalapix-onprem.sh --no-build # ایمیج‌های موجود محلی
```

### مراحلی که اسکریپت انجام می‌دهد

۱. build سه ایمیج (`atlas/kalapix:local`، `atlas/kalapix-api:local`، `atlas/kalapix-worker:local`)
۲. انتقال با `docker save | ssh | docker load` و **تأیید برابری ID** روی سرور
۳. گرفتن baseline از زمان شروع `atlas-etebar-prod` و `atlas-bazaar-prod`
۴. بک‌آپ و کپی `docker-compose.prod.yml` و `docker/`
۵. `up -d --no-build kalapix-api kalapix-worker kalapix` — **scope شده به همین سه سرویس**
۶. تأیید: جدول‌های `kalapix_db`، سلامت API، سلامت داشبورد، و این‌که etebar/bazaar
   ری‌استارت **نشده‌اند** (مقایسهٔ `StartedAt` با baseline)

> ⚠️ هرگز `--remove-orphans` نزن و `up` را بدون نام سرویس اجرا نکن — هر دو
> etebar و bazaar را می‌خوابانند.

---

## تلهٔ build: ایمیج پایهٔ Playwright

`docker/prod/Dockerfile.kalapix-worker` روی `mcr.microsoft.com/playwright:v1.49.0-noble`
سوار است. این آدرس از ایران با `connection refused` رد می‌شود و build را می‌شکند
(در همین نشست یک بار رخ داد). دو راه:

```bash
# ۱) اگر اینترنت پایدار شد، فقط ایمیج پایه را جدا بکش و بعد build کن
docker pull mcr.microsoft.com/playwright:v1.49.0-noble

# ۲) اگر ایمیج پایه از قبل محلی هست، build خودش از کش استفاده می‌کند
docker images | grep playwright
```

⚠️ تگ `v1.49.0` باید **دقیقاً** با نسخهٔ پکیج npm `playwright` در
`packages/core/scraper/package.json` یکی بماند — Playwright نسخهٔ کتابخانه را به
نسخهٔ مرورگرهای داخل ایمیج گره می‌زند.

---

## تلهٔ دیسک

build سه ایمیج (به‌خصوص ورکر با مرورگرها) کش build داکر را به‌شدت بزرگ می‌کند. در
همین نشست دیسک لپ‌تاپ ۱۰۰٪ پر شد و build شکست. پیش از شروع:

```bash
docker system df
docker builder prune -af   # فقط کش build — به ایمیج‌ها و volumeها دست نمی‌زند
```

⚠️ `docker system prune --volumes` نزن — volumeهای dev شامل دیتابیس‌های محلی‌اند.

---

## MinIO — نکتهٔ باز

پورت ۹۰۰۰ مینیو روی این سرور اصلاً به هاست publish نشده (فقط کنسولش روی
`127.0.0.1:9011`). یعنی URL عمومی تصاویر از مرورگر باز نمی‌شود.

**فعلاً مشکلی ایجاد نمی‌کند** چون فاز ۲ (انتقال تصاویر به MinIO) هنوز اجرا نشده و
باکت خالی است. ولی **پیش از اجرای فاز ۲ باید تصمیم گرفته شود** — گزینه‌ها در
[`NOTES.md`](../NOTES.md).

عمداً در این دیپلوی به سرویس `minio` دست زده نشد: اضافه‌کردن یک port mapping یعنی
recreate شدن آن کانتینر، و `etebar` از همان مینیو برای آپلود فایل استفاده می‌کند.

---

## تأیید دستی پس از دیپلوی

```bash
# جدول‌های kalapix_db
ssh etebar-onprem 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -c "\dt"'

# سلامت API از خود سرور
ssh etebar-onprem 'curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:4020/health'

# داشبورد از راه تونل
ssh -L 3018:127.0.0.1:3018 etebar-onprem
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3018/api/health

# ورکر بالا و بدون کرش
ssh etebar-onprem 'docker logs atlas-kalapix-worker-prod --tail 30'

# etebar و bazaar دست‌نخورده
ssh etebar-onprem 'docker ps --format "{{.Names}}\t{{.Status}}" | grep -E "etebar|bazaar"'
```

---

## کارهای باقی‌مانده (خارج از این دیپلوی)

طبق `ROADMAP.md` فاز ۸، این‌ها هنوز باز و **عمداً موکول‌شده‌اند**:

- معیار پذیرش رسمی فاز ۸: یک چرخهٔ کامل `fetch → approve → sync` روی پروداکشن
- روشن‌کردن `ENABLE_KALAPIX_WATCHERS` (تصمیم جدا — بالا)
- بازنشستگی دو سرویس systemd (`kalapix-image-watcher`, `kalapix-wecobox-watcher`)
  که هنوز روی ماشین قدیمی `active (running)` هستند
- آرشیو مخزن پایتون `/home/saeed/projects/kalapix`
- افزودن احراز هویت به داشبورد، پیش از باز کردنش روی شبکه
