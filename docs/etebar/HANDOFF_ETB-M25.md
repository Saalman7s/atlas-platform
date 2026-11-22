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
