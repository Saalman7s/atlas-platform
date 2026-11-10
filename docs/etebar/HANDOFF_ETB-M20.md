# HANDOFF — ETB-M20: نمودار رشد ترازنامه‌ی ۳ سال در داشبورد اعتبار (۱۴۰۵/۰۸/۱۹)

> production روی `12e8d3e3` = `d386ce3c` (= `400e6951` + لندینگ ETB-M21) + cherry-pick کد ETB-M20 (کامیت‌های بخش «کامیت‌ها» + کارت ۴ طراحی تازه). ایمیج `atlas/etebar:etbm20` = `:local`. push نشد. اعداد مالی عمداً در git نیست.

## انجام شد
| کار | وضع |
|---|---|
| استخراج | `apps/etebar/scripts/import-balance-sheet.ts` (xlsx از وابستگی موجود `@atlas/excel-import`)؛ برچسب ردیف‌ها و تراز جمع‌ها را می‌سنجد. سال‌ها ۱۴۰۲/۱۴۰۳/۱۴۰۴ = شیت‌های «تراز 1402»، «تراز1403 »، «تراز 1404» (شیت ۱۴۰۵ در فایل نیست). دارایی = بدهی + حقوق مالکانه در هر سه سال برقرار است |
| داده | `SystemSetting` کلید `finance.balanceSheetGrowth` (dev نوشته شد). JSON و SQL ی upsert بیرون از مخزن: `~/داده/etebar/balance-sheet-growth-1402-1404.{json,sql}`. راه به‌روزرسانی: [`BALANCE_SHEET_GROWTH.md`](./BALANCE_SHEET_GROWTH.md) |
| کارت | `overview/_components/balance-sheet-growth-card.tsx` (apexcharts موجود) جای «نمودار تراز مالی — به‌زودی» در `/dashboard/overview`؛ فقط `FINANCE_ADMIN_ROLES` (SUPER_ADMIN/ADMIN)؛ دیگران همان پوشش به‌زودی. API `GET /api/finance/balance-sheet-growth` ⇒ 401/403 |
| کامیت‌ها | `103d1db1` `30b7a249` `37f16e62` (prisma بیرون از bundle کلاینت + `server-only`) `06091276` `0ee7ca47` — کارت ۴ (طراحی تازه، تأیید سعید پیش از deploy): `f506f81a` `bdf92e32` `a93b8b80` |
| تست | tsc/eslint سبز؛ مرورگر dev (ADMIN، پرسنل، بی کوکی؛ روشن/تیره؛ 1280/390) سبز پس از رفع ۵۰۰ |

## deploy

سعید از PMO تأیید کرد. سورس از `d386ce3c` (= prod وقت شروع؛ main دارای کامیت‌های barname/@atlas/ui بود که عمداً وارد نشد) با `git clone --shared --no-checkout` در یک مسیر scratch، سپس cherry-pick ی دنباله‌ای (بدون برنچ/worktree روی checkout اصلی):

| ترتیب | کامیت | توضیح |
|---|---|---|
| ۱ | `103d1db1` | کارت ۱ — نمودار + API + صفحه |
| ۲ | `30b7a249` | کارت ۲ — `--sql-out` + مستند (یک conflict بی‌ربط در `docs/core/ops/ledger/sessions.jsonl` با `--ours` کنار گذاشته شد — خارج از مسیر کارت) |
| ۳ | `37f16e62` | کارت ۳ — جدا کردن `balance-sheet-growth-shared.ts` (prisma بیرون از bundle کلاینت) |
| ۴ | `06091276` | اسکریپت ایمپورت از ماژول مشترک |
| ۵ | `0ee7ca47` | جای کارت در داشبورد |
| ۶ | `f506f81a` | **کارت ۴ (طراحی تازه، تأیید سعید)** — ۴ کاشی KPI (رشد حقوق مالکانه، کاهش بدهی، درصد سهم حقوق مالکانه، نسبت بدهی/حقوق)، نمودار ترکیبی ستون+خط، جدول خنثی برای دارایی/نقد؛ رنگ بر اساس «جهت خوب» نه علامت |
| ۷ | `bdf92e32` | رفع — حذف یک یادداشت سببی بی‌منبع |
| ۸ | `a93b8b80` | رفع — ترتیب زمانی نمودار در RTL |

sha نهایی سورس build: **`12e8d3e3`**. diff نهایی در برابر `d386ce3c` فقط `apps/etebar` + `docs/etebar` (۹ فایل، ۸۷۹+/۳-) — بدون وابستگی به main (SystemSetting، `FINANCE_ADMIN_ROLES`، `apexcharts`/`react-apexcharts`، `@atlas/excel-import`+`xlsx` همه از پیش در `d386ce3c` بودند).

- **بکاپ:** `/opt/atlas-stack/backup/etebar-deploy-etbm20-14050819/` — `etebar_db-pre-etbm20.dump` (۶۲۶KB، با `docker exec atlas-postgres-prod pg_dump -U atlas -d etebar_db -Fc`)، `docker-compose.yml`، `.env`.
- **rollback:** `docker tag atlas/etebar:local atlas/etebar:rollback-etbm20` (= etbm21/`534bc3f3d69f`) پیش از swap. رول‌بک: همان تگ روی `:local` + `docker compose up -d --no-build --no-deps --force-recreate etebar`.
- **build:** `scripts/deploy/turbo-build.sh etebar` از سورس بالا ⇒ `registry.aatilis.ir/atlas/etebar:12e8d3e3` ⇒ تگ محلی `atlas/etebar:etbm20` ⇒ `docker save | gzip | ssh tav docker load` ⇒ تگ `:local` ⇒ `docker compose up -d --no-build --no-deps --force-recreate etebar` (فقط etebar؛ migration نداشت — ۴۰ migration موجود، صفر pending).
- **زنده:** `2026-11-10T09:13:56Z` UTC (`۱۴۰۵/۰۸/۱۹ ۱۲:۴۳:۵۶ +۰۳:۳۰` تهران). کانتینر طی ~۲۰ ثانیه healthy شد.
- **داده:** `~/داده/etebar/balance-sheet-growth-1402-1404.sql` با `docker exec -i atlas-postgres-prod psql -U atlas -d etebar_db -v ON_ERROR_STOP=1 -f ...` اجرا شد (BEGIN/INSERT 0 1/COMMIT). تأیید: `SystemSetting` کلید `finance.balanceSheetGrowth`، `length(value)=1510`، `group=finance`، `type=json`. فایل از tav و از کانتینر postgres پاک شد.
- **دود:** `/` `200`، `/login` `200`، `/register/personnel/step-1` `200`، `/dashboard/overview` بی کوکی `307`، `GET /api/finance/balance-sheet-growth` بی کوکی `401`؛ کانتینر `healthy`؛ لاگ بی خطای Module not found/500؛ `/` هنوز نام نامزد ETB-M21 («یاسر دامرودی») دارد.
- **کوئری فقط‌خواندنی نقش‌ها (prod):** `SUPER_ADMIN`=۱ (۱ با `organizationId`)، `ADMIN`=۲ (۲ با `organizationId`)، `PERSONNEL`=۱۹۵. نقش `ORGANIZATION_ADMIN` در prod اصلاً وجود ندارد — یعنی گیت `canSeeBalanceSheetGrowth` (`FINANCE_ADMIN_ROLES` = `SUPER_ADMIN`,`ADMIN`) دقیقاً همان کاربرانی را می‌گیرد که در عمل مدیر تعاونی‌اند؛ موردی برای گزارش/تغییر نبود.

## باز
1. نما (کارت ۴، دستور سعید): برجسته = رشد حقوق مالکانه، کاهش بدهی، سهم حقوق مالکانه از جمع دارایی و نسبت بدهی به حقوق مالکانه (فرمول کنار هر شاخص مشتق)؛ جمع دارایی و نقد که کاهشی‌اند با رنگ خنثی و برچسب صادق نگه داشته شدند. هیچ عدد/سالی حذف یا ساخته نشد. با چشم سعید روی prod هنوز دیده نشده (دود فقط HTTP).
2. ستون «ابتدای دوره» در شیت‌ها خالی است (جز یک سلول کپی‌شده در ۱۴۰۴)؛ ارقام ۱۴۰۴ برچسب «ارزش تقریبی» دارند.
