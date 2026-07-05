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

## ۰.۳ وضعیت فعلی ساختار (به‌روزشده بعد از اجرای فازهای ۱، ۳ و فاز ۴ بند ۳)

| مورد | وضعیت |
|---|---|
| `output: 'standalone'` در next.config همه‌ی ۵ اپ | ✅ موجود است |
| `outputFileTracingRoot` در next.config هر ۳ اپ Next (etebar/payroll/ai-print) | ✅ اضافه شد (کامیت `5a0ab93`) |
| `docker/prod/Dockerfile` (اپ‌های Next) از standalone در runner استفاده می‌کند | ✅ **از قبل بوده** — سند قبلی اشتباه بود؛ مشکل واقعی جای دیگری بود (پایین را ببین) |
| `docker/prod/Dockerfile.api` با `turbo prune` + `pnpm deploy` بازنویسی شد | ✅ انجام شد (کامیت `89a9882`) — جزئیات در فاز ۱ |
| Compose profiles per-app | ✅ پیاده شد |
| deploy.sh per-app | ✅ پیاده شد |
| healthcheck ai-print-api (wget) | ✅ اصلاح شد → node http |
| نشت secret (`env_file` روی همه‌ی سرویس‌ها) | ✅ رفع شد (کامیت `ee99f0d`) |
| `--no-cache --pull` در build-and-push.sh | ✅ حذف شد (کامیت `278db12`) |
| `docker-bake.hcl` روی Dockerfileهای stale (`docker/unified/`) | ✅ اصلاح شد → به `docker/prod/*` وصل شد؛ `docker/unified/` حذف شد (کامیت `0fc1562`) |
| کش build (bake) | ✅ کش محلی (`type=local`) اضافه و تأیید شد — build دوم cache-hit کامل |
| `pnpm@8` در `docker/prod/Dockerfile` (باید ۱۱.۵.۰ باشد طبق قید نسخه‌ها) | ✅ رفع شد (تغییر uncommitted فعلی — پایین را ببین) |
| base image/mirror نادرست در `docker/prod/Dockerfile` (`node:22-bookworm` بدون میرور داخلی) | ✅ رفع شد → `192.168.1.72:5001/node:22-bookworm(-slim)` |
| `node-linker=hoisted` در .npmrc | 🔲 باز — فاز ۴ بند ۱، عمداً به شاخه‌ی جدا موکول شده |
| باگ dev: ai-print → etebar_db | ✅ قبلاً رفع شده (aip_db) |
| **باگ جدید و مسدودکننده:** `ERR_PNPM_IGNORED_BUILDS` روی `@prisma/engines` در هر build کامل workspace | ✅ رفع شد با `ignoredBuiltDependencies` در `pnpm-workspace.yaml` (تغییر uncommitted — پایین را ببین) |
| **یافته‌ی جدید (ریسک on-prem):** pnpm 11 هنگام «Verifying lockfile against supply-chain policies» و هر اجرای `pnpm build`/`pnpm install` داخل build، مستقیماً به `registry.npmjs.org` (نه میرور داخلی) وصل می‌شود | 🔎 نیاز به بررسی — پایین را ببین |

### یادداشت مهم برای شروع session بعدی

سه فایل در حال حاضر **uncommitted** روی این worktree هستند و باید commit شوند
(کار انجام‌شده و تست‌شده‌اند، فقط commit نشده‌اند):
- `docker/prod/Dockerfile` — پین‌کردن میرور (`192.168.1.72:5001/`)، ارتقای
  `pnpm@8` → `pnpm@11.5.0`، تغییر runner به `bookworm-slim` + نصب
  `openssl ca-certificates`، و env varهای آفلاین Prisma
  (`PRISMA_SKIP_POSTINSTALL_GENERATE`, `CHECKPOINT_DISABLE`).
- `docker/prod/Dockerfile.api` — همان env varهای آفلاین اضافه‌شده
  (`PRISMA_SKIP_POSTINSTALL_GENERATE`, `CHECKPOINT_DISABLE`) روی نسخه‌ی
  از قبل کامیت‌شده‌ی فاز ۱.
- `pnpm-workspace.yaml` — رفع `ERR_PNPM_IGNORED_BUILDS`: `@prisma/engines`
  از `allowBuilds`/`onlyBuiltDependencies` حذف و به `ignoredBuiltDependencies`
  منتقل شد (دلیل و جزئیات کامل در فاز ۲ پایین).

**قبل از هر کار دیگری، این سه فایل را commit کن** (پیشنهاد پیام کامیت:
`fix(prod): pin next.js image to internal mirror + pnpm 11.5.0, skip @prisma/engines postinstall`).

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

## فاز ۱ — بازنویسی `docker/prod/Dockerfile.api` با `pnpm deploy`  ✅ انجام شد

**کامیت:** `89a9882 feat(prod): rebuild ai-print-api image with turbo prune + pnpm deploy`

پیاده‌سازی دقیقاً طبق الگوی زیر انجام شد: stage `pruner` (`turbo prune @atlas/ai-print-api --docker`)
→ stage `builder` (`pnpm install --frozen-lockfile --node-linker=hoisted` روی `out/json`،
سپس `out/full`، سپس `pnpm turbo run build --filter=@atlas/ai-print-api...`) →
`pnpm --filter=@atlas/ai-print-api deploy --prod --legacy /out` (فلگ `--legacy` چون هنوز hoisted-ایم).

**نکات پیاده‌سازی (تفاوت با فرض اولیه‌ی سند):**
- `packages/core/database` یک dependency واقعی در `package.json` سرویس **نیست**
  (فقط محل canonical schema است) → `turbo prune` آن را کپی نمی‌کند؛ به‌صورت صریح
  `packages/core/database/prisma/ai-print` کپی شد.
- `packages/tsconfig.base.json` هم یک فایل loose خارج از گراف پکیج‌هاست →
  به‌صورت صریح کپی شد (وگرنه build شکست می‌خورد).
- کلاینت جنریت‌شده‌ی Prisma (`@prisma/ai-print-client`) یک build artifact است نه
  `package.json` dependency → `pnpm deploy` آن را نمی‌آورد؛ بعد از deploy با
  `cp -r node_modules/@prisma/ai-print-client /out/node_modules/@prisma/` کپی شد.
- `dist/` و `prisma/` هم برای اطمینان (belt-and-suspenders) صریحاً به `/out` کپی شدند،
  چون `pnpm deploy` ممکن است مسیرهای gitignore-شده را نادیده بگیرد.
- `prisma` از `devDependencies` به `dependencies` سرویس منتقل شد (entrypoint و
  `scripts/deploy.sh` هر دو `node_modules/.bin/prisma` را runtime صدا می‌زنند؛
  `deploy --prod` بدون این تغییر آن را حذف می‌کرد).

**نتیجه‌ی تأییدشده:** ایمیج build می‌شود، Nest DI بالا می‌آید،
`require('@prisma/ai-print-client')` و `require('sharp')` بدون خطا resolve می‌شوند،
`node_modules/.bin/prisma` حاضر است.

**محدودیت شناخته‌شده (هدف فاز ۵ هنوز کامل محقق نشده):** حجم ایمیج در آخرین اندازه‌گیری
**~۱.۴۲GB** بود، نه زیر ~۵۰۰MB هدف سند. دلیل مستند‌شده در کامیت: تا وقتی
`node-linker=hoisted` است (فاز ۴ بند ۱ که عمداً به شاخه‌ی جدا موکول شده)،
`pnpm deploy --legacy` نمی‌تواند per-package هرس کند — کل `.pnpm` store هوسته‌شده را
کپی می‌کند، شامل دیپندنسی‌های بی‌ربط اپ‌های Next.js (چون `package.json` ریشه‌ی
workspace خودش ~۸۰ دیپندنسی فرانت‌اند دارد که به آن‌جا تعلق ندارند).
**اقدام لازم در session بعدی:** بعد از merge شدن فاز ۴ بند ۱، این ایمیج را دوباره
build و اندازه‌گیری کن — انتظار می‌رود حجم به‌طور چشمگیری کاهش یابد.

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

## فاز ۲ — اپ‌های Next.js با `output: 'standalone'`  🟡 (بازتر از تصور اولیه — بلاک‌کننده پیدا شد)

> **اصلاح نسبت به نسخه‌ی قبلی این سند:** فرض اولیه («Dockerfile هنوز از standalone
> استفاده نمی‌کند») **غلط بود**. `docker/prod/Dockerfile` از قبل runner را با
> `.next/standalone` + `.next/static` + `public` می‌سازد (نه کل node_modules).
> `outputFileTracingRoot` هم در این اجرا به هر ۳ next.config اضافه شد (کامیت `5a0ab93`).
>
> **مشکل واقعی جای دیگری بود و در این اجرا کشف شد:** یک build واقعی end-to-end از
> `docker/prod/Dockerfile` (برای etebar) تا همین لحظه هرگز واقعاً تست نشده بود.
> وقتی برای اولین بار امتحان شد، **سه باگ مسدودکننده‌ی جدا از هم** پشت‌سرهم پیدا شدند:

**۲.۱ — رفع‌شده در این اجرا (uncommitted، آماده‌ی commit):**
- `docker/prod/Dockerfile` از `pnpm@8` استفاده می‌کرد (باید ۱۱.۵.۰ باشد) → رفع شد.
- base imageهای `deps`/`builder` از `node:22-bookworm` عمومی می‌آمدند نه میرور داخلی
  `192.168.1.72:5001/` → رفع شد. runner هم به `bookworm-slim` + `openssl ca-certificates`
  تغییر کرد (هم‌سو با الگوی `Dockerfile.api`).
- env varهای آفلاین Prisma (`PRISMA_SKIP_POSTINSTALL_GENERATE`, `CHECKPOINT_DISABLE`) اضافه شد.

**۲.۲ — `ERR_PNPM_IGNORED_BUILDS` — رفع‌شده در این اجرا (uncommitted، آماده‌ی commit):**
با pnpm 11.5.0 و `pnpm-workspace.yaml` فعلی، **هر** `pnpm install` کامل روی کل
workspace (نه فقط داخل Docker — روی خود هاست هم reproduce شد) با این خطا fail
می‌شد:
```
[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: @prisma/engines@6.10.1
Run "pnpm approve-builds" to pick which dependencies should be allowed to run scripts.
```
با اینکه `@prisma/engines` از قبل در `allowBuilds`/`onlyBuiltDependencies` بود، pnpm 11
باز هم بلاک می‌کرد. **ریشه:** postinstall پکیج `@prisma/engines` بدون توجه به
`PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING`/`PRISMA_GENERATE_SKIP_AUTOINSTALL` سعی در
دانلود engine می‌کند (این‌ها را اصلاً نمی‌خواند) — یعنی حتی اگر «تأیید» می‌شد، دقیقاً
همان دانلود آنلاینی را انجام می‌داد که قید محیطی سند (بند ۱) صراحتاً ممنوع کرده. راه‌حل
درست تأیید نبود، بلکه **نادیده‌گرفتن کامل** بود:
```yaml
# pnpm-workspace.yaml
onlyBuiltDependencies:
  - '@prisma/client'   # '@prisma/engines' از این لیست حذف شد
  - esbuild
  - prisma
  - sharp
  - unrs-resolver
ignoredBuiltDependencies:
  - '@prisma/engines'
```
تأیید شد: با این تغییر، هم نصب کامل روی هاست و هم `docker build --target deps`
(و سپس کل build تا مرحله‌ی بعدی) بدون خطا و به‌صورت تکرارپذیر عبور می‌کنند
(لایه‌ی `pnpm install` cache-hit شد در اجرای دوم).

**۲.۳ — 🔲 باز، بلاک‌کننده، هنوز رفع نشده — phantom dependencies در `apps/etebar`:**
بعد از رفع دو باگ بالا، `next build` برای etebar روی چهار پکیج شکست خورد:
```
Module not found: Can't resolve '@radix-ui/react-accordion'   (apps/etebar/components/ui/accordion-menu.tsx)
Module not found: Can't resolve '@radix-ui/react-radio-group'  (apps/etebar/components/ui/radio-group.tsx)
Module not found: Can't resolve '@radix-ui/react-scroll-area'  (apps/etebar/components/ui/scroll-area.tsx)
Module not found: Can't resolve '@radix-ui/react-switch'       (apps/etebar/components/ui/switch.tsx)
```
بررسی شد: این چهار پکیج در `apps/etebar/package.json` **اصلاً declare نشده‌اند**.
دو تای آن‌ها (`react-accordion`, `react-switch`) فقط در `apps/mizban/package.json`
هستند؛ دو تای دیگر (`react-radio-group`, `react-scroll-area`) در **هیچ** package.json
سراسر workspace نیستند و در `node_modules` هم غایب‌اند — یعنی این کامپوننت‌های
Metronic-کپی‌شده در etebar از روز اول یک phantom dependency واقعی داشته‌اند که تا
امروز چون هیچ‌کس `docker/prod/Dockerfile` را واقعاً end-to-end تست نکرده بود، دیده
نشده بود. **این دقیقاً همان کلاس مشکلی است که فاز ۴ بند ۱ درباره‌اش هشدار می‌دهد.**

**اقدام لازم (اولین کار session بعدی، قبل از هر چیز دیگر در فاز ۲):**
هر ۴ پکیج را با نسخه‌ی سازگار (نسخه‌ی استفاده‌شده در `apps/mizban/package.json` برای
دوتای اول؛ آخرین نسخه‌ی سازگار با بقیه‌ی `@radix-ui/*` های etebar برای دوتای دیگر) به
`dependencies` واقعی `apps/etebar/package.json` اضافه کن، `pnpm install` بزن تا
lockfile آپدیت شود، و **کل** ۵ اپ (نه فقط etebar) را همین‌طور برای phantom dependency
مشابه بررسی کن (احتمالاً payroll/ai-print/aatilis-panel هم آسیب‌پذیرند، چون همه از
یک pool مشترک کامپوننت Metronic کپی می‌شوند).

**۲.۴ — 🔎 یافته‌ی جدید (ریسک on-prem، نیاز به بررسی):**
مرحله‌ی «Verifying lockfile against supply-chain policies» (که pnpm 11 روی **هر**
`pnpm install`/`pnpm build` روی کل lockfile اجرا می‌کند، حتی وقتی فقط یک پکیج داخلی
مثل `packages/core/sms` build می‌شود) به `registry.npmjs.org` **عمومی** وصل می‌شود —
نه میرور داخلی پیکربندی‌شده (`192.168.1.72:8081`). این هم build را به‌شدت کند می‌کند
(هزاران request به یک registry با latency بالا) و هم یک **ریسک واقعی برای دیپلوی
on-prem/آفلاین** است: اگر سرور مشتری به اینترنت عمومی دسترسی نداشته باشد، این مرحله
می‌تواند build را قفل کند یا خیلی کند کند. نیاز به بررسی: آیا با یک تنظیم pnpm
(مثلاً غیرفعال‌کردن supply-chain check، یا point کردن آن به میرور داخلی) قابل رفع
است؟ باید در session بعدی جدا بررسی شود.

### مراحل باقی‌مانده‌ی فاز ۲ (بعد از رفع ۲.۳):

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

## فاز ۳ — اسکریپت‌های build و کش registry  ✅ انجام شد

**کامیت‌ها:** `0fc1562 fix(ci): drop --no-cache/--pull, wire bake to prod Dockerfiles + local cache`،
`278db12 fix(ci): apply local-cache bake config and build-and-push.sh cleanup`

1. ✅ `--no-cache` و `--pull` از `scripts/build-and-push.sh` حذف شد؛ بلاک
   «Cleaning .next directory» هم حذف شد (با build داخل کانتینر و `.dockerignore`
   موجود، بی‌معنی بود).
2. ✅ **یافته‌ی جدید:** `docker/docker-bake.hcl` و `scripts/turbo-build.sh` به
   `docker/unified/Dockerfile.nextjs` و `Dockerfile.nestjs` اشاره می‌کردند — کپی‌های
   **stale و کاملاً orphan** (pnpm 10.33.0 قدیمی، میرور غلط `hub.megan.ir`) که
   `docker-compose.prod.yml`/`deploy.sh` هرگز از آن‌ها build نمی‌کردند (مسیر واقعی
   دیپلوی همیشه `docker/prod/Dockerfile*` بوده). bake به `docker/prod/*` وصل شد و
   `docker/unified/` کامل حذف شد.
3. ✅ کش لایه با `cache-from`/`cache-to` نوع `type=local` (نه `type=registry`) اضافه
   شد — طبق مستندسازی قبلی `TURBOREPO_SUMMARY.md`، registry cache روی buildx
   driver پیش‌فرض (`docker`) fail می‌شود و نیاز به `docker-container` driver دارد که
   خارج از scope این فاز است. **تأیید شد:** دو اجرای پیاپی
   `docker buildx bake ai-print-api` — اجرای دوم کامل از کش (~۴ ثانیه، هیچ لایه‌ای
   دوباره build نشد).
4. ✅ تگ‌گذاری `<sha>` + `latest` در `turbo-build.sh` دست‌نخورده ماند (سازگار با
   `turbo-rollback.sh`).

> **نکته برای بعداً:** اگر روزی migrate به buildx driver `docker-container` انجام
> شد، کش را می‌توان به `type=registry` (سریع‌تر برای CI چندماشینه) عوض کرد؛ فعلاً
> کش محلی روی همان ماشین/رانر کافی است.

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
3. **نشت secret بین سرویس‌ها در production:** ✅ **انجام شد** (کامیت `ee99f0d`).
   `env_file: .env.production` از هر ۴ سرویس اپلیکیشنی حذف شد. حین بررسی، دو یافته‌ی
   جانبی هم پیدا و رفع شد چون بدون آن‌ها حذف env_file باعث رگرسیون می‌شد:
   - `NEXTAUTH_SECRET` در هیچ‌کدام از بلاک‌های `environment` سه اپ Next.js نبود
     (فقط از env_file می‌آمد) → اضافه شد.
   - متغیرهای SMS پیامک payroll (`PAYROLL_SMS_API_KEY/API_URL/LINE_NUMBER/TEMPLATE_ID/DEV_MODE`)
     و `AI_PRINT_DATABASE_URL`/`AIPP_ADMIN_TOKEN`/`AIPP_ENCRYPTION_KEY` اصلاً در
     `.env.production.example` مستند نشده بودند → به فایل مثال و بلاک `environment`
     مربوطه اضافه شدند.
   **تأیید شد:** با `docker compose --env-file <test-env> --profile etebar --profile payroll
   --profile ai-print --profile ai-print-api config`، هیچ warning متغیر گم‌شده‌ای
   نبود و هیچ سرویسی به secret سرویس دیگر (`OPENAI_API_KEY` و مشابه) دسترسی نداشت.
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

- ✅ **انجام‌شده در اجرای قبلی:** بخش صفر (Compose profiles + deploy.sh per-app) و
  اصلاح healthcheck ai-print-api.
- ✅ **انجام‌شده در این اجرا (شاخه‌ی `claude/atlas-deploy-phase4-cont`،
  worktree پایه‌اش از `claude/atlas-per-app-deploy`):** فاز ۴ بند ۳ (نشت secret) →
  فاز ۱ (Dockerfile.api با pnpm deploy) → فاز ۳ (bake/build-and-push) →
  بخشی از فاز ۲ (outputFileTracingRoot + رفع دو باگ مسدودکننده‌ی build:
  pnpm@8/میرور غلط، و `ERR_PNPM_IGNORED_BUILDS`).
- 🔲 **باز و بلاک‌کننده برای ادامه‌ی فاز ۲:** phantom dependencies در
  `apps/etebar/package.json` (بند ۲.۳ بالا) — قبل از هر کار دیگری در session بعدی رفع شود.
- فاز ۴ بند ۱ (node-linker) همچنان باید در branch کاملاً جدا انجام شود و آخر از
  همه merge شود — دست‌نخورده باقی مانده.
- بعد از هر فاز، معیارهای مرتبط از فاز ۵ را verify کن و نتیجه را گزارش بده قبل از فاز بعد.

### دستور شروع session بعدی (کپی/پیست برای پرامپت بعدی)

```
روی مونوریپوی atlas-platform ادامه‌ی کار قبلی را انجام بده.

## پایه‌ی کار
- worktree را از شاخه‌ی `claude/atlas-deploy-phase4-cont` بساز (نه main، نه
  claude/atlas-per-app-deploy) — آخرین کامیت باید `5a0ab93` باشد.
  بررسی: `git log --oneline -1` و اینکه `docs/core/ATLAS_PLATFORM_RESTRUCTURE.md`
  بخش «فاز ۲» را با یافته‌ی phantom dependency ببینی.
- سه فایل uncommitted از اجرای قبلی روی این شاخه هست: `docker/prod/Dockerfile`،
  `docker/prod/Dockerfile.api`، `pnpm-workspace.yaml`. اول این‌ها را با
  `git diff` بخوان و commit کن (پیام پیشنهادی در بخش «یادداشت مهم» بالای این سند).
- قبل از هر تغییری AGENTS.md و کل این سند (خصوصاً فاز ۲ و بخش ۰.۳) را بخوان.

## اولین کار (قبل از هر چیز دیگر)
فاز ۲ بند ۲.۳ این سند را رفع کن: چهار پکیج
`@radix-ui/react-accordion`, `@radix-ui/react-radio-group`,
`@radix-ui/react-scroll-area`, `@radix-ui/react-switch`
در `apps/etebar/package.json` استفاده می‌شوند ولی declare نشده‌اند (phantom
dependency — دو تا فقط در apps/mizban/package.json هستند، دو تا هیچ‌جا).
اضافه‌شان کن، `pnpm install` بزن (lockfile آپدیت شود)، و بقیه‌ی ۴ اپ
(payroll, ai-print, aatilis-panel, mizban) را هم برای همین کلاس مشکل چک کن.

## بعد از رفع بلاک‌کننده
یک build واقعی `docker build -f docker/prod/Dockerfile --build-arg APP_NAME=etebar ...`
را تا آخر تست کن (احتمالاً ۸-۱۵ دقیقه طول می‌کشد، میرور npm داخلی کند است — صبور
باش، هر ۴-۵ دقیقه چک کن، فایل خروجی را در background بنویس نه در foreground).
بعد از موفقیت: حجم ایمیج را اندازه بگیر (فاز ۵ بند ۱)، سپس بقیه‌ی فاز ۲
(نکات ۱ تا ۵ در بخش «مراحل باقی‌مانده») را برای هر ۳ اپ Next انجام بده.

## بعد از فاز ۲
به ترتیب: بقیه‌ی فاز ۴ (بندهای ۴، ۵، ۶، ۷، ۸) → فاز ۴ بند ۱ (node-linker، در
branch کاملاً جدا) → فاز ۵ (تأیید نهایی کامل + گزارش).

## یافته‌ی جانبی برای بررسی (نه فوری)
بند ۲.۴ این سند: pnpm 11 حین «Verifying lockfile against supply-chain policies»
به registry.npmjs.org عمومی (نه میرور داخلی) وصل می‌شود — هم build را کند می‌کند
هم ریسک on-prem دارد. اگر وقت شد بررسی کن آیا با تنظیم pnpm قابل غیرفعال‌سازی است.

## قیود (تغییر نده)
همان قیود همیشگی: Prisma engines آفلاین، میرورهای 192.168.1.72، نسخه‌های ثابت
(Node 22, pnpm 11.5.0, Prisma 6.10.1, Next 16.1.6, turbo 2.9.14)، استک mizban مستقل،
هیچ تغییری روی سرور production.
```

## خارج از محدوده

تغییر نسخه‌ی Node/pnpm/Prisma/Next، تغییر میرورها، تغییر معماری یا کد business logic
سرویس‌ها، هر تغییری روی سرور production (فقط ریپو). ادغام استک mizban با استک SaaS.

## گزارش نهایی

حجم قبل/بعد هر ایمیج، لایه‌های بزرگ باقی‌مانده، لیست phantom dependencyهای رفع‌شده،
یافته‌های بازبینی ساختاری اضافه (بدون اعمال)، و ریسک‌هایی که برای deploy روی سرور
مشتری (on-prem) باید در نظر گرفته شود.
