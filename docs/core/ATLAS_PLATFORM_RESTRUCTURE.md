# بازطراحی ساختار پلتفرم اطلس

تو یک coding agent هستی که روی مونوریپوی atlas-platform (pnpm workspace + turborepo) کار می‌کنی.
قبل از هر تغییری `AGENTS.md` را بخوان. تمام کارها از ریشه‌ی ریپو انجام می‌شود.
Commit ها با فرمت Conventional Commits و scope مناسب (`prod`, `ci`, `infra`).

این سند دو بخش دارد:

- **بخش صفر — معماری هدف (Target Architecture):** چشم‌انداز «پلتفرم یکپارچه»،
  ساختار مونوریپو، و **مدل دیپلوی per-app با Compose profiles** (پیاده‌سازی‌شده ✅).
- **بخش الف/ب — بهینه‌سازی و اصلاحات:**
  - **الف)** رفع مشکل حجم ایمیج‌های production (~۴.۵GB) و آپلود چندگیگی به registry (فازهای ۱ تا ۳)
  - **ب)** اصلاحات ساختاری و امنیتی پلتفرم (فازهای ۴ و ۵)

> **راهنمای وضعیت:** ✅ انجام‌شده/تأییدشده · 🟡 نیمه‌کاره · 🔲 باز · 🔎 نیاز به بررسی

---

# بخش صفر — معماری هدف: پلتفرم یکپارچه‌ی اطلس

هدف بلندمدت: یک **مونوریپوی یکپارچه** که همه‌ی اپ‌ها داخلش مدیریت می‌شوند، از
**پیش‌ساختارها و پکیج‌های مشترک** تغذیه می‌کنند، و «در ضرب یکدیگر» رشد می‌کنند — یعنی هر
قابلیتی که یک بار در لایه‌ی مشترک ساخته شد، بلافاصله در دسترس همه‌ی اپ‌ها قرار می‌گیرد.
هم‌زمان هر اپ باید **مستقل قابل build و deploy** باشد تا انتشار یکی، بقیه را مختل نکند.

## ۰.۱ ساختار مونوریپو (turborepo + pnpm workspace)

`pnpm-workspace.yaml` این globها را workspace می‌داند:
`apps/*`، `services/*`، `packages/core/*`، `packages/ai-print/*`، `packages/aatilis/*`.

```
atlas-platform/
├── apps/                      # اپ‌های Next.js (لایه‌ی محصول)
│   ├── etebar/                # @atlas/etebar        → :3012  (db: etebar_db)
│   ├── payroll/               # @atlas/payroll       → :3013  (db: payroll_db)
│   ├── ai-print/              # @atlas/ai-print      → :3014  (داشبورد؛ db از طریق API)
│   ├── aatilis-panel/         # @atlas/aatilis-panel (پنل مدیریت؛ فقط dev)
│   └── mizban/                # @atlas/mizban        → :3015  (استقرار standalone on-prem)
├── services/                  # سرویس‌های backend (NestJS)
│   └── ai-print-api/          # @atlas/ai-print-api  → :4010  (db: aip_db)
├── packages/
│   ├── core/*                 # پیش‌ساختارهای مشترکِ همه‌ی اپ‌ها (building blocks)
│   │   ├── auth, config, database, nestjs, s3, sms, types,
│   │   ├── ui, print, persian-date, wp, excel-import
│   ├── ai-print/*             # منطق دامنه‌ی ai-print (core, ai-providers,
│   │                          #   image-pipeline, prompt-engine)  — @aipp/*
│   └── aatilis/*              # یکپارچگی‌های زیرساخت آتلیس
│                              #   (aapanel, iranserver, monitoring, sms, zibal)
├── docker/                    # Dockerfileها و پیکربندی build/زیرساخت
├── scripts/                   # اسکریپت‌های build/deploy/backup/seed
├── docker-compose.dev.yml     # استک کامل توسعه
├── docker-compose.prod.yml    # استک production (با Compose profiles per-app)
└── docker-compose.mizban.yml  # استقرار مستقل mizban (on-prem، آفلاین)
```

**اصل معماری:** جریان وابستگی همیشه یک‌طرفه است — `apps/*` و `services/*` از
`packages/*` مصرف می‌کنند؛ هیچ پکیج مشترکی نباید به یک اپ خاص وابسته شود.
قابلیت جدیدِ چنداپی → اول در `packages/core/*` (یا دامنه‌ی مربوطه) ساخته شود،
سپس اپ‌ها آن را import کنند. build order را turbo از روی گراف وابستگی می‌سازد
(`dependsOn: ["^build"]`).

## ۰.۲ مدل دیپلوی per-app با Compose profiles ✅ (پیاده‌سازی‌شده)

**نیاز:** با اجرای `scripts/deploy.sh <app>` فقط همان اپ + وابسته‌هایش بالا بیاید،
و اپ‌های دیگرِ در حال اجرا دست‌نخورده بمانند. مثلاً `ai-print` دو کانتینر است
(داشبورد + API) و هر دو باید بالا بیایند، به‌همراه db/redis/minio اگر بالا نیستند.

**راه‌حل انتخابی: Compose profiles** (به‌جای فایل مجزا per-app؛ فایل واحد با هدف
«پلتفرم یکپارچه» هم‌خوان‌تر است و تکرار network/volume ندارد):

- سرویس‌های زیرساختِ مشترک `db`, `redis`, `minio` **هیچ profile ندارند** → با هر
  اپی خودکار بالا می‌آیند (اگر از قبل بالا نباشند).
- هر اپ در profile هم‌نام خودش است:
  - `etebar` → `["etebar"]`
  - `payroll` → `["payroll"]`
  - `ai-print` → `["ai-print"]`
  - `ai-print-api` → `["ai-print", "ai-print-api"]` (عمداً در هر دو: هم وابسته‌ی
    داشبورد ai-print، هم قابل دیپلوی مستقل)

**رفتار تأییدشده** (با `docker compose ... config --services`):

| فرمان | سرویس‌های بالا‌آمده |
|---|---|
| `--profile ai-print` | ai-print، ai-print-api، db، redis، minio |
| `--profile etebar` | etebar، db، redis، minio |
| `--profile payroll` | payroll، db، redis، minio |
| بدون profile | فقط db، redis، minio (زیرساخت) |

**اسکریپت `scripts/deploy.sh` (بازنویسی‌شده):**

```bash
./scripts/deploy.sh <app> [pull|migrate|up|all|reset-seed]
#   <app>  = etebar | payroll | ai-print | ai-print-api | all   (پیش‌فرض: all)
#   action = pull | migrate | up | all | reset-seed             (پیش‌فرض: all)

./scripts/deploy.sh ai-print          # pull → migrate(aip) → up (ai-print + api + deps)
./scripts/deploy.sh etebar up         # فقط up کردن etebar (+ زیرساخت)
./scripts/deploy.sh all               # همه‌ی اپ‌ها (رفتار قبلی، سازگاری کامل)
./scripts/deploy.sh pull              # سازگاری قدیمی: معادل «all pull»
```

نکات پیاده‌سازی:
- migration فقط برای اپِ انتخابی اجرا می‌شود (ai-print → schema سرویس ai-print-api؛
  داشبورد ai-print مایگریشن مستقل ندارد).
- `up` از `--wait --wait-timeout 180` استفاده می‌کند و **بدون `--remove-orphans`**
  است (در حالت per-app، remove-orphans کانتینرهای اپ‌های دیگر را حذف می‌کرد).
- پاک‌سازی کش nginx/Next.js فقط برای اپ‌های واقعاً دیپلوی‌شده انجام می‌شود.
- سازگاری عقب‌رو: اگر آرگومان اول یک action قدیمی باشد (`pull|migrate|up|...`)
  به‌صورت `all <action>` تفسیر می‌شود تا مستندات/فرمان‌های قبلی نشکنند.

> **یادداشت on-prem:** `mizban` الگوی دیگری دارد — کاملاً مستقل از استک SaaS در
> `docker-compose.mizban.yml` (Postgres محلی + backup، آفلاین). این جداسازی برای
> استقرار روی یک PC در LANِ مشتری عمدی است و نباید با استک اشتراکی ادغام شود.

## ۰.۳ وضعیت فعلی ساختار (snapshot تأییدشده در این اجرا)

| مورد | وضعیت |
|---|---|
| `output: 'standalone'` در next.config همه‌ی ۵ اپ | ✅ موجود است |
| Dockerfile prod از standalone استفاده می‌کند | 🔲 خیر — هنوز `COPY . .` + node_modules کامل |
| Compose profiles per-app | ✅ پیاده شد |
| deploy.sh per-app | ✅ پیاده شد |
| healthcheck ai-print-api (wget) | ✅ اصلاح شد → node http |
| نشت secret (`env_file` روی همه‌ی سرویس‌ها) | 🔲 باز |
| `--no-cache --pull` در build-and-push.sh | 🔲 باز |
| `node-linker=hoisted` در .npmrc | 🔲 باز |
| باگ dev: ai-print → etebar_db | ✅ قبلاً رفع شده (aip_db) |

---

# بخش الف/ب — بهینه‌سازی و اصلاحات

قبل از شروع، یک **بازبینی ساختاری کلی** انجام بده: با توجه به یافته‌های این سند، کل ریپو را
از نظر معماری Docker/build/deploy/config بررسی کن و اگر مشکل هم‌خانواده‌ای پیدا کردی که
اینجا ذکر نشده، آن را به گزارش نهایی اضافه کن (ولی بدون هماهنگی تغییرش نده).

## زمینه‌ی مشکل (خلاصه)

- `docker/prod/Dockerfile.api` در استیج runner کل `node_modules` هوسته‌شده‌ی مونوریپو
  (۲.۳۳GB — شامل دیپندنسی‌های همه‌ی اپ‌های Next.js) را کپی می‌کند، در حالی که
  `services/ai-print-api` فقط ~۲۰ دیپندنسی مستقیم دارد.
- `docker/prod/Dockerfile` (اپ‌های Next.js: etebar, payroll, ai-print) همین الگو را دارد
  (تأییدشده: `COPY --from=deps /app/node_modules`، سپس `COPY . .`، و بلاک‌های دستی
  `cp -r` برای `@atlas/sms` و `@aipp/core`).
- `COPY . .` قبل از `pnpm install` باعث می‌شود با هر تغییر سورس، کش لایه‌ی install
  باطل شود و `scripts/build-and-push.sh` هم با `--no-cache --pull` هر بار همه‌چیز را
  از صفر می‌سازد → هر push چند گیگابایت لایه‌ی جدید به `registry.aatilis.ir` می‌فرستد.

## قیود محیطی — این‌ها را تغییر نده

1. **آفلاین بودن Prisma engines:** باینری‌ها در `.prisma-engines/` هستند و با env varهای
   `PRISMA_SCHEMA_ENGINE_BINARY`, `PRISMA_QUERY_ENGINE_LIBRARY`,
   `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1`, `PRISMA_GENERATE_SKIP_AUTOINSTALL=true`
   استفاده می‌شوند. هیچ مرحله‌ای نباید در build یا runtime engine دانلود کند.
2. **میرورها:** base imageها از `192.168.1.72:5001/` و npm از
   `ARG NPM_REGISTRY=http://192.168.1.72:8081/repository/npm/` — دست نزن.
   (توجه: مستندات قدیمی `TURBOREPO_V2.md` از `hub.megan.ir` نام می‌برد؛ منبع معتبر
   همان مقدار داخل Dockerfile/`build-and-push.sh` فعلی است.)
3. اسکیمای canonical در `packages/core/database/prisma/<app>/schema.prisma` است و
   کپی‌های app-local ممکن است symlink باشند — در ایمیج باید نسخه‌ی resolve شده
   (نه symlink شکسته) وجود داشته باشد.
4. نسخه‌ی Node/pnpm/Prisma و معماری سرویس‌ها تغییر نکند.
   (فعلی: Node 22، pnpm 11.5.0، Prisma 6.10.1، Next 16.1.6، turbo 2.9.14.)

---

## فاز ۱ — بازنویسی `docker/prod/Dockerfile.api` با `pnpm deploy`  🔲

هدف: runner فقط شامل production dependency closure واقعی سرویس باشد.

1. **ساختار لایه‌ها برای کش:** ترجیحاً از `turbo prune @atlas/ai-print-api --docker`
   استفاده کن (خروجی `out/json` فقط manifestها، `out/full` سورس). الگو:
   - Stage `pruner`: کل ریپو COPY، اجرای turbo prune.
   - Stage `builder`: اول `out/json` + `pnpm-lock.yaml` + `docker/.npmrc` →
     `pnpm install --frozen-lockfile`، بعد `out/full` → prisma generate →
     `pnpm turbo run build --filter=@atlas/ai-print-api...`
   - اگر turbo prune با ساختار فعلی (schema symlink، vendor/metronic و…) به مشکل خورد،
     fallback: کپی صریح manifestها قبل از سورس
     (syntax `# syntax=docker/dockerfile:1.7-labs` و `COPY --parents **/package.json ./` مجاز است).
2. **بعد از build**، به‌جای کپی node_modules هوسته:
   ```bash
   pnpm --filter=@atlas/ai-print-api deploy --prod /out
   ```
   - اگر فاز ۴ بند ۱ (مهاجرت node-linker) قبلاً انجام شده باشد، deploy بدون فلگ کار می‌کند.
   - اگر هنوز روی hoisted هستیم، در pnpm 11 حتماً فلگ `--legacy` لازم است.
   - بلاک دستی `cp -r` برای `@atlas/wp` و `@aipp/*` را حذف کن — deploy جایگزین آن است.
3. سپس داخل `/out`:
   - `cp -rL services/ai-print-api/prisma /out/prisma` (resolve کردن symlink اسکیما)
   - `cp -r services/ai-print-api/dist /out/dist`
   - `cd /out && npx prisma generate --schema prisma/schema.prisma` با همان env varهای آفلاین،
     تا کلاینت جنریت‌شده (`@prisma/ai-print-client` یا هر output که در generator block اسکیما
     تعریف شده — **اول اسکیما را بخوان و مسیر output را تأیید کن**) داخل `/out/node_modules` قرار بگیرد.
4. **entrypoint را بررسی کن:** `docker/prod/entrypoint.api.sh` را بخوان. اگر
   `prisma migrate deploy` (یا db push) اجرا می‌کند، مطمئن شو `prisma` CLI در
   `dependencies` (نه devDependencies) پکیج `services/ai-print-api` هست تا در خروجی
   `deploy --prod` موجود باشد؛ در غیر این صورت منتقلش کن و lockfile را آپدیت کن.
5. **runner:** همان `node:22-bookworm-slim` + `openssl ca-certificates curl` +
   کاربر non-root فعلی. فقط `/out` و engineهای Prisma و entrypoint را COPY کن.
6. **healthcheck ناسازگار:** ✅ **انجام شد** — healthcheck سرویس `ai-print-api` در
   `docker-compose.prod.yml` از `wget` (که در ایمیج slim نصب نیست) به healthcheck
   مبتنی بر `node http` تغییر کرد (هم‌سبک با بقیه‌ی سرویس‌ها؛ بدون وابستگی به باینری
   خارجی و سازگار با `up --wait`).

## فاز ۲ — اپ‌های Next.js با `output: 'standalone'`  🟡

> **وضعیت تأییدشده:** `output: 'standalone'` **در next.config هر ۵ اپ موجود است**
> (etebar, payroll, ai-print, aatilis-panel, mizban). آنچه باقی مانده، **بهره‌بردن
> Dockerfile از standalone** است؛ `docker/prod/Dockerfile` هنوز node_modules کامل و
> `COPY . .` دارد. `outputFileTracingRoot` را در هر config تأیید کن.

1. در next.config هر اپ (اگر جا افتاده):
   ```js
   output: 'standalone',
   outputFileTracingRoot: path.join(__dirname, '../..'),
   ```
   (نسخه‌ی Next = 16 → کلید `outputFileTracingRoot` در ریشه‌ی config است نه experimental.)
2. `docker/prod/Dockerfile` را بازنویسی کن: builder مثل فاز ۱، ولی runner فقط:
   - `.next/standalone` اپ (با tracing root مونوریپو، ساختار خروجی
     `apps/<APP_NAME>/server.js` است — CMD باید `node apps/${APP_NAME}/server.js` باشد)
   - `.next/static` به `apps/<APP_NAME>/.next/static` و `public` به `apps/<APP_NAME>/public`
   - باینری‌های Prisma + env varهای آفلاین
3. **مهاجرت‌های دیتابیس:** `docker/prod/entrypoint.sh` فعلی را بخوان. اگر migrate deploy از طریق
   workspace اجرا می‌شود، در ایمیج standalone دیگر pnpm/workspace نداریم:
   - پوشه‌ی `packages/core/database/prisma/<app>/` (schema + migrations) را در ایمیج کپی کن
   - migrate را مستقیم با `npx prisma migrate deploy --schema ...` اجرا کن
     (prisma CLI را مینیمال از builder کپی کن، با engineهای آفلاین).
   entrypoint را متناسب بازنویسی کن.
   > توجه: `scripts/deploy.sh` مایگریشن‌ها را از بیرون با
   > `compose run --rm <svc> node_modules/.bin/prisma migrate deploy` اجرا می‌کند؛ اگر
   > standalone دیگر `node_modules/.bin/prisma` را ندارد، این مسیر را در deploy.sh هم
   > هماهنگ کن (یا به entrypoint داخلی بسپار).
4. مطمئن شو `NEXT_PUBLIC_API_BASE_URL` برای ai-print همچنان به‌عنوان build arg کار می‌کند.
5. `.dockerignore` را کامل کن: حداقل `node_modules`، `**/.next`، `.git`، `docs`،
   `vendor/metronic` (اگر build به آن نیاز ندارد — اول با یک build تست تأیید کن؛ اگر
   Metronic در build لازم است، فقط مسیرهای غیرلازمش مثل demos را exclude کن)،
   `*.md`، `.turbo`، `.buildcache`.

## فاز ۳ — اسکریپت‌های build و کش registry  🔲

> **وضعیت تأییدشده:** `scripts/build-and-push.sh` هنوز `--no-cache`، `--pull` و بلاک
> «Cleaning .next directory» را دارد (خطوط تأییدشده). هنوز باز است.

1. در `scripts/build-and-push.sh`: **`--no-cache` و `--pull` را حذف کن.** بخش
   «Cleaning .next directory» هم با standalone و build داخل کانتینر بی‌معنی است — حذف کن.
2. `docker/docker-bake.hcl` و `scripts/turbo-build.sh` موجودند — bake را با Dockerfileهای
   جدید سازگار کن و برای هر target:
   ```hcl
   cache-from = ["type=registry,ref=registry.aatilis.ir/atlas/<svc>:buildcache"]
   cache-to   = ["type=registry,ref=registry.aatilis.ir/atlas/<svc>:buildcache,mode=max"]
   ```
   اگر registry از cache manifest پشتیبانی نکرد (خطای push)، fallback به
   `type=local,dest=.buildcache/<svc>` و در اسکریپت مستندش کن.
   > توجه: `TURBOREPO_SUMMARY.md` گزارش می‌دهد که registry cache روی docker driver
   > قبلاً fail شده و از bake حذف شده بود؛ برای registry cache نیاز به buildx driver است.
3. تگ‌گذاری `<sha>` + `latest` موجود در turbo-build.sh را حفظ کن (turbo-rollback.sh به آن وابسته است).

## فاز ۴ — اصلاحات ساختاری

1. **مهاجرت از hoisted به isolated + inject** 🔲 (پایه‌ی درست برای pnpm deploy):
   - `shamefully-hoist=true` و `node-linker=hoisted` را از `.npmrc` (و `docker/.npmrc`) حذف کن.
     (تأییدشده: `.npmrc` فعلی هر دو را دارد.)
   - `inject-workspace-packages=true` را در `pnpm-workspace.yaml` اضافه کن.
   - `pnpm install` بزن و **هر خطای phantom dependency** (import پکیجی که در package.json
     مصرف‌کننده declare نشده) را با اضافه‌کردن دیپندنسی صریح رفع کن — نه با برگرداندن hoist.
   - `pnpm turbo run build` و `pnpm typecheck` باید روی کل workspace سبز شوند.
   - تأثیر روی dev compose را چک کن (volumeهای node_modules و healthcheck
     `test -f /app/node_modules/.bin/next` ممکن است با ساختار isolated نیاز به تطبیق داشته باشند).
   - این فاز پرریسک‌ترین بخش است — در یک branch جدا انجام بده و اگر بیش از حد شکست، گزارش
     بده و متوقف شو؛ فازهای ۱-۳ با `--legacy` مستقل از این فاز کار می‌کنند.
2. **باگ dev compose (ai-print → etebar_db):** ✅ **قبلاً رفع شده.** سرویس
   `ai-print-api` در `docker-compose.dev.yml` به `aip_db` وصل است و
   `docker/postgres/init-databases.sh` همان `aip_db` را می‌سازد.
   - 🔎 **یافته‌ی جدید (کوچک):** در بلاک `environment` سرویس **etebar** در
     `docker-compose.dev.yml` یک متغیر بلااستفاده‌ی
     `AI_PRINT_DATABASE_URL=...:5432/ai_print_db` مانده که به دیتابیسی اشاره می‌کند که
     init آن را نمی‌سازد (`ai_print_db` ≠ `aip_db`). etebar از آن استفاده نمی‌کند؛
     صرفاً leftover است — پیشنهاد حذف برای جلوگیری از سردرگمی.
3. **نشت secret بین سرویس‌ها در production:** 🔲 **باز (تأییدشده).** در
   `docker-compose.prod.yml` هر سرویس هم `env_file: .env.production` می‌گیرد هم
   `environment` صریح — یعنی etebar به کلید OpenAI و همه‌ی secretهای سرویس‌های دیگر
   دسترسی دارد. `env_file` را از سرویس‌های اپلیکیشنی حذف کن و هر متغیری که واقعاً لازم
   است را به بلاک `environment` همان سرویس منتقل کن.
   بعد از تغییر، با `docker compose config` تأیید کن هیچ سرویسی متغیر گم‌شده ندارد.
4. **Deploy با تگ مشخص به‌جای latest:** 🔲 در `docker-compose.prod.yml` تگ ایمیج‌ها را
   متغیر کن: `image: registry.aatilis.ir/atlas/<svc>:${IMAGE_TAG:-latest}` و
   `scripts/turbo-deploy.sh` را طوری تغییر بده که تگ SHA را از آرگومان یا فایل بگیرد.
   rollback واقعی = ست کردن IMAGE_TAG قبلی، نه tag کردن مجدد latest.
5. **Healthcheck سبک برای اپ‌های Next:** 🔲 یک route ساده‌ی `app/api/health/route.ts`
   (فقط `200 ok`، بدون دیتابیس و session) در هر اپ بساز و healthcheckهای compose را
   از `GET /` به `GET /api/health` تغییر بده.
   > توجه: در حال حاضر healthcheck اپ‌های Next به `GET /` می‌زند (node http)؛ کار می‌کند
   > ولی به رندر کامل صفحه وابسته است. route سبک بهتر است.
6. **بکاپ Postgres:** 🔲 یک اسکریپت `scripts/backup-postgres.sh` بساز که با `pg_dump`
   از هر سه دیتابیس (etebar_db, payroll_db, aip_db) دامپ فشرده بگیرد و در MinIO
   (bucket مثلاً `atlas-backups`) آپلود کند + نگهداری ۱۴ نسخه‌ی آخر. یک نمونه‌ی
   crontab هم در کامنت بالای اسکریپت مستند کن. (نصب cron روی سرور دستی انجام می‌شود.)
   > الگوی موجود: `scripts/mizban-backup.sh` + سرویس `backup` در
   > `docker-compose.mizban.yml` نمونه‌ی خوبی برای اقتباس است.
7. **حذف sed hack برای tsconfig references:** 🔎 ریشه‌ی مشکل را حل کن — یا
   `"references"` را از tsconfigهای packages بردار و ترتیب build را کامل به turbo بسپار،
   یا build را با `tsc --build` سازگار کن. خط `find ... sed -i '/"references":/...'`
   از Dockerfileها حذف شود و build بدون آن سبز باشد. (وجود این خط در Dockerfileهای فعلی
   را قبل از اقدام تأیید کن.)
8. **turbo-deploy.sh:** 🔲 الگوهای تشخیص تغییر را کامل کن — `packages/aatilis/` و
   `pnpm-lock.yaml` و `docker/` الان دیده نمی‌شوند (تغییر lockfile یا Dockerfile باید
   همه‌ی سرویس‌ها را deploy کند). به‌جای `sleep 5` + `grep "Up"` از
   `docker compose up -d --wait --wait-timeout 120` استفاده کن.
   > توجه: `scripts/deploy.sh` (این اجرا) از قبل به `up -d --wait --wait-timeout 180`
   > مهاجرت کرده؛ همان الگو را در turbo-deploy.sh هم اعمال کن.

## فاز ۵ — تأیید نهایی (همه را اجرا و در گزارش ثبت کن)

1. `docker image ls` — حجم `ai-print-api` زیر ~۵۰۰MB و هر اپ Next.js زیر ~۴۰۰MB.
2. `docker history` هر ایمیج — هیچ لایه‌ی بالای ~۳۰۰MB به‌جز base وجود نداشته باشد.
3. **دیپلوی per-app** روی لپ‌تاپ (مدل جدید):
   - `docker compose -f docker-compose.prod.yml --env-file .env.production --profile ai-print up -d --wait`
     → فقط ai-print + ai-print-api + db + redis + minio بالا و همه healthy.
   - سپس `--profile etebar up -d` → etebar اضافه شود بدون خاموش‌شدن ai-print.
   - `curl http://127.0.0.1:4010/api/v1/health/live` جواب بدهد.
   - داخل کانتینر api: `node -e "require('@prisma/ai-print-client')"` و اگر
     image-pipeline از sharp استفاده می‌کند `node -e "require('sharp')"` بدون خطا.
   - لاگ entrypoint نشان دهد `migrate deploy` بدون دانلود engine اجرا شده.
   - لاگین etebar روی 3012 کار کند و healthcheck جدید `/api/health` پاسخ بدهد.
4. دو بار build پشت‌سرهم بدون تغییر سورس: بار دوم تقریباً کامل از کش، و
   `docker push` تقریباً همه‌ی لایه‌ها را «Layer already exists» گزارش کند.
5. `pnpm lint` و `pnpm typecheck` سبز.
6. تست نشت secret: داخل کانتینر etebar اجرای `env | grep -i openai` خالی برگردد.
7. dev stack هم بالا بیاید (`docker compose up -d`) و سرویس‌ها سالم باشند
   (به‌خصوص بعد از فاز ۴ بند ۱ و ۲).

## ترتیب اجرا و مدیریت ریسک

- ✅ **انجام‌شده در این اجرا:** بخش صفر (Compose profiles + deploy.sh per-app) و
  اصلاح healthcheck ai-print-api.
- ترتیب پیشنهادی برای بقیه: فاز ۴ بند ۳ (نشت secret، کم‌ریسک) → فاز ۱ → فاز ۳ →
  فاز ۲ → بقیه‌ی فاز ۴.
- فاز ۴ بند ۱ (node-linker) را در branch جدا انجام بده و آخر از همه merge کن.
- بعد از هر فاز، معیارهای مرتبط از فاز ۵ را verify کن و نتیجه را گزارش بده قبل از فاز بعد.

## خارج از محدوده

تغییر نسخه‌ی Node/pnpm/Prisma/Next، تغییر میرورها، تغییر معماری یا کد business logic
سرویس‌ها، هر تغییری روی سرور production (فقط ریپو). ادغام استک mizban با استک SaaS.

## گزارش نهایی

حجم قبل/بعد هر ایمیج، لایه‌های بزرگ باقی‌مانده، لیست phantom dependencyهای رفع‌شده،
یافته‌های بازبینی ساختاری اضافه (بدون اعمال)، و ریسک‌هایی که برای deploy روی سرور
مشتری (on-prem) باید در نظر گرفته شود.
