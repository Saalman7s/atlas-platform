# HANDOFF — ETB-M25: deploy ی ETB-M24 + رفع موبایل (۱۴۰۵/۰۹/۰۲)

> production روی `c702a034` = نسخه‌ی قبلی prod (`12e8d3e3`) + ۷ کامیت ETB-M24 (`7a5c0ffe`) + ۴ رفع موبایل ETB-M25.
> - ایمیج: `atlas/etebar:etbm25c` = `:local` (id روی LXC `ed8239de61df`).
> - زمان زنده شدن: 23:01:30Z ی ۲۲ نوامبر (۰۲:۳۱ تهران، ۱۴۰۵/۰۹/۰۲).
> - migration نداشت. push نشد.
> - سورس deploy در مخزن موقت `jobs/fa89259c/tmp/etbm25-src` است. تاریخچه‌ی prod هنوز از main جداست؛ cherry-pick‌ها با `-x` ثبت شده‌اند.

## انجام شد
| کار | وضع |
|---|---|
| وضع اولیه | deploy ی ETB-M24 نرسیده بود. prod روی `etbm20` بود. pve1 حدود ۱۰ ساعت پیش ری‌استارت شده بود و ایمیجی روی forge نمانده بود. |
| علت گیر build ی ETB-M24 | ۱) در کپی غیرگیت `forge:/data/src/atlas-platform`، ۱۳ فایل بی‌صاحب از همگام‌سازی شهریور مانده بود و Turbopack را می‌شکست. ⇒ build از پوشه‌ی تازه‌ی `/data/src/etbm25-build` (فقط `git ls-files`). ۲) دیسک ریشه‌ی forge ۱۰۰٪ پر بود ⇒ `docker builder prune -af` (۳۶.۷G). |
| deploy ۱ (ETB-M24) | ایمیج `etbm24`، زنده 22:15:41Z. بکاپ `/opt/atlas-stack/backup/etbm25-20261122T221500Z/`. تست سریع سبز. |
| رفع موبایل | `0f02b20b`+`1ce5c7a0`: popup تقویم `absolute end-0`. `86b44d40`: منوی کناری در SSR موبایل `hidden` (علت اصلی پهنای ۵۸۵px). `8a54241a`+`4ec5b7e1`: `min-w-0` روی DataGrid/Table/ScrollArea/CardTable/Tabs/ToolbarHeading و `flex-wrap` روی Toolbar، تسویه‌ها و سازمان‌ها. همه در `packages/core/ui`، پس اپ‌های دیگر هم از آن سود می‌برند. |
| سنجش dev | ۲۴ صفحه‌ی داشبورد در ۳۷۵، ۳۹۰ و ۱۲۸۰: `scrollWidth == innerWidth`. تقویم داخل viewport در RTL و LTR. اسکریپت‌ها در `jobs/fa89259c/tmp/verify/final.js`. |
| deploy ۲ | ایمیج `etbm25c`. بکاپ `/opt/atlas-stack/backup/etbm25c-20261122T230058Z/` (dump ۶۸۶KB، ۵۶ جدول؛ compose و `.env`). تست سریع: `/` و `/login` 200، `/dashboard/*` 307 به login، API 401، `reset-sabt-lock` 401، providers و csrf 200، «نامزد» ۰، لاگ تمیز. |
| ۱۳۴۲/۰۱/۰۱ | مقدار ذخیره‌شده درست است (`1963-03-21`، roundtrip ۴۴۱۹۵ تاریخ سبز). فقط در جدول تقویم، روز ۱ آن ماه یک ستون جابه‌جا (زیر جمعه) دیده می‌شود. باگ کتابخانه‌ی `react-date-object` است. |

## rollback
- به ETB-M24 بی رفع موبایل: `docker tag atlas/etebar:rollback-etbm25c atlas/etebar:local && cd /opt/atlas-stack && sudo -n docker compose up -d etebar`.
- به نسخه‌ی پیش از کل این موج: `rollback-etbm25` (= `etbm20`).

## باز
1. هیچ‌کدام با حساب واقعی روی prod با چشم دیده نشده‌اند: قفل‌های شاهکار و ثبت احوال، کارت ترازنامه برای عضو، و تقویم موبایل.
2. ستون غلط روز در جدول تقویم برای سال‌های ۱۳۰۹ و ۱۳۴۲. رفعش یعنی patch یا جایگزینی تقویم کتابخانه. اولویتش کم است.
3. forge: داکر با containerd snapshotter کار می‌کند، پس ایمیج‌ها و کش build روی SSD ی ریشه (۴۶G) می‌نشینند. پیشنهاد به سعید: تایمر هفتگی `docker builder prune`. سعید هنوز تصمیم نگرفته. داده‌ها (DB، minio) روی `/data` (HDD، `tank/shakhsi`) هستند.
4. `ssh tavonigas-remote` (پورت عمومی 2082) رد می‌شود. راه کارکننده ProxyCommand از طریق `root@10.0.0.5` (pve1) است. انتقال ایمیج: روی pve1 `ssh saeed@192.168.100.71 'sudo docker save …' | pct exec 201 -- docker load` (~۹۰ ثانیه).
5. `Sheet` ی منوی موبایل در `bottom-nav.tsx` هنوز `side="left"` فیزیکی دارد.
6. ARC-M1 در کارتابلش خبر گرفت. پایلوت etebar آزاد است.

## موج jalaali-js (پس از deploy ۲)
- **`55fde2d9`:** موتور `packages/core/persian-date` به `jalaali-js@2.0.1` رفت (تقویم سفارشی `src/calendars/persian-jalaali.ts`) و hack ی `intlVerifiedIso` حذف شد.
- **`57793a71`:** همه‌ی محاسبه‌ی شمسی etebar به پکیج رفت (grep در `apps/etebar` صفر). `@atlas/kyc` هم روی همان موتور رفت.
- **`2bfff1e1`:** `check-exports.ts`. **`8976cdde`:** `docs/core/persian-date/MIGRATION.md` (نقشه‌ی شبک، وکیل‌یار و بازار + دو باگ بازار و وکیل‌یار).
- **هم‌ارزی قدیم و جدید:** ۲۲۰۸۰ حالت، ۰ اختلاف. round-trip ۴۴۱۹۵ و exports ۱۴۷۶۲ تاریخ، همه سبز.
- **deploy ۳:** دستیار ETB-M25-09 آن را با دو دروازه انجام داد: ۱) هم‌ارزی، ۲) سنجش زنده‌ی انتخابگر روی dev (فایل `jobs/fa89259c/tmp/jalali/LIVE_OK`/`LIVE_FAIL`). نتیجه در بخش «deploy ۳» زیر است. اگر آن بخش نیست، deploy ۳ نرفته و prod روی `c702a034` است.

## کار اول جانشین (تصمیم سعید ۱۴۰۵/۰۹/۰۲): یکی کردن prod با main
- prod الان شاخه‌ی جدای cherry-pick است (`jobs/fa89259c/tmp/etbm25-src`). از ETB-M21 کامیت‌های `@atlas/ui` و بارنامه ی main عمداً وارد نشده بودند.
- فاصله‌ی فعلی: در `apps/etebar` فقط فایل‌های موج jalaali. در `packages/` ۹۵ فایل: `ui` ۱۱ و `database` ۲۰؛ بقیه پکیج‌هایی است که etebar مصرف نمی‌کند. ۳۲۶ کامیت از merge-base.
- **گام‌ها:**
  1. فهرست پکیج‌هایی که etebar واقعاً import می‌کند و diff ی آن‌ها بین prod و main.
  2. migrationهای etebar در main نسبت به `_prisma_migrations` ی prod (باید ۰ باشد).
  3. تست مرورگر کامل موج روی dev (impl-tester).
  4. build از main روی forge، در پوشه‌ی تازه.
  5. deploy با بکاپ و tag برگشت.
- از آن به بعد همیشه از main deploy شود و cherry-pick کنار برود.
- **مسیر build/deploy:** forge در `/data/src/<پوشه‌ی تازه>` (نه `/data/src/atlas-platform` که فایل کهنه دارد). انتقال روی pve1 با `ssh saeed@192.168.100.71 'sudo docker save …' | pct exec 201 -- docker load`. LXC با ProxyCommand از `root@10.0.0.5` (پورت عمومی 2082 رد می‌شود).
- **باز دیگر:** تایمر هفتگی `docker builder prune` روی forge (منتظر سعید)، `Sheet side="left"` در `bottom-nav.tsx`، مهاجرت شبک، وکیل‌یار و بازار به پکیج (با مدیران خودشان، طبق MIGRATION.md).

## deploy ۳ — لغو شد و در «prod = main» ادغام شد
- ساعت ۰۰:۵۵ ی ۱۴۰۵/۰۹/۰۲ به خاطر کندی متوقف شد. build هنوز شروع نشده بود.
- prod همچنان روی `c702a034` (`etbm25c`) است و دست نخورده.
- build از main خودبه‌خود موج jalaali را هم دارد، پس دیگر deploy ی cherry-pick جدا لازم نیست.
- سنجش زنده‌ی انتخابگر، که نیمه‌کاره ماند، این‌ها را سبز دید:
  - **چک ۱:** گرید ۱۳۴۲ در 375 و 1280. اسکرین‌شات `1342_farvardin_grid.png` و `375_1342_farvardin_grid.png` در `jobs/fa89259c/tmp/jalali/`.
  - **چک ۲:** ۱۴۰۳/۱۲/۳۰ وجود دارد و انتخاب می‌شود؛ اسفند ۱۴۰۴ روز ۳۰ ندارد.
- چک‌های ۳ تا ۵ (ماه پیش‌فرض، صفحه‌های تسویه و سرریز) هنوز دیده نشده‌اند و جزو تست مرورگر جانشین‌اند.
