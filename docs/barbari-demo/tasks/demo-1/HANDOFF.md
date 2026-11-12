# HANDOFF — BRB-M3 (نشست «BRB-M2») — دموی سامانه‌ی مدیریت بارنامه: پایان موج ۶

> **تاریخ:** ۱۴۰۵/۰۸/۲۰ (2026-11-11). در دفتر BRB-M3: ردیف BRB-M2 در دفتر یک ردیف کهنه‌ی «card 13» بود و بسته شد،
> ولی عنوان نشست BRB-M2 ماند. منبع: وضعیت زنده‌ی مخزن در `67501d86`.
> قبلی: BRB-M1 (کارت‌های ۱ تا ۲۲) — متن کامل در `git show 1f2d4052:docs/barbari-demo/tasks/demo-1/HANDOFF.md`.

## وضعیت — دمو آماده‌ی جلسه است
- **اپ:** `apps/barname` (اپ محصول، چندمستأجری؛ این باربری نخستین tenant است). در dev روی `http://localhost:3017` و در LAN روی `http://192.168.2.11:3017`.
- **بالا آوردن:** `docker compose -f docker-compose.dev.yml up -d barname`. seed از میزبان اجرا می‌شود (`docs/barbari-demo/RUNBOOK.md`). سرویس در پایان این نشست stop شد.
- **مسیر جلسه:** [`docs/barbari-demo/DEMO_SCRIPT.md`](../../DEMO_SCRIPT.md) — ۱۳ امکان بند ۲ پیوست ۱ به همان ترتیب، به‌علاوه‌ی لاگین‌ها و پیش‌راه‌اندازی.
- **کارت‌های ۱ تا ۳۴ تمام و کامیت شده‌اند** (جدول PACK §۶، `git log --grep 'BRB-M3'`). tsc برای barname و etebar صفر خطا دارد.

## کارهای این نشست
| کارت | کار | کامیت |
|---|---|---|
| ۲۳ | `currentUser<TRole>` ی generic در `@atlas/auth` (از BRB-M1) | e34efad7 |
| ۲۴ | برگرداندن mount ی demos؛ seed از میزبان؛ RUNBOOK | 87a52ddd |
| ۲۵ | `Discrepancy.clientUuid @unique` و replay بی‌تکرار | a8cd1511 |
| ۲۶ | فرمت ریال/عدد ← `@atlas/persian-text`؛ پنجره‌ی شمسی ← `@atlas/persian-date` | e70d4021 |
| ۲۷ | پکیج تازه‌ی `@atlas/offline` | e94e20ce |
| ۲۸ | `DetailList`/`DetailHero` در `@atlas/ui` | 43532a58 |
| ۲۹ | `KpiCard`/`KpiGrid`، `FeatureNotEnabledNotice`؛ ناحیه‌ی آپلود روی `useFileUpload` | 2c1064ab |
| ۳۰ | `OfflineIndicator`، `useBodyClass` و `useScrollPosition` در `@atlas/ui` | 3031c91e |
| ۳۱ | helper ی آپلود/presign در `@atlas/s3` | a8502f72 |
| تست | تست مرورگر نهایی، ردیف‌های ۱ تا ۴ و smoke ✅ | 3356cca6 |
| ۳۲ | step های `offline`/`waitForText` در `scripts/ops/flow-check.mjs` | e4addd25 |
| ۳۳ | باگ آفلاین: React Query جهش را در حالت آفلاین نگه می‌داشت ⇒ `networkMode:'always'`؛ ردیف ۵ ✅ | 430ed48e |
| ۳۴ | DEMO_SCRIPT، جدول ت۱۲ و وضعیت PACK | 9d92d56c، 67501d86 |

**تست مرورگر نهایی:** هر ۵ ردیف ✅ (صدور ← ارسال ← رسید ← توزیع ← تحویل بی کد ملی · پیامک گیرنده و `/track` · گزارش ماهانه‌ی شمسی · dispatch و import بی خطای کنسول · آفلاین ← «در صف» ← آنلاین ← دقیقاً یک بارنامه). smoke صفحه‌های موج ۶ هم ✅. flowها در `docs/barbari-demo/testing/flows/{wave-final,offline-queue}.json` هستند.

## به core رفت / ماند / معادل core
جدول کامل و مرجع: [`DECISIONS.md` §ت۱۲](./DECISIONS.md). خلاصه:
- **به core رفت:** `@atlas/auth` (currentUser generic) · `@atlas/persian-text` (toPersianDigits، formatRial، formatPersianNumber، percentChange) · `@atlas/persian-date` (پنجره‌ی ماه شمسی) · `@atlas/offline` (پکیج تازه) · `@atlas/ui` (DetailList، DetailHero، KpiCard، KpiGrid، FeatureNotEnabledNotice، OfflineIndicator و دو hook) · `@atlas/s3` (putDataUrlObject، putFileObject، presignedGetUrl) · `flow-check` (step های offline و waitForText). پیش‌تر هم SignaturePad و دو hook ی URL.
- **در اپ ماند (دامنه):** وضعیت‌ها و برچسب‌های بارنامه، شماره‌گذاری پیشوند-شعبه، تسویه، متن‌های فارسی، `sw.js` (worker ی کلاسیک نمی‌تواند پکیج import کند)، `BUCKET` و `presignedRedirect`.

## برای CORE (کارت BRB نمی‌شوند)
۱) `dev-ctl` هنوز barname را نمی‌شناسد · ۲) `formatCurrency`/`toPersianDigits` در ۷ اپ تکرار است ⇒ هر اپ در نوبت خودش به `@atlas/persian-text` سوییچ کند · ۳) تم Metronic و پوسته‌ی layout در ۶ اپ کپی شده است · ۴) `UserHero` روی `DetailHero` بازنویسی شود · ۵) `PrintDocument` گزینه‌ی A5 ندارد · ۶) `flow-check --gate-only` برای اپ‌های bind-mount همیشه exit 3 می‌دهد · ۷) درس عمومی: هر mutation ی صف‌پذیر آفلاین در اپ‌های دیگر هم `networkMode:'always'` می‌خواهد.

## پرسش‌های باز دامنه (با پیشنهاد؛ در DEMO_SCRIPT هم آمده)
1. فرمول تسویه: درصد به‌علاوه‌ی مبلغ ثابت، قابل‌تنظیم، با برچسب «نمونه».
2. چاپ: A5 یک‌برگی با برچسب «نمونه — بدون ارزش قانونی».
3. حجم روزانه: seed ~۲۵۰ در روز کاری است و پارامتر `demo.json` است.
4. بی ماژول dispatch، «ارسال شد/رسید» یک دکمه‌ی دستی است ⇒ با مشتری تأیید شود.
5. شماره‌ی موقت آفلاین `موقت-N` است و شماره‌ی واقعی هنگام sync داده می‌شود.

## BRB-M7 — پنج اصلاح سعید پس از دیدن دمو (۱۴۰۵/۰۸/۲۱)
| # | اصلاح | کامیت |
|---|---|---|
| ۱ | نشان کامیون بارنامه (`public/icon.svg` منبع؛ favicon، icon، apple-touch و PWA ی 192/512) جای نشان تعاونی گاز | d1fe79a9 |
| ۲ | موبایل: `min-w-0` روی `.wrapper` ی layout و `overflow-x-auto` روی جدول‌های گزارش ماهانه و تسویه؛ در ۳۹۰px همه‌ی ۱۴ صفحه عرض ۳۹۰ دارند | cf4abd5f |
| ۳ | منوی پایین: «خانه» ← «پیشخوان» | fb3297f3 |
| ۴ | سابقه‌ی تغییرات: seed هیچ ActivityLog نمی‌ساخت ⇒ seed حالا ~۶۶ هزار ردیف هم‌واژه با API می‌سازد؛ dispatch و import هم لاگ می‌نویسند | 36d01443 |
| ۵ | خودِ دکمه دیده نمی‌شد (سعید): دکمه‌ی «بارنامه جدید» در فهرست برای ISSUER و پیوند «فهرست بارنامه‌ها» در صفحه‌ی چاپ. صدور طبق ت۹ فقط ISSUER است ⇒ پرسش باز: مدیر سامانه هم صادر کند؟ | 02aafddc |

سنجش: tsc صفر؛ `testing/flows/brb-m7-fixes.json` ✅ (ISSUER ← دکمه ← ثبت ← فهرست، و لاگ‌ها برای admin). dev در این نشست روی **3027** بالا بود، چون prod ی `barname-demo.service` پورت 3017 را روی همین ماشین دارد: `docker compose -f docker-compose.dev.yml -f <override با ports: !override 3027:3000 و NEXTAUTH_URL> up -d barname`.

### بسته‌ی prod (برای CORE، اجرا فقط با تأیید سعید)
مرجع روال: `aatilis_ops/اسناد/فنی/سرور دفتر/scripts/barname-demo-README.md`. نسخه‌ی فعلی تگ `barname-demo-1` (`79b3f677`) است.
1. تگ `barname-demo-2` روی کامیت HEAD ی این نشست (شامل ۵ کامیت بالا؛ migration ی schema **ندارد**) ⇒ push به mirror ی `/srv/git`.
2. در `/srv/barname-demo/atlas-platform`: `fetch` + `checkout barname-demo-2` ⇒ همان build ی CORE-M77 (install `--filter '@atlas/barname...'`، `db:generate:barname`، build ی `@atlas/barname^...`، `next build`، کپی `.next/static` و `public` به standalone). **`public` حتماً دوباره کپی شود** (آیکن‌ها).
3. پشتیبان DB: `pg_dump barname_demo > barname_demo-pre-brb-m7.sql`.
4. seed ی دمو روی `barname_demo` (`BARNAME_DATABASE_URL=…/barname_demo pnpm --filter @atlas/database db:seed:demo:barname`). ⚠️ seed ردیف‌های عملیاتی همین carrier را پاک و از نو می‌سازد ⇒ هر چه روی prod دستی ثبت شده از بین می‌رود (تا امروز DB بعد از seed ی ۰۸/۲۰ هیچ بارنامه‌ی تازه‌ای نداشت). بی این گام، «سابقه‌ی تغییرات» فقط رویدادهای تازه را نشان می‌دهد.
5. `systemctl restart barname-demo`.
6. سنجش: `/icon.svg` ‏200؛ ورود admin ⇒ `/dashboard/logs` ردیف دارد؛ ورود `09120001012` ⇒ `/dashboard/waybills` دکمه‌ی «بارنامه جدید» دارد؛ در گوشی منوی پایین «پیشخوان» دارد و گزارش تسویه افقی بیرون نمی‌زند؛ `psql -d barname_demo -c 'select count(*) from "ActivityLog"'` ≈ ۶۶ هزار.
7. Rollback: `checkout barname-demo-1` + rebuild + restart؛ DB از `barname_demo-pre-brb-m7.sql`.

## گام بعد
با سعید: جلسه‌ی دمو با DEMO_SCRIPT و پاسخ ۵ پرسش بالا. دموساز (DMS) loader را به core می‌برد؛ قرارداد loader در `RUNBOOK.md` است.
