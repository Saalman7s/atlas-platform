# دیپلوی bazaar روی سرور on-premise تعاونی

> دستور کار کامل و خودبسنده. قبل از هر کاری کل این فایل را بخوان.
> **به‌روزرسانی ۱۴۰۵/۰۶/۰۶:** دیپلوی انجام و تأیید شد. سرور اکنون فایل ردیابی‌شدهٔ
> `docker-compose.etebar-onprem.yml` را اجرا می‌کند (قبلاً یک نسخهٔ محلیِ خارج از گیت بود).
>
> وضعیت سرور در ۱۴۰۵/۰۶/۰۶ (2026-08-28) بررسی شده — فرض نکن عوض شده، ولی
> چیزی که اینجا «انجام شده ✅» علامت خورده را دوباره انجام نده.
>
> ⚠️ **۱۴۰۵/۰۶/۲۲:** alias دسترسی `etebar-onprem` حذف/تغییر نام داد و دیگر
> resolve نمی‌شود. دستورهای `ssh etebar-onprem` زیر به `ssh tavonigas-remote`
> به‌روز شدند (از راه تونل وایرگارد؛ در خودِ شبکهٔ تعاونی: `tavonigas-local`).

## وضعیت فعلی — بررسی‌شده

| مورد | مقدار |
|---|---|
| دسترسی | `ssh tavonigas-remote` (کاربر `atlas`، سرور `server01-tavonigas`) |
| IP شبکهٔ محلی | `192.168.100.70` |
| مسیر دیپلوی روی سرور | `/home/atlas/projects/atlas-platform` |
| ⚠️ آن مسیر گیت **نیست** | فقط فایل‌های کپی‌شده‌اند — `git pull` وجود ندارد، فایل‌ها باید با scp/rsync منتقل شوند |
| ⚠️ رجیستری | `registry.aatilis.ir` پاسخ `502` می‌دهد — **در دسترس نیست**. هرگز `docker pull` نزن؛ ایمیج از لپ‌تاپ منتقل می‌شود |
| منابع سرور | ۶ هسته، ۱۵ گیگ رم، ۶۵ گیگ دیسک آزاد |
| پورت ۳۰۰۷ | آزاد |
| در حال اجرا | `atlas-etebar-prod`، `atlas-postgres-prod`، `atlas-redis-prod`، `atlas-minio-prod` — همه healthy |

**از قبل انجام شده — تکرار نکن:**
- ✅ دیتابیس `bazaar_db` در `atlas-postgres-prod` ساخته شده
- ✅ `BAZAAR_DATABASE_URL` و `BAZAAR_NEXTAUTH_URL=http://192.168.100.70:3007` در `.env.production` سرور اضافه شده
- ✅ بک‌آپ env گرفته شده: `.env.production.bak-before-bazaar-20260828_103125`
- **`.env.production` را دست نزن** — درست است.

---

## کارها، به همین ترتیب

### ۱. روی لپ‌تاپ — بلاک bazaar به entrypoint اضافه کن

`docker/prod/entrypoint.sh` برای هر اپ یک بلاک `if [ "$APP_NAME" = ... ]` دارد که migration
می‌زند. بلاک `bazaar` را بعد از بلاک `aatilis-panel` اضافه کن، دقیقاً هم‌شکل بلاک `mizban`
(که هم migrate می‌کند هم seed-prod را صدا می‌زند):

- `resolve_failed_migrations ./prisma.config.bazaar.ts`
- `prisma migrate deploy --config=./prisma.config.bazaar.ts`
- سپس `node ./prisma/bazaar/seed-prod.js` با `BAZAAR_DATABASE_URL` در محیط

**بدون این، کانتینر روی دیتابیس خالی بالا می‌آید و کرش می‌کند.**

### ۲. روی لپ‌تاپ — `seed-prod.js` برای bazaar بنویس

مسیر: `packages/core/database/prisma/bazaar/seed-prod.js`
عیناً از `packages/core/database/prisma/mizban/seed-prod.js` کپی و تطبیق بده:

- CommonJS خالص با `require` — ایمیج پروداکشن هیچ TS toolchain ندارد، پس `seed.ts` (که `tsx`
  می‌خواهد) به‌درد نمی‌خورد
- از `@prisma/bazaar-client` و متغیر `BAZAAR_DATABASE_URL`
- **idempotent**: اگر کاربری با نقش `SUPER_ADMIN` هست، هیچ کاری نکند و رمز موجود را عوض نکند
- اگر نبود: سازمان «آتیلیس» (slug `aatilis`) و کاربر ادمین با **رمز تصادفی** بسازد و رمز را
  در لاگ چاپ کند
- ⚠️ رمز توسعه‌ی `CHANGE-ME-bazaar-init` (در `seed.ts`) را به پروداکشن نبر

### ۳. روی لپ‌تاپ — سرویس bazaar را به compose پروداکشن اضافه کن

فایل روی سرور یک نسخهٔ **کوچک‌شده** است: فقط `etebar` + `db` + `redis` + `minio`، و
`profiles:` هم ندارد. اول بخوانش:

```bash
ssh tavonigas-remote 'cat /home/atlas/projects/atlas-platform/docker-compose.etebar-onprem.yml'
```

بلاک `bazaar` را هم‌شکل بلاک `etebar` همان فایل بنویس، با این تفاوت‌ها:

- `image: atlas/bazaar:local` و `pull_policy: never` — نه `registry.aatilis.ir`، چون رجیستری
  در دسترس نیست و هر تلاش برای pull شکست می‌خورد
- `APP_NAME: bazaar`
- `BAZAAR_DATABASE_URL: "${BAZAAR_DATABASE_URL}"`
- `NEXTAUTH_URL: "${BAZAAR_NEXTAUTH_URL}"`
- `NEXTAUTH_SECRET: "${NEXTAUTH_SECRET}"`
- `ports: - "0.0.0.0:3007:3000"` — برخلاف etebar که روی `127.0.0.1` بسته شده (چون nginx
  پروکسی‌اش می‌کند)، bazaar باید مستقیم از شبکهٔ محلی در دسترس باشد
- `depends_on: db` با شرط `service_healthy`، همان network و healthcheck و logging بلاک etebar

### ۴. روی لپ‌تاپ — ایمیج را build کن

```bash
docker build -f docker/prod/Dockerfile --build-arg APP_NAME=bazaar -t atlas/bazaar:local .
```

`docker/prod/Dockerfile` کاملاً generic است (`ARG APP_NAME`) و schema و `prisma.config` و
migrations اپ را خودش داخل ایمیج کپی می‌کند. build طولانی است. اگر خطا داد، لاگ کامل را
بخوان و رفع کن — حدس نزن.

### ۵. انتقال ایمیج به سرور

```bash
docker save atlas/bazaar:local | gzip | ssh tavonigas-remote 'gunzip | docker load'
```

ایمیج مشابه etebar حدود ۹۰۰ مگ است (فشرده حدود ۳۰۰ مگ). بعدش تأیید کن واقعاً رسیده:

```bash
ssh tavonigas-remote 'docker images | grep bazaar'
```

### ۶. کپی فایل‌های تغییرکرده به سرور

`docker-compose.etebar-onprem.yml` به‌روزشده و پوشهٔ `docker/` را به
`/home/atlas/projects/atlas-platform/` کپی کن.
**قبل از رونویسی حتماً از فایل فعلی سرور بک‌آپ بگیر** (الگوی `.bak-<تاریخ>` که سرور از قبل دارد).
`.env.production` را دست نزن.

### ۷. بالا آوردن

```bash
ssh tavonigas-remote 'cd /home/atlas/projects/atlas-platform && docker compose -f docker-compose.etebar-onprem.yml --env-file .env.production up -d --no-build bazaar'
```

⚠️ `--remove-orphans` نزن، و `up` را بدون نام سرویس نزن — هر دو etebar را می‌خوابانند.

### ۸. تأیید واقعی — نه فرض

- `docker logs atlas-bazaar-prod` — migration باید واقعاً اجرا شده و رمز ادمین چاپ شده باشد.
  **رمز را به کاربر گزارش بده.**
- جدول‌ها واقعاً ساخته شده‌اند:
  `docker exec atlas-postgres-prod psql -U atlas -d bazaar_db -c '\dt'`
- از خود سرور: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3007/api/health` → ۲۰۰
- **از لپ‌تاپ روی شبکهٔ محلی**:
  `curl -s -o /dev/null -w "%{http_code}" http://192.168.100.70:3007/api/health` → ۲۰۰
  (مهم‌ترین تست — بستن پورت روی `0.0.0.0` را ثابت می‌کند)
- etebar آسیب ندیده: `docker ps | grep etebar` باید **همان uptime قبلی** را نشان دهد
  (یعنی ری‌استارت نشده) و `curl http://127.0.0.1:3012/api/health` → ۲۰۰

---

## قواعد

- فقط فایل‌های خودت را کامیت کن: `docker/prod/entrypoint.sh`،
  `packages/core/database/prisma/bazaar/seed-prod.js`، `docker-compose.etebar-onprem.yml`.
  درخت کاری این مخزن پر از تغییرات ناتمام نامرتبط است — قبل از stage حتماً `git status` بزن.
  `pnpm-lock.yaml` را دست نزن. کامیت اضافی یا تمیزکاری نزن.
- **سرور پروداکشن است.** هر دستوری که ممکن است etebar را قطع کند، اول از کاربر اجازه بگیر.
- اگر چیزی طبق انتظار پیش نرفت، صادقانه گزارش بده — «انجام شد» ننویس مگر واقعاً تأیید کرده باشی.

## نکتهٔ باز — اسکن با دوربین

روی `http://192.168.100.70:3007` مبدأ امن نیست، پس `getUserMedia` کار نمی‌کند و اسکن با
دوربین گوشی غیرفعال است (کامپوننت `barcode-scan-dialog.tsx` این را تشخیص می‌دهد و پیام
فارسی می‌دهد، کرش نمی‌کند). بارکدخوان USB و ورود دستی کاملاً کار می‌کنند.
nginx و Let's Encrypt از قبل روی سرور هستند (`etebar.tavonigas.ir`)، پس هر وقت دوربین لازم
شد می‌شود یک vhost با ساب‌دامنه اضافه کرد. **جزو این تسک نیست** — بدون درخواست صریح انجامش نده.
