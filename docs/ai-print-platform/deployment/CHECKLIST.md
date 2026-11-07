# AI Print — Production Deploy Checklist

> آخرین بروزرسانی: ۱۴۰۵/۰۴/۱۴ | شامل تمام فازهای ۱ تا ۵ سند [`FINAL_MVP_TASKS.md`](../tasks/FINAL_MVP_TASKS.md) (تا commit `bebb465`)

---

## ۱. Build و Push Images

```bash
# از دایرکتوری root پروژه:
bash scripts/deploy/turbo-build.sh ai-print
bash scripts/deploy/turbo-build.sh ai-print-api
```

> ⚠️ نیاز به `.env.production` با مقدار `AIPRINT_PUBLIC_API_BASE_URL` برای build-arg

---

## ۲. Deploy روی سرور

```bash
# SSH به سرور
ssh -p 2488 193.151.145.132
cd ~/projects/atlas-platform

# Pull آخرین images
bash scripts/deploy.sh pull

# اجرای migrations
bash scripts/deploy.sh migrate

# Restart containers
bash scripts/deploy.sh up
```

یا یک‌جا:
```bash
bash scripts/deploy.sh all
```

> ⚠️ اگر این دیپلوی اولین بار بعد از ۱۴۰۵/۰۴/۱۰ است: قبل از `pull`/`up`، مطمئن شو `AIPP_ENCRYPTION_KEY` و `AIPP_ADMIN_TOKEN` در `.env.production` سرور ست شده‌اند (بخش ۷) — این دو متغیر تا این commit اصلاً به `docker-compose.prod.yml` وایر نشده بودند. `migrate` سه migration جدید (`add_tenant_provider_config`, `add_model_tier`, `add_default_provider`) را روی schema `ai-print` اعمال می‌کند.

---

## ۳. اولین بار (First-time setup)

### ۳.۱ تنظیم webhookUrl در DB
```bash
docker exec atlas-postgres-prod psql -U atlas -d aip_db -c \
  "UPDATE \"Tenant\" SET \"webhookUrl\"='https://YOUR-WP-DOMAIN/wp-json/aipp/v1/webhook' WHERE slug='default';"
```

> chaapica.ir: مقدار `https://chaapica.ir/wp-json/aipp/v1/webhook` ست شده است ✅

> ⚠️ **`webhookSecret` هم باید همینجا ست بشه، جدا از `webhookUrl`:** ستون `Tenant.webhookSecret` با seed اولیه مقدار پیش‌فرض `webhook-default` می‌گیرد که با `aipp_webhook_secret` واقعیِ پلاگین وردپرس (تنظیم‌شده در `chaapica.ir/wp-admin` → Settings → AI Print Platform) یکی نیست. تا وقتی این دو مقدار مچ نشوند، API webhookها را امضا می‌کند ولی وردپرس امضا را رد می‌کند (`HTTP 401` در لاگ `atlas-ai-print-api-prod`، بدون این‌که روی خودِ سفارش تأثیری بگذارد — سفارش کامل می‌شود ولی وردپرس هرگز مطلع نمی‌شود). قبل از هر first-time setup چک کن:
> ```bash
> docker exec atlas-postgres-prod psql -U atlas -d aip_db -c 'SELECT slug, "webhookSecret" FROM "Tenant";'
> # باید دقیقاً برابر باشد با:
> docker exec ... wp option get aipp_settings --allow-root   # فیلد webhook_secret
> ```
> اگر یکی نبودند:
> ```bash
> docker exec atlas-postgres-prod psql -U atlas -d aip_db -c \
>   "UPDATE \"Tenant\" SET \"webhookSecret\"='<مقدار واقعی از wp-admin>' WHERE slug='default';"
> ```

### ۳.۲ اجرای Seed (ایجاد کاربر admin)
از T5-5/T-05 به بعد، این مرحله در `scripts/deploy.sh` هم اضافه شده (روی سرور، داخل `reset_and_seed()`؛ برخلاف etebar/payroll هیچ `TRUNCATE`ای برای ai-print زده نمی‌شود چون seed خودش idempotent است):
```bash
ssh -p 2488 193.151.145.132
cd ~/projects/atlas-platform
bash scripts/deploy.sh reset-seed   # فقط بخش ai-print را seed می‌کند، upsert است، اجرای مجدد امن است
```
یا دستی (روش قبلی، هنوز معتبر):
```bash
# در دایرکتوری local پروژه:
node_modules/.pnpm/node_modules/.bin/esbuild packages/core/database/prisma/ai-print/seed.ts \
  --bundle --platform=node --target=node22 --format=cjs \
  --external:@prisma/ai-print-client \
  --outfile=/tmp/seed-ai-print-bundled.js

scp -P 2488 /tmp/seed-ai-print-bundled.js 193.151.145.132:/tmp/
ssh -p 2488 193.151.145.132 \
  "docker cp /tmp/seed-ai-print-bundled.js atlas-ai-print-api-prod:/app/seed.js && \
   docker exec atlas-ai-print-api-prod node /app/seed.js"
```

### ۳.۲.۱ فعال‌سازی محصولات (per-product، نه global و نه دسته‌بندی)
پلاگین ووکامرس ویژگی «چاپ هوشمند AI» (آپلود عکس + انتخاب سرویس + سطح ویرایش) را **فقط روی محصولاتی که صراحتاً تیک بخورند** نشان می‌دهد — کد این تصمیم را در `ProductFields::isAippProduct()` (`plugins/ai-print-wp/includes/WooCommerce/ProductFields.php`) از روی متای `_aipp_enabled` می‌خواند. فعال‌سازی بر اساس دسته‌بندی وجود ندارد (اگر لازم شد، یک تسک توسعه‌ی جداست).

برای هر محصول موردنظر:
1. ادمین ووکامرس → Products → ویرایش محصول
2. تب General (Product data) → تیک «سرویس چاپ هوشمند AI» (`_aipp_enabled`)
3. Update

> تصمیم اینکه کدام محصولات (مثلاً دسته‌بندی «چاپ عکس»، «آلبوم عکس دیجیتال»، «عکس پولاروید») باید فعال شوند با تیم محصول/فروش چاپیکاست؛ این چک‌لیست فقط مکانیزم فعال‌سازی را مستند می‌کند.

### ۳.۳ نصب WordPress Plugin
```bash
# ساخت آرشیو از سورس فعلی پلاگین (بدون فایل‌های dev)
cd plugins/ai-print-wp
tar czf /tmp/ai-print-wp.tar.gz --exclude='.git' .

# آپلود plugin
scp -P 2488 /tmp/ai-print-wp.tar.gz 193.151.145.132:/tmp/
ssh -p 2488 193.151.145.132 \
  "sudo tar xzf /tmp/ai-print-wp.tar.gz -C /tmp/ai-print-wp-new --one-top-level && \
   sudo cp -r /tmp/ai-print-wp-new/. /www/wwwroot/chaapica.ir/wp-content/plugins/ai-print-platform/ && \
   sudo chown -R www:www /www/wwwroot/chaapica.ir/wp-content/plugins/ai-print-platform/"

# فعال‌سازی با wp-cli (فقط اولین بار — روی نصب موجود این مرحله را رد کن، فایل‌ها جای‌گذاری می‌شوند و پلاگین از قبل active است)
cd /www/wwwroot/chaapica.ir
/www/server/php/83/bin/php /usr/local/bin/wp plugin activate ai-print-platform --allow-root
```

> ⚠️ نکته: برای wp-cli روی این سرور باید `/var/run/mysqld/mysqld.sock` → `/tmp/mysql.sock` symlink باشد.
> اگر وجود ندارد: `sudo mkdir -p /var/run/mysqld && sudo ln -sf /tmp/mysql.sock /var/run/mysqld/mysqld.sock`

> **به‌روزرسانی نصب موجود (نه first-time):** از دیپلوی قبلی (۱۴۰۵/۰۴/۱۰) تا الان، فاز ۱ کامل (اتصال native ووکامرس: product→cart→checkout→پرداخت→واترمارک→HQ)، T5-3 (source of truth سرویس‌ها) و T5-4 (پاکسازی دیباگ خروجی) روی پلاگین تغییر داده‌اند — یعنی جایگزینی فایل‌های پلاگین **الزامی** است، صرفاً upload اولیه نیست. `php -l` را روی فایل‌های تغییریافته قبل از آپلود اجرا کن (`plugins/ai-print-wp/includes/**/*.php`).

### ۳.۴ تنظیم Plugin در WordPress Admin
در `chaapica.ir/wp-admin` → Settings → AI Print Platform:
- **API URL:** `http://127.0.0.1:4010`
- **API Token:** مقدار `AIPRINT_API_TOKEN` از `.env.production`
- **Webhook Secret:** مقدار `AIPRINT_WEBHOOK_SECRET` از `.env.production`

---

## ۴. Health Check

```bash
# API
curl -s http://127.0.0.1:4010/api/v1/health/live
# → {"ok":true,"service":"api","timestamp":"..."}

# Dashboard
curl -o /dev/null -w "%{http_code}" http://127.0.0.1:3014/
# → 307 (redirect به login)

# وضعیت containers
docker ps --format 'table {{.Names}}\t{{.Status}}' | grep ai-print
# → atlas-ai-print-api-prod   Up X hours (healthy)
# → atlas-ai-print-prod       Up X hours (healthy)
```

---

## ۵. Smoke Test (E2E)

```bash
API_BASE=https://api.ai.aatilis.ir TOKEN=YOUR-PROD-TOKEN \
  bash services/ai-print-api/scripts/smoke-e2e.sh
```

| مرحله | Endpoint | نتیجه مورد انتظار |
|-------|----------|-------------------|
| Health | `GET /api/v1/health/live` | `{"ok":true}` |
| Auth | `GET /api/v1/auth/test` | `{"success":true}` |
| Upload | `POST /api/v1/orders/upload` | `{"fileKey":"..."}` |
| Order | `POST /api/v1/orders` | `{"id":"...","status":"PENDING"}` |
| Process | poll status | `PREVIEW_READY` در کمتر از ۳ ثانیه |
| Release | `POST /api/v1/orders/:id/release` | `PRINT_READY` + TIFF URL |
| Webhook | WP callback | ذخیره در WP DB |

---

## ۶. Nginx Config

### `ai.aatilis.ir` (Dashboard — port 3014)
```nginx
server {
    listen 80;
    server_name ai.aatilis.ir;
    location / {
        proxy_pass http://127.0.0.1:3014;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

### `api.ai.aatilis.ir` (API — port 4010)
```nginx
server {
    listen 80;
    server_name api.ai.aatilis.ir;
    client_max_body_size 50M;
    location / {
        proxy_pass http://127.0.0.1:4010;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

---

## ۷. متغیرهای `.env.production` ضروری

```bash
# AI Print Dashboard
AIPRINT_NEXTAUTH_URL=https://ai.aatilis.ir
AIPRINT_PUBLIC_API_BASE_URL=https://api.ai.aatilis.ir
AI_PRINT_DATABASE_URL=postgresql://...
AIPRINT_DB_NAME=aip_db

# AI Print API
AIPRINT_API_TOKEN=<token قوی>
AIPRINT_WEBHOOK_SECRET=<secret قوی>
AIPRINT_DEFAULT_TENANT_NAME=Default Tenant
AIPRINT_DEFAULT_TENANT_SLUG=default
AIPRINT_MINIO_BUCKET=aip-assets
AIPRINT_AI_PROVIDER_MOCK=false

# presigned URL های MinIO باید با آدرسی که مرورگر/webhook caller واقعاً به آن
# دسترسی دارد امضا شوند (نه هاست‌نیم داخلی داکر "minio") — minio.service.ts:33-45.
# دامنه موقت است (ai.aatilis.ir بعداً عوض می‌شود ⇒ فقط از این env، نه هاردکود).
AIPRINT_MINIO_PUBLIC_ENDPOINT=files.ai.aatilis.ir
AIPRINT_MINIO_PUBLIC_PORT=443
AIPRINT_MINIO_PUBLIC_USE_SSL=true

# جدید — فاز ۴ (S4-1) و فاز ۲ (B2-2)، در docker-compose.prod.yml وایر شده‌اند
# بدون این دو، سرویس رمزنگاری کلید پرووایدر بی‌صدا از کلید پیش‌فرض ناامن dev استفاده می‌کند
# و صفحات مدیریت tenant در داشبورد (dashboard/tenants) با ۴۰۱ شکست می‌خورند.
AIPP_ENCRYPTION_KEY=<رشته‌ی تصادفی قوی — با openssl rand -hex 32 بساز؛ بعد از تنظیم هرگز عوضش نکن، چون کلیدهای provider موجود دیگر decrypt نمی‌شوند>
AIPP_ADMIN_TOKEN=<رشته‌ی تصادفی قوی — با openssl rand -hex 32 بساز>

# AI Providers
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o
GAPGPT_API_KEY=...
GEMINI_API_KEY=...
```

---

## ۸. دیپلوی ۲۰۲۶-۰۷-۰۷ — کاهش حجم ایمیج + مایگریشن provider config

### حجم ایمیج (turbo prune + pnpm deploy)
`docker/prod/Dockerfile.api` قبلاً کل `node_modules` هوسته‌شده‌ی مونوریپو
(همه‌ی اپ‌ها: etebar, payroll, ai-print, mizban) را در ایمیج پروداکشن کپی می‌کرد.
با اضافه‌شدن استیج `pruner` (`turbo prune @atlas/ai-print-api --docker`) که فقط
dependency closure واقعی سرویس را جدا می‌کند، و تغییر runner از `node:22-bookworm`
به `node:22-bookworm-slim`:

| ایمیج | قبل | بعد |
|-------|-----|-----|
| `ai-print-api` | ۴.۵GB | ۶۳۶MB |
| `ai-print` (dashboard) | — | ۵۵۰MB |

### مایگریشن‌ها
وضعیت قبل از دیپلوی: `_prisma_migrations` روی سه مایگریشن قدیمی
(`20260220160040_init`, `20260221051948_v2_tenant_file_pricing`,
`20260221223000_phase12_input_file`) بود که در schema فعلی به یک مایگریشن
یکپارچه (`20260407000001_init`) squash شده‌اند.

اجرا شد:
```bash
# 20260407000001_init از قبل applied بود (جلسه‌ی قبلی)
prisma migrate resolve --applied 20260408000001_add_tenant_and_orders --schema ./prisma/schema.prisma
prisma migrate deploy --schema ./prisma/schema.prisma
```
مایگریشن‌های واقعاً جدید که با `migrate deploy` اجرا شدند:
- `20260701000001_add_tenant_provider_config` → جدول `TenantProviderConfig`
- `20260701000002_add_model_tier` → ستون `Order.modelTier`
- `20260701000003_add_default_provider` → ستون `Tenant.defaultProvider`

تأیید شد که قبل از اجرا، جداول `Tenant`/`Order` از قبل در دیتابیس بودند (پس
resolve به‌جای اجرای مجدد صحیح بود)، و `TenantProviderConfig` قبلاً وجود نداشت.

### فیکس Healthcheck
سرور با ۵۱ کامیت عقب‌تر از `origin/main` بود؛ بعد از `git pull --ff-only`:
- `docker-compose.prod.yml`: healthcheck سرویس `ai-print-api` از `wget`
  (که در ایمیج bookworm-slim جدید وجود ندارد) به یک چک node-based تغییر کرده بود.
- healthcheck سرویس `ai-print` هم به `/api/health` تغییر کرده بود، اما
  middleware عمومی (`apps/ai-print/proxy.ts`) همه‌ی مسیرهای `/api/*` غیر از
  `/api/auth` را بدون session مسدود می‌کرد → این مسیر هم باید معاف می‌شد.
  فیکس: اضافه‌شدن `isApiHealth` (`pathname.startsWith("/api/health")`) به
  شرط معافیت در `proxy.ts`، مشابه `isApiAuth`.

### تأیید نهایی (روی سرور، ۲۰۲۶-۰۷-۰۷)
```
docker ps → atlas-ai-print-api-prod   Up (healthy)
            atlas-ai-print-prod       Up (healthy)

curl http://127.0.0.1:3014/api/health  → 200
curl http://127.0.0.1:4010/api/v1/health/live
  → {"ok":true,"service":"api","timestamp":"..."}
```

### نکته برای دیپلوی‌های بعدی
- سرور را قبل از هر دیپلوی جدی `git pull --ff-only` کن — عقب افتادن از
  `main` باعث شد فایل `docker-compose.prod.yml` روی سرور فیکس‌های healthcheck
  را نداشته باشد و باگ auth روی `/api/health` بی‌سروصدا فعال بماند.
- `docker compose up -d` به‌تنهایی ایمیج جدید را pull نمی‌کند؛ حتماً قبلش
  `docker compose pull <service>` بزن، وگرنه کانتینر با ایمیج قدیمی recreate می‌شود.

---

## ۹. دیپلوی ۲۰۲۶-۰۷-۲۷ — تست end-to-end واقعی روی چاپیکا، سه باگ production پیدا و فیکس شد

اولین باری که یک سفارش واقعی (نه فقط health check) روی چاپیکای production تست شد، مشخص شد **هیچ سفارشی تا آن لحظه کامل نشده بود** (`SELECT COUNT(*) FROM "Order"` صفر بود). سه باگ مستقل پیدا و فیکس شد:

1. **`spawn convert ENOENT` — همه‌ی سفارش‌ها FAILED می‌شدند.** استیج `runner` در `docker/prod/Dockerfile.api` از دیپلوی کاهش-حجم-ایمیج (۲۰۲۶-۰۷-۰۷، بخش ۸ بالا) دیگر `imagemagick` نصب نمی‌کرد، درحالی‌که [`cmyk-converter.ts`](../../../packages/ai-print/image-pipeline/src/cmyk-converter.ts) وقتی خروجی رنگ‌فضای `sharp` را CMYK تگ نمی‌کند (که همیشه همین‌طور بود) به باینری `convert` fallback می‌زند. فیکس: `imagemagick` به لیست `apt-get install` استیج runner اضافه شد.
2. **build داکر از یک checkout تازه همیشه شکست می‌خورد** (فقط به‌خاطر cache لایه‌ی builder مخفی مانده بود) — `@prisma/ai-print-client` وسط `pnpm turbo run build` توسط relink خودکار pnpm پاک می‌شد. جزئیات کامل و راه‌حل: [`docs/core/docker/DOCKER_BUILD_CHECKLIST.md`](../../core/docker/DOCKER_BUILD_CHECKLIST.md#۲-prisma-client-تولیدشده-در-node_modulesprisma--پاک-می‌شود-وسط-build-داکر--حل-شد-۲۰۲۶-۰۷-۲۷).
3. **Webhook همیشه `401`/timeout می‌گرفت.** دو علت جدا:
   - `Tenant.webhookSecret` هنوز مقدار seed پیش‌فرض بود، نه سکرت واقعی پلاگین وردپرس (جزئیات و فیکس در بخش ۳.۱ بالا).
   - سرور اشتراکی گاهی زیر بار سنگین کند می‌شد (تا ۱۳-۲۰ ثانیه response time) و timeout هر تلاش webhook فقط ۵ ثانیه بود؛ به ۱۵ ثانیه افزایش یافت (`packages/core/wp/src/index.ts`). علت خودِ بار سرور (نشتی zombie process، بی‌ربط به این تایم‌اوت) مستند شده در [`docs/core/docker/PID1_ZOMBIE_REAPING.md`](../../core/docker/PID1_ZOMBIE_REAPING.md).

بعد از هر سه فیکس، یک سفارش تست کامل end-to-end (upload → order → processing → `PREVIEW_READY` با TIFF واقعی CMYK 300dpi → webhook دریافت‌شده در `aipp_last_webhook` وردپرس) با موفقیت تأیید شد.

---

## ۱۰. دیپلوی ۱۴۰۵/۰۸/۱۳ — MinIO عمومی (`files.ai.aatilis.ir`) + لاگ webhook (AIP-M3، ناتمام)

روی سرور (`docker-compose.prod.yml`/`.env.production` محلی، نه گیت) انجام شد:
- `.env.production`: سه متغیر `AIPRINT_MINIO_PUBLIC_*` بالا اضافه شد.
- دو hunk کامیت `12e54184` (env سرویس `ai-print-api` + انتشار `127.0.0.1:9010:9000` روی سرویس `minio`)
  از قبل روی `docker-compose.prod.yml` سرور بود (جلسه‌ی AIP-M2، ۱۴۰۵/۰۸/۰۶)؛ با
  `docker compose config` برای هر دو سرویس تأیید شد.
- vhost nginx تازه `files.ai.aatilis.ir` (الگو: `wpdev-preview.uzify.ir.conf` — دستی، نه aaPanel GUI؛
  acme_v2.py ی خود aaPanel فقط renew/revoke را از CLI می‌پذیرد، نه صدور گواهی تازه) +
  گواهی Let's Encrypt با `certbot certonly --webroot` (مثل `panel.aatilis.ir`/`wpdev-preview.uzify.ir` —
  همان ابزار دوم که روی این سرور کنار aaPanel جاافتاده)؛ `nginx -t` + reload موفق.
  پروکسی به `127.0.0.1:9010` با `proxy_set_header Host $http_host` (امضای presigned به Host بسته است)،
  `client_max_body_size 512m`، `proxy_buffering off`.
- بکاپ: `/www/backup/aip-m3-1405-08-13/` (compose، `.env.production` مود ۶۰۰، `docker inspect` هر دو کانتینر).
  تگ rollback: `registry.aatilis.ir/atlas/ai-print-api:rollback-1405-08-13` (از `eff2b01dce68`، ایمیج در حال اجرا).

**ناتمام (AIP-M3/۲):** بیلد سوم (و آخرین مجاز) هم با همان `ECONNRESET` در همان نقطه شکست
(۱۷۳.۷ ثانیه، داخل `pnpm turbo run build --filter=@atlas/ai-print-api...`) شکست خورد —
`npx prisma generate` خودش موفق بود (`.prisma-engines/` + env varهای از قبل درست‌اند)؛
علت واقعی **تله‌متری خودِ turbo** بود: یک POST بی‌نتیجه (fire-and-forget) که روی شبکه‌ی
کند/محدودِ dev سوکت TLS را باز نگه می‌دارد تا reset شود، و Node با رفتار پیش‌فرض خودش
(unhandled rejection) پردازه را می‌کشد — نه کد prisma/pnpm. شاهد: گام هم‌ارز `turbo prune`
(بدون این بنر تله‌متری) هر سه بار فوری موفق بود؛ فقط `turbo run build` طولانی‌تر زنده می‌ماند
تا POST معلق بماند. فیکس در کامیت `ec57bdea` (`docker/prod/Dockerfile.api`):
`ENV TURBO_TELEMETRY_DISABLED=1` در هر دو stage (pruner و builder). **تأییدنشده با بیلد
چهارم** — کارت سقف ۳ بیلد را گذاشته بود و هر سه مصرف شد؛ ادامه: یک بیلد با این فیکس امتحان
کن؛ موفق شد ⇒ قدم ۵ تا ۱۰ کارت AIP-M3/۲ (push، `up -d --no-deps minio`/`ai-print-api`،
پذیرش presigned URL). `recreate` ی `minio` و دیپلوی `ai-print-api` هنوز انجام نشده،
prod دست‌نخورده ماند.
