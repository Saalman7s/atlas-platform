# aatilis-panel / wp-mirror فاز ۲ب — سرویس مخزن به‌روزرسانی

spec: `docs/aatilis-panel/plans/WP_LOCALIZATION.md` §۳ (معماری هدف)، §۷-۱ تا §۷-۴ (تصمیم‌های بسته)، §۸ (جدول فازها) · audit: `docs/aatilis-panel/plans/UPDATE_SERVER_AUDIT.md` (جدول «برآورد به‌روزشدهٔ فاز ۲ب»)
status: **فقط** همین `PACK.md`. نه در `ROADMAP.md`، نه در `WP_LOCALIZATION.md` — آن‌ها در پایان فاز یک‌بار به‌روز می‌شوند.
copy reference for this phase: `services/ai-print-api` (کوچک‌ترین اسکلت NestJS این مخزن — ۵۷ فایل زیر `src/`، در برابر ۸۳ فایل `kalapix-api`؛ تنها سرویسی که `Dockerfile` و `.env.example` دارد) · in-core: `@atlas/nestjs` را **مصرف کن** (`packages/core/nestjs`)
parallel sessions: ۱ (کارت‌ها متوالی‌اند، نه موازی). Commit prefix: `feat(wp-mirror):` مگر کارت چیز دیگری بگوید.
preflight: `PREFLIGHT PASS` روی ۲۵ از ۲۶ بررسی. تنها شکست `services/ai-print-api/eslint.config.mjs` بود که **وجود ندارد** — این نقص کارت نیست، واقعیت مخزن است و بند «لینت» پایین از همان درآمد.

> 🔴 **«پلن الف» بسته است و در این pack باز نمی‌شود.** §۷-۴ (۱۴۰۵/۰۶/۱۵، تأیید سعید): `services/wp-mirror` یک سرویس NestJS تازه است، **نه** wrapper دور `/www/scripts/nightly_wp_hardening.py`. دلیل ثبت‌شده: مخزنی با API، تاریخچهٔ نسخه، sha256 و لایسنس که به سایت‌های **بیرون سرور خودمان** هم سرو شود. اگر کارتی به پلن ب میل کرد، کارت غلط است.
>
> 🔴 **فقط بخش ۷ اسکریپت شبانه جانشین می‌شود.** شش بخش دیگر (`DISABLE_WP_CRON`، سخت‌سازی nginx، LiteSpeed Cache، Redis object cache، `AATILIS_OUTAGE_MODE`، auto-update هسته) کار امنیتی‌اند و از یک incident واقعی درآمده‌اند. مسیرشان `docs/aatilis-panel/features/SERVER_HARDENING.md` است و مستقل جلو می‌رود. **هیچ کارتی در این pack به آن‌ها دست نمی‌زند.**
>
> 🔴 **الگوی strangler — بخش ۷ خاموش نمی‌شود.** ۵۹ سایت زنده به اسکریپت شبانه وابسته‌اند. هر دو موازی می‌مانند تا زیرفاز ۲ب-۴ خروجی `wp-mirror` را با لاگ اسکریپت مقایسه و اثبات کند. **هیچ کارتی در این pack روی سرور زنده چیزی غیرفعال، حذف یا بازنویسی نمی‌کند.** این قید عملیاتی است، نه سلیقه.
>
> 🔴 **رمز و باینری تجاری وارد git نمی‌شود.** `~/projects/wordpress/.env`، `~/projects/wp-builder/.env`، `~/projects/wp-builder/.env.example` و `~/projects/wp-builder/site.config.json` (رمز ادمین متن ساده) رمز سایت **مشتری واقعی** است — قاعدهٔ «اعتبارنامهٔ dev مستند می‌شود» این‌جا اعمال **نمی‌شود**. `elementor-pro-localization/` (۵۷۲M باینری تجاری) ورودی فازهای ۴ و ۵ است، نه این فاز، و بدون تعیین تکلیف لایسنس وارد git نمی‌شود. SSD لپ‌تاپ ~۹۴٪ پر است؛ هیچ کارتی چیزی انبوه کپی نمی‌کند.
>
> ⚠️ **`apps/aatilis-panel/**` مال این pack نیست.** نشست `AAT-M1` (یکی‌کردن `onboarding-uzify` با پنل) مالک آن است و `AAT-M3` مالک `packages/aatilis/ai-site/src/generate/**`. اگر کارتی لازم شد `apps/aatilis-panel/**` را لمس کند، **اول با `AAT-M1` هماهنگ شود** — تنها نقطهٔ تماس سه مدیر همین است. UI مارکت‌پلیس و لایسنس **فاز ۳** است، نه ۲ب.

## محیط — سنجیده‌شده ۱۴۰۵/۰۷/۱۸ (2026-10-10). دوباره نسنجید.

| چیز | مقدار سنجیده‌شده |
|---|---|
| پورت `wp-mirror` | **۴۰۳۰** — آزاد است. گرفته‌ها: `3002–3015`, `3913`, `4010` (ai-print-api), `4020` (kalapix-api), `5432`, `8090`, `9000`, `9011` |
| دسترسی بالادست از این لپ‌تاپ | **هیچ بلاکی نیست.** `api.wordpress.org/core/version-check/1.7/?version=6.9` → `200`، ۲۲۹۹ بایت · `core/stable-check/1.0/` → `200`، ۲۲۵۰۸ بایت · `s.w.org/images/core/emoji/.../1f600.svg` → `200` · `downloads.wordpress.org/release/wordpress-6.9.zip` → `200`، ۱۱٫۵MB در ۱۲ ثانیه |
| پاسخ واقعی `version-check` برای ۶.۹ | `{"offers":[{"response":"upgrade","download":"https://downloads.wordpress.org/release/wordpress-7.1.3.zip","locale":"en_US","packages":{...}}]}` — یعنی فیلدی که mirror باید بازنویسی کند `offers[].download` و `offers[].packages.*` است |
| `@atlas/nestjs` چه می‌دهد | **فقط دو چیز**: `StructuredLoggerService` و `createRateLimitMiddleware`. §۴ سند اصلی آن را «اسکلت NestJS» می‌نامد — **غلط است**؛ اسکلتی ندارد. اسکلت از `services/ai-print-api` کپی می‌شود |
| پکیج‌های core موجود | `@atlas/jobs`, `@atlas/s3`, `@atlas/scheduler` (`main: ./src/index.ts`), `@atlas/wp-l10n`, `@atlas/persian-text`, `@atlas/crypto` — همه هستند. **هیچ‌کدام در کارت ۱ یا ۲ لازم نیست** (نه DB، نه صف، نه S3 تا زیرفاز ۲ب-۲) |
| `docker/prod/Dockerfile.api` | از قبل پارامتریک است: `ARG SERVICE_NAME`, `ARG SERVICE_PORT`, `ARG SERVICE_HEALTH_PATH`. **Dockerfile تازه لازم نیست** — فقط یک target در `docker/docker-bake.hcl` |
| target های `docker-bake.hcl` | `etebar, payroll, ai-print, ai-print-api, mizban, vakil-yar, aatilis-panel, kalapix, kalapix-api, kalapix-worker` — `wp-mirror` نیست |
| شکل مسیر health این مخزن | `@Controller('api/v1/health')` + `@Get('live')` + `@Get('ready')` |
| تعداد پروژهٔ workspace امروز | **۴۹** (۱۰ apps + ۲۴ core + ۷ aatilis + ۴ ai-print + ۳ services + ریشه). با `wp-mirror` می‌شود **۵۰** |
| `api.wordpress.org` / `s.w.org` در مخزن | فقط در `packages/core/wp-l10n/src/rules/**` (+ تست‌هایشان). **هیچ کد شبکه‌ای موجودی نیست که الگو بگیری** — مطابق نتیجهٔ ۲الف |
| دامنه‌ها **پارامترند، نه هاردکد** | `api-domain.ts` و `static-domain.ts` با `params.apiHost` / `params.staticHost` کار می‌کنند. §۷-۱: هستهٔ بومی‌شده به **`api.payamchin.ir` / `s.payamchin.ir`** حرف می‌زند؛ **`updates.uzify.ir`** کانال توزیع افزونهٔ تجاری است و کار **۲ب-۳** است |
| `nexus` | `Up` — ولی در `docker-compose.dev.yml` نیست و بعد از ریبوت خودکار بالا نمی‌آید. هر `pnpm` روی هاست به آن بند است |
| لینت | **هیچ‌یک از دو سرویس موجود فایل `eslint.config.*` ندارد** گرچه هر دو `"lint"` را در `package.json` اعلام کرده‌اند. پس `lint` در هیچ تست پذیرشی این pack نیست و کارت ۱ هم `lint` اعلام نمی‌کند — `typecheck` دروازه است |

## Ownership / status

مسیر هر کارت انحصاری است. هر مسیر در دقیقاً یک ردیف.

| # | paths (exclusive) | زیرفاز | agent | wave | status | commit |
|---|---|---|---|---|---|---|
| [۱](./cards/01.md) | `services/wp-mirror/**` **به‌جز** `src/upstream/**` و `src/mirror/**` · بلوک تازهٔ `wp-mirror` در `docker-compose.dev.yml` · target تازهٔ `wp-mirror` در `docker/docker-bake.hcl` · `pnpm-lock.yaml` | ۲ب-۱ | `impl-build` | ۱ | ⬜ | |
| [۲](./cards/02.md) | `services/wp-mirror/src/upstream/**` · `services/wp-mirror/src/mirror/**` · `services/wp-mirror/src/app.module.ts` (**منتقل‌شده از کارت ۱**، فقط ویرایش) · `docs/aatilis-panel/plans/wp-mirror/UPSTREAM_ENDPOINTS.md` | ۲ب-۱ | `impl-build` | ۲ | ⬜ | |

**کارت ۲ قبل از لند شدن کامیت کارت ۱ dispatch نمی‌شود** — `app.module.ts` را کارت ۱ می‌سازد و کارت ۲ ویرایش می‌کند. این تنها درز مالکیتی pack است و عمدی است (ت۲۷): تست پذیرش کارت ۲ **ثبت ماژول در `app.module.ts`** را می‌سنجد، نه فقط ساخته‌شدن فایل‌ها.

## نقشهٔ زیرفازها — کارت‌های ۲ب-۲ تا ۲ب-۴ هنوز نوشته نشده‌اند

برآورد `UPDATE_SERVER_AUDIT.md`، دست‌نخورده. جمع ۴–۵ نشست.

| زیرفاز | خروجی | نشست | وضعیت کارت |
|---|---|---|---|
| ۲ب-۱ | اسکلت NestJS + endpoint آینهٔ هستهٔ وردپرس | ۱ | کارت ۱ و ۲ همین pack |
| ۲ب-۲ | sync زمان‌بندی‌شده با `@atlas/scheduler` (§۷-۳) + واکشی `fa_IR` و `twentytwentytwo` (موکول از فاز ۱) | ۱ | ⬜ نوشته نشده |
| ۲ب-۳ | endpoint افزونهٔ تجاری: نسخه‌بندی + sha256 + mu-plugin نمونهٔ سمت کلاینت. دامنه: `updates.uzify.ir` | ۱–۲ | ⬜ نوشته نشده |
| ۲ب-۴ | تست پذیرش end-to-end روی یک وردپرس واقعی (aaPanel لپ‌تاپ) + مقایسهٔ موازی با لاگ اسکریپت شبانه | ۱ | ⬜ نوشته نشده |

فاز ۳ (اسکیمای §۵ + لایسنس + UI مارکت‌پلیس در `apps/aatilis-panel/`) **بیرون مرز این pack** است.

## انتخاب agent — یک خط برای هر کارت

| # | agent | چرا |
|---|---|---|
| ۱ | `impl-build` | سرویس تازه + نقاط تماس مونوریپو (compose، bake، lockfile). همان خانوادهٔ کاری که §۳ پروتکل برای `impl-build` تعریف کرده؛ `impl-feature` الگوی موجود را دنبال می‌کند و این‌جا الگو نیست |
| ۲ | `impl-build` | پروتکل `api.wordpress.org` از مستندات و از سورس خام استخراج می‌شود، نه از مخزن. هیچ مبدأ در مخزن ندارد (جدول محیط، ردیف `api.wordpress.org`) |

## دفتر پختگی

`./scripts/ops/ledger.sh best wp-mirror` → **هیچ ردیفی**. برای `update-server` و `nestjs-service` هم هیچ. تنها ردیف این اپ `wordpress-hosting L2 local` (`commit:c84aecbf`) است و ربطی به مخزن به‌روزرسانی ندارد. پس هیچ «مصرف کن، کپی نکن»ی برای ۲ب وجود ندارد — جدول محیط بالا جانشین آن است. ردیف‌های ۲ب در پایان فاز با شاهد ثبت می‌شوند.
