# PACK — kalapix / بستن (closeout): تست پذیرش ۶ و ۷، پروداکشن، بازنشستگی بایگانی

> roadmap: [`../../ROADMAP.md`](../../ROADMAP.md) · تصمیم‌ها: [`../../DECISIONS_PENDING.md`](../../DECISIONS_PENDING.md)
> طرح تست‌ها: [`../../ACCEPTANCE_TESTS.md`](../../ACCEPTANCE_TESTS.md)
> نشست مدیر: `KPX-M2` (جانشین `ed03a2d5` که بدون handoff تمام کرد)
> این فاز شمارهٔ روادمپی ندارد — کار باقی‌ماندهٔ بستن فازهای ۶/۷ و بازنشستگی پایتون است.

---

## راستی‌آزمایی پروداکشن — ۱۴۰۵/۰۷/۰۲ (2026-09-24)

یافتهٔ ۰۶/۲۶ **بدون تغییر هنوز درست است**. مستقیم روی `tavonigas-local` چک شد (فقط‌خواندنی):

| سنجه | ۰۶/۲۶ | **۰۷/۰۲ (امروز)** |
|---|---|---|
| کانتینرها | هر سه `Up 9 days` | هر سه بالا، `Up 46 hours` (ری‌استارت سرور) |
| ایمیج `atlas/kalapix:local` | build ۲۰۲۶-۰۸-۳۱ | **همان** `2026-08-31T17:43:29` |
| `kalapix_db` | ۹ مگابایت | **۹۰۰۶ kB** |
| `products` / `sites` / `images` / `store_products` | ۰ | **۰ / ۰ / ۰ / ۰** |
| migrationها | ۴، آخری `20260830222025_add_undo_log` | **همان ۴، همان آخری** |
| جدول `users` | نیست | **نیست** (۲۱ جدول، بدون `users` و بدون `source_domains`) |
| باکت MinIO `kalapix-images` | نیست | **نیست** (`aip-assets`, `invoices`, `personnel`) |
| دیسک `/` سرور | ۴۱G آزاد | ۳۳G آزاد (۶۲٪ مصرف) |

**یافتهٔ نو — alias ی `tavonigas-remote` امروز جواب نمی‌دهد.**
`ssh tavonigas-remote` → `connect to host 10.0.1.1 port 2082: Connection timed out`
(تونل وایرگارد پایین است)، در حالی که `tavonigas-local` (192.168.100.70) سالم جواب داد.
مهم است چون کار ۶ روادمپ پیش‌فرض `SSH_HOST` اسکریپت دیپلوی را روی همین
`tavonigas-remote` گذاشت. از داخل شبکهٔ تعاونی باید `SSH_HOST=tavonigas-local` داد.
این یک باگ نیست — ولی اگر کسی فرض کند «alias درست شده پس کار می‌کند»، سر دیپلوی
حضوری همان‌جا گیر می‌کند.

**نتیجه:** هیچ‌چیز دربارهٔ پروداکشن از ۰۶/۲۶ عوض نشده. ردیف فاز ۸ در جدول «وضعیت کلی»
روادمپ («✅ دیپلوی شد — روی سرور تعاونی بالاست») هنوز گمراه‌کننده است.

---

## وضعیت واقعی بایگانی — ۱۴۰۵/۰۷/۰۲

| کار روادمپ | وضعیت ثبت‌شده | **وضعیت واقعی امروز** |
|---|---|---|
| ۱ — کپی به هارد اکسترنال | 🚧 در حال اجرا | ⛔ **قابل‌راستی‌آزمایی نیست** — `/media/saeed/Saeed_s Box/` وجود ندارد (هارد mount نیست) |
| ۲ — backfill ۶٬۴۹۸ رکورد به MinIO دِو | ✅ | ✅ تأییدشده در روادمپ (۵۶٬۸۱۳ از ۵۶٬۸۱۶) |
| ۳ — حذف نسخهٔ محلی | ⬜ | ⛔ مسدود به ۱ |

بایگانی محلی هنوز **۴۵G** است؛ دیسک `/` لپ‌تاپ **۹۴٪** (۳۲G آزاد از ۴۶۶G).

> **تصحیح یک فرض رایج:** «حذف بایگانی به backfill نیاز دارد» دیگر درست نیست —
> backfill (کار ۲) **انجام شده**. تنها دروازهٔ باقی‌مانده کار ۱ است: وجود یک نسخهٔ
> تأییدشده روی هارد اکسترنال. تا وقتی آن هارد mount و محتوایش شمارش نشده،
> هیچ کارتی اجازهٔ پیشنهاد حذف ندارد.

---

## جدول مالکیت

| کارت | مسیرها | agent | وضعیت | کامیت |
|---|---|---|---|---|
| ۱ | `apps/kalapix/app/dashboard/page.tsx`, `apps/kalapix/lib/types.ts`, `packages/core/scraper/src/browser.ts`, `services/kalapix-api/src/discovery-status/discovery-status.service.ts` | impl-build | ✅ audit تمیز | `c2f7e4e4` |
| ۲ | `docs/kalapix/ROADMAP.md` (فقط جدول «وضعیت کلی» + بخش باقی‌مانده) | impl-chore | ⬜ **آزاد** — و حالا فوری‌تر: روادمپ در جهت مخالف غلط است | |
| ۳ | `services/kalapix-api/prisma/**`, `services/kalapix-worker/prisma/**` | impl-build | ✅ audit تمیز + راستی‌آزمایی مستقل | `be11933b` |
| ۴ | `docs/kalapix/deployment/PROD_MIGRATION_1405-07-02.md` | impl-build | ✅ audit تمیز + راستی‌آزمایی مستقل مدیر | `2c75674f` |
| ۵ | — عملیاتی (دیپلوی؛ بدون تغییر مخزن) | impl-build | ⬜ **مسدود به دسترسی SSH**، نه به کارت ۴ (۴ تمام شد) | |
| ۶ | `docker-compose.etebar-onprem.yml` (فقط بلوک `minio`), `.env.production.example` | impl-build | ⬜ مسدود به ۵ + تصمیم باز سعید | |
| ۷ | — عملیاتی (انتقال دیتابیس) | impl-build | ✅ **راستی‌آزمایی مستقل مدیر** | — (عملیاتی) |
| ۸ | — عملیاتی (انتقال باکت ۲۴G) | impl-build | ✅ **راستی‌آزمایی مستقل مدیر** | — (عملیاتی) |
| ۹ | `docs/kalapix/deployment/PROD_MIGRATION_1405-07-02-after.md`, `docs/kalapix/INDEX.md` | impl-build، سپس impl-verify | ⬜ مسدود به ۵ و ۶ (۸ تمام شد) | |
| ۱۰ | `scripts/backup/backup-postgres.sh` | impl-chore | ✅ audit تمیز | `faf7ea6b` |
| ۱۱ | — عملیاتی (build و انتقال ایمیج worker) | impl-build | ⬜ غیرمسدودکننده، بعد از ۵ | |
| ۱۲ | `docker/prod/Dockerfile.api` | impl-architect | ⛔ منتظر تصمیم | |
| ۱۳ | `docs/kalapix/deployment/ONPREM.md` + اسکریپت سرورـمحلی `/www/backup/scripts/backup-daily.sh` | impl-build | ✅ audit تمیز + اسکریپت خوانده‌شده | `80ed5462` |

کارت‌های تست پذیرش (فاز ۶ و ۷) **عمداً هنوز نوشته نشده‌اند** — به تصمیم سعید گره
خورده‌اند (پایین، «سه چیزی که منتظر سعید است»). کارت‌های مهاجرت پروداکشن (۳ تا ۱۲)
در انتهای همین فایل.

> **کارت‌های ۴ تا ۹ یک سریِ سخت‌اند — هیچ‌وقت دو تای‌شان هم‌زمان واگذار نشوند.**
> مسیرهای مخزنشان انحصاری است، ولی منبع مشترکی که واقعاً مالکش‌اند **خودِ سرور
> پروداکشن** است و آن موازی‌پذیر نیست. کارت ۱۰ و ۱۲ با هر کدام موازی‌اند؛ کارت ۱۱
> فقط بعد از ۵.

---

## کارت ۱ — نیمهٔ جامانده‌ی viewer ی CAPTCHA کشف دامنه

**مسئله (کشف این نشست، نه ارث از کارت قبلی):** تغییرنام `reason` → `viewerUrl` در
state ی pause ی کشف دامنه **نصفه کامیت شده**. نیمهٔ تولیدکننده کامیت شده و روی
`main` است:

- `services/kalapix-worker/src/fetchers/discovery.ts:156-159` (HEAD) `viewerUrl` می‌نویسد.

نیمهٔ مصرف‌کننده **کامیت نشده** و به‌شکل working-tree روی دیسک مانده (mtime
۲۰۲۶-۰۹-۱۸ ۱۸:۰۳ تا ۲۰:۱۰ — یعنی مال همان شب، درست قبل از کامیت `0d0a0c16`
ساعت ۰۱:۰۰):

- `discovery-status.service.ts` — تایپ و `DEFAULT_STATE` هنوز `reason` دارند
- `apps/kalapix/lib/types.ts` — `KalapixDiscoveryStatus.reason`
- `apps/kalapix/app/dashboard/page.tsx` — کامپوننت `DiscoveryCaptchaViewer` (+۱۷۰ خط)
- `packages/core/scraper/src/browser.ts` — پچ‌های stealth (+۴۳ خط)

**اثر روی `main` همین حالا:** `getStatus()` با
`{ ...DEFAULT_STATE, ...JSON.parse(row.value) }` مقدار `viewerUrl` را در runtime
عبور می‌دهد (spread کلید اضافه را حمل می‌کند، هرچند تایپ منکرش است)، ولی داشبورد
`status.reason` را می‌خواند که همیشه `null` است — **پس وقتی حلقهٔ کشف روی CAPTCHA
متوقف می‌شود، اپراتور هیچ راهی برای دیدن یا حل آن ندارد.** قابلیت روی HEAD مرده است.

**مالکیت:** فقط چهار فایل بالا. `discovery.ts` **لمس نشود** (همین حالا درست است).

**مهم:**
- این یک rename هماهنگ در سه فایل است — **همه یا هیچ**. کامیت گزینشی build را می‌شکند.
- تغییرات روی دیسک از قبل نوشته شده‌اند. کار این کارت **نوشتن از نو نیست**؛ راستی‌آزمایی
  و کامیت‌کردن آن‌هاست. اگر جایی ناقص بود، کاملش کن.
- `browser.ts` روی HEAD قبلاً کامیت `6e85314a` (رفع CDP cookie + exit hang) را دارد؛
  دیف working-tree روی همان نشسته. آن را پس نزن.
- پچ‌های stealth **حل خودکار CAPTCHA نیستند** و نباید بشوند: کاری که می‌کنند کم‌کردن
  علائم automation است *قبل از* نمایش چالش. خودِ چالش، وقتی نمایش داده شد، به
  انسان واگذار می‌شود (همین viewer). اگر کد جور دیگری بود، گزارش بده و کامیت نکن.

**تست پذیرش:**
1. `pnpm --filter @atlas/kalapix... typecheck` (یا معادل مخزن) روی هر چهار مسیر سبز.
2. `grep -rn "\.reason" apps/kalapix/app/dashboard/page.tsx apps/kalapix/lib/types.ts services/kalapix-api/src/discovery-status/` → هیچ ارجاع باقی‌مانده‌ای به فیلد قدیمی نماند.
3. تایپ `DiscoveryPauseState` در API و `KalapixDiscoveryStatus` در اپ **عیناً** یک‌شکل باشند و با چیزی که `discovery.ts:156` می‌نویسد بخوانند.

**اجرای زنده لازم نیست و مجاز هم نیست.** حلقهٔ کشف را اجرا نکن، به گوگل/برتینا
درخواست نزن. این کارت فقط کد و تایپ است.

**دامنهٔ کامیت:** فقط چهار مسیر بالا، پیشوند `fix(kalapix):`.
**وضعیت:** ✅ `c2f7e4e4` — `card-audit.sh` تمیز (هر ۴ فایل داخل مالکیت، چیزی خارج از آن stage نشده، typecheck سبز)
**انحراف گزارش‌شده:** هیچ. دیف working-tree از قبل کامل و سازگار بود؛ کارگر فقط راستی‌آزمایی و کامیت کرد. `tsc --noEmit` جداگانه در هر سه بسته سبز (pnpm روی هاست به mirror ی Nexus می‌خورد که فقط از داخل کانتینر در دسترس است — همان fallback ی که `AGENTS.md` مستند کرده).

---

## کارت ۲ — راست‌گو کردن ردیف فاز ۸ در روادمپ

**مسدود به کارت ۱** (تا جای کارت ۱ در روادمپ معلوم نشود نوشته نمی‌شود).
جدول «وضعیت کلی» فاز ۸ را «✅ دیپلوی شد — روی سرور تعاونی بالاست» نشان می‌دهد،
در حالی‌که بنر زیر همان جدول می‌گوید خالی و بیات است. راستی‌آزمایی امروز بنر را
تأیید کرد. ردیف باید با بنر یکی شود، و تاریخ راستی‌آزمایی به ۱۴۰۵/۰۷/۰۲ برود.

---

## سه چیزی که منتظر سعید است — هیچ‌کدام کارت نیست

| # | موضوع | چرا کارت نیست |
|---|---|---|
| الف | **تست پذیرش فاز ۷** — fetch زنده روی ۵۰ بارکد | اکشن زندهٔ برگشت‌ناپذیر روی سایت‌های شخص ثالث. طبق `DECISIONS_PENDING.md` بند ۳ «مجوز صریح جدا در همان جلسه» می‌خواهد |
| ب | **تست پذیرش فاز ۶** — pipeline کامل روی V07 | ورودی‌اش موجود نیست: روادمپ می‌گوید به دیتاست تصاویر **خام** V07 نیاز است نه خروجی already-optimized. تا معلوم نشود آن دیتاست کجاست، کارتش قابل‌نوشتن نیست |
| پ | **بایگانی ۴۵ گیگ** | هارد اکسترنال mount نیست؛ کار ۱ قابل‌تأیید نیست، پس کار ۳ مسدود است |

و یک مورد که **عمداً کارت نمی‌شود**: حلقهٔ کشف دامنه و اجرای ۱۰۰تایی ناتمام.
بلاک گوگل در سطح IP است؛ `0d0a0c16` همان شب کشف را از گوگل به برتینا برد و
`DECISION_GOOGLE_SEARCH.md` ثبت کرده که برتینا هم ۴۰۳ داد. این یک تصمیم محصولی
باز است، نه کاری که با دور زدن بیشتر حل شود.

---

## ترتیب و دلیلش

۱. **کارت ۱ اول** — ارزان‌ترین و فاسدشدنی‌ترین مورد. چک‌اوت مشترک است و یک
   `git add` از نشست دیگری این کار را می‌بلعد؛ دقیقاً همان شکست که پروتکل §۶
   ثبتش کرده. ضمناً تا این نیفتد، وضعیت خود حلقهٔ کشف قابل‌ارزیابی نیست.
۲. **تست‌های پذیرش ۶/۷ بعد از آن** — روی dev اجرا می‌شوند که کاملاً زنده است،
   و طبق یادداشت خود روادمپ همان مسیرهای کدی را لمس می‌کنند که چرخهٔ پذیرش
   پروداکشن لمس می‌کند؛ پس اجرای‌شان روی dev سفر حضوری را کم‌ریسک‌تر می‌کند
   نه تکراری‌تر. ولی هر دو دروازهٔ سعید دارند (الف و ب بالا).
۳. **پروداکشن سوم، نه اول** — با اینکه بدترین وضعیت را دارد. چیزی که درستش
   می‌کند (مهاجرت ۲۲ گیگ) در تصمیم ۲ ی ۰۶/۲۶ به سفر حضوری موکول شد و از راه
   تونل عملی نیست (LAN تعاونی ≈۶ MB/s) — و تونل امروز اصلاً بالا نیست. هیچ
   کارتی این را جلو نمی‌برد؛ فقط آماده‌سازی جلو می‌رود.
۴. **بایگانی آخر** — سخت‌مسدود به یک هارد که وصل نیست.

---

# 🔄 اولویت عوض شد — ۱۴۰۵/۰۷/۰۲، پاسخ سعید

سعید **همین حالا روی شبکهٔ تعاونی است** و گفت: «الان باید همه دیتا منتقل بشه به
سرور تعاونی». یعنی شرطی که تصمیم ۲ ی ۰۶/۲۶ («مهاجرت داده وقتی سعید حضوری آنجاست»)
منتظرش بود **برقرار شده**. مهاجرت پروداکشن از رتبهٔ ۳ به **رتبهٔ ۱** می‌آید.

تأیید شبکه: `ssh tavonigas-local` (192.168.100.70) سالم جواب می‌دهد.
`tavonigas-remote` (تونل وایرگارد) همچنان timeout است — **هر کارتی که SSH می‌زند
باید `SSH_HOST=tavonigas-local` بدهد**، چون پیش‌فرض اسکریپت دیپلوی `tavonigas-remote` است.

## اندازه‌های واقعی اندازه‌گیری‌شده (۱۴۰۵/۰۷/۰۲)

| سنجه | dev (مبدأ) | prod (مقصد) |
|---|---|---|
| `kalapix_db` | **۱۲۶ MB** | ۹ MB (خالی) |
| `products` | ۴۱٬۵۰۴ | ۰ |
| `images` | ۵۷٬۱۵۸ | ۰ |
| `store_products` | ۲۸٬۲۷۲ | ۰ |
| `sites` | ۱ | ۰ |
| migrationها | **۶** | **۴** |
| باکت MinIO `kalapix-images` | **۲۴G** | **وجود ندارد** |
| دیسک `/` | ۳۲G آزاد (۹۴٪) | **۳۳G آزاد (۶۲٪)** |

**دو migration ی غایب روی prod:** `20260903230730_add_user_auth` و
`20260918022246_add_source_domains`.

> ⚠️ **ریسک عددی که باید قبل از شروع حل شود:** ۲۴G روی ۳۳G آزاد یعنی prod بعد از
> مهاجرت به ≈۹۰٪ می‌رسد. باید تأیید شود MinIO ی prod روی همان `/` است یا والیوم
> جدا — اگر روی `/` است، این عدد تنگ است و باید قبل از ریختن داده تصمیم گرفته شود.

**تصحیح نسبت به فرض قدیمی «۲۲ گیگ از راه تونل عملی نیست»:** درست بود، ولی الان از
راه تونل نمی‌رویم. روی LAN ی تعاونی (طبق یادداشت، ≈۶ MB/s) ۲۴G حدود یک ساعت است —
عملی. توان واقعی لینک باید **اندازه‌گیری شود، نه فرض**.

## استک dev — بالا آورده شد

هر سه کانتینر زیرساخت dev (`atlas-postgres-dev`, `atlas-redis-dev`,
`atlas-minio-dev`) خاموش بودند (exit 0، والیوم‌ها سالم) و در همین نشست بالا آورده
شدند. بدون این‌ها نه مهاجرت ممکن بود نه تست پذیرش.

## فاز ۶ — دروازهٔ V07 اصلاً وجود ندارد

سعید گفت V07 روی هارد اکسترنال است. هارد الان mount است
(`/media/saeed/Saeed_s Box`, ۴۹۳G آزاد) ولی چیزی که رویش هست **`V06.zip`** است، نه V07.
مهم‌تر: [`ACCEPTANCE_TESTS.md:48`](../../ACCEPTANCE_TESTS.md) از قبل ثبت کرده که
**`v07` در دادهٔ مهاجرت‌شده اصلاً وجود ندارد** و جایگزین پیشنهادی‌اش `v05`
(۵٬۴۵۱ تصویر) است. پس تست پذیرش فاز ۶ هیچ‌وقت واقعاً پشت V07 بلاک نبود —
پشت «کسی معیار را با `v05` بازنویسی نکرده بود» بلاک بود. این دیگر مانع نیست.

## بایگانی — هارد وصل شد

`/media/saeed/Saeed_s Box/kalapix-archive-1405-06-26` موجود است. ولی
mtime ی پوشه **۴ سپتامبر** است در حالی که نشست rsync ی ۰۶/۲۶ برابر **۱۸ سپتامبر**
بود — یعنی یا mtime مبدأ حفظ شده یا کپی ناقص است. **شمارش فایل‌به‌فایل لازم است،
نه فرض.** تا آن شمارش، کار ۳ (حذف محلی) همچنان مسدود.

---

## دو یافتهٔ جانبی از کارت ۱ — کارت‌نشده، ثبت‌شده

### الف) پورت viewer ی CAPTCHA روی همهٔ اینترفیس‌ها باز می‌شود — باید `127.0.0.1` شود

در `docker-compose.dev.yml` (هنوز uncommitted، مال نشست دیگری) این اضافه شده:

```yaml
    ports:
      # dev-only debug HTTP server, no auth; never expose this port beyond localhost.
      - '3913:3913'
```

کامنتش می‌گوید «هرگز فراتر از localhost باز نشود» ولی خود خط دقیقاً همین کار را
می‌کند: Docker به‌صورت پیش‌فرض روی `0.0.0.0` publish می‌کند. و
`discovery.ts:251` هم `server.listen(VIEWER_PORT, '0.0.0.0')` است.

این endpoint بی‌احراز‌هویت `/click`، `/type`، `/key`، `/reload` و `/screenshot`
دارد — یعنی **کنترل کامل یک مرورگر** روی شبکه. ما همین حالا روی LAN ی تعاونی
هستیم. درست: `- '127.0.0.1:3913:3913'` — هم‌راستا با تصمیم ۵ ی
`DECISIONS_PENDING.md` که همین قاعده را برای پورت ۳۰۱۸ گذاشت.

ریسک الان فعال **نیست** (`atlas-kalapix-worker-dev` خاموش است و viewer فقط وقتی
حلقهٔ کشف روی CAPTCHA می‌ایستد بالا می‌آید)، ولی باید قبل از بالا آمدن worker بیفتد.
کارتش یک‌خطی است؛ فقط چون فایل با کار uncommitted نشست دیگری مشترک است،
باید **فقط همین hunk** کامیت شود.

### ب) تایپ `DiscoveryPauseState` در سه جا تکرار شده — همین باگ را دوباره می‌سازد

کارگر کارت ۱ درست تشخیص داد: `apps/kalapix` و `services/kalapix-api` دو
deployable جدا هستند که از HTTP حرف می‌زنند، نه از یک import graph مشترک؛ پس
همین حالا سه تعریف موازی از یک شکل داده وجود دارد (`discovery.ts:156`،
`discovery-status.service.ts`، `apps/kalapix/lib/types.ts`). rename ی نصفه‌کامیت‌شده‌ای
که کارت ۱ رفع کرد **دقیقاً محصول همین تکرار بود**.

پیشنهاد کارگر: یک ماژول مشترک (مثلاً `packages/core/kalapix-types`) که هر دو طرف
از آن import کنند. این با قاعدهٔ «تمرکز عمومی به‌جای کپی per-app» ی خود مخزن
هم‌خوان است. **عمداً الان دیسپچ نشد** — اولویت این نشست مهاجرت پروداکشن است، و
این کار ساختاری است نه فوری. کارت‌شدنی، برای بعد از مهاجرت.

---

## بایگانی — کار ۱ راستی‌آزمایی شد ✅ (۱۴۰۵/۰۷/۰۲)

مقایسهٔ فایل‌به‌فایل مبدأ (`~/projects/بایگانی/kalapix`) با مقصد
(`/media/saeed/Saeed_s Box/kalapix-archive-1405-06-26`):

| دایرکتوری | مبدأ فایل | مقصد فایل | بایت |
|---|---|---|---|
| `kalapix_output` | ۲۱۵٬۹۱۲ | **۲۱۵٬۹۱۲** | ۴۵٬۲۶۴٬۴۴۸٬۶۷۳ / ۴۵٬۲۶۴٬۴۴۸٬۶۶۶ (−۷ بایت، artifact ی exfat) |
| `Pictures-List-Kala` | ۴٬۴۴۷ | **۴٬۴۴۷** | یکسان |
| `data` / `docker` / `docs` / `kalapix` / `.claude` / `.git` | ۴۴۳ | **۴۴۳** | بیت‌به‌بیت یکسان |
| `.venv` | ۴٬۳۱۱ | حذف‌شده | **اختلاف قصدی** |

`SYMLINKS.txt` موجود و درست است — شامل مهم‌ترین مورد
`kalapix_output/media/google_fetched → fetched` (۳.۶G که عمداً دوبار کپی نشد).

**حکم: کپی کامل است.** mtime ی ۴ سپتامبر که مشکوک به‌نظر می‌رسید، حفظ‌شدن mtime
مبدأ بود، نه کپی ناقص.

### وضعیت چک‌لیست حذف — هر سه دروازه حالا معلوم‌اند

| کار | وضعیت |
|---|---|
| ۱ — کپی تأییدشده روی هارد اکسترنال | ✅ **راستی‌آزمایی‌شده در این نشست** |
| ۲ — backfill ۶٬۴۹۸ رکورد به MinIO دِو | ✅ (نشست ۰۶/۲۶) |
| ۳ — حذف نسخهٔ محلی ۴۵G | 🔓 **دیگر مسدود نیست — منتظر «برو» ی صریح سعید** |

> **دو چیزی که سعید قبل از گفتن «برو» باید بداند:**
> ۱. بعد از حذف، تنها نسخهٔ `kalapix.db` و ۹ بکاپش (۱.۷G — تنها دادهٔ
>    بازتولیدنشدنی طبق `DECISIONS_PENDING.md`) روی **یک** هارد exfat می‌ماند.
>    تک‌نقطهٔ شکست. اگر نسخهٔ دومی لازم است، قبل از حذف.
> ۲. حذف دیسک `/` لپ‌تاپ را از **۹۴٪** به ≈**۸۴٪** می‌برد.

**هیچ کارتی برای حذف نوشته نشد و نخواهد شد تا سعید صریحاً بگوید.**

---

## دیسک سرور تعاونی — بررسی ۱۴۰۵/۰۷/۰۲ (فقط‌خواندنی)

حدس سعید درست بود: جا هست، و **دو نوع جای متفاوت**.

### ۱) ۲۶ گیگ تخصیص‌نیافته داخل همان VG — امن، آنلاین، همین حالا

```
sda 119.2G
 └─ sda3 116.2G  LVM2_member
     └─ ubuntu--vg-ubuntu--lv  90G  ext4  /     ← فقط ۹۰ از ۱۱۶ گرفته شده
VG ubuntu-vg: VSize <116.19g · VFree <26.19g · فقط ۱ LV
```

پیش‌فرض نصب‌کنندهٔ اوبونتو است: کل VG را به LV نمی‌دهد. گسترشش **آنلاین** است،
بدون unmount و بدون داون‌تایم (ext4 زنده بزرگ می‌شود):

```bash
sudo lvextend -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
sudo resize2fs /dev/mapper/ubuntu--vg-ubuntu--lv
```

نتیجه: `/` از **۸۹G → ≈۱۱۵G**، آزاد از **۳۳G → ≈۵۹G**.

**این به‌تنهایی ریسک دیسک مهاجرت را حل می‌کند.** باکت ۲۴G روی ۵۹G آزاد یعنی
مصرف نهایی ≈۶۷٪، نه ۹۰٪.

> یک‌طرفه بودنش را بدانید: بزرگ‌کردن ext4 آنلاین است، **کوچک‌کردنش نیست**
> (نیاز به unmount دارد). عملاً برگشت‌ناپذیر — ولی دلیلی برای برگشت نیست.

### ۲) یک دیسک ۹۳۱ گیگی که اصلاً استفاده نمی‌شود — ⛔ دست نزنید

```
sdb 931.5G  WDC WD10EURX-63C
 ├─ sdb1 468.8G ntfs  LABEL="New Volume"
 └─ sdb2 462.8G ntfs  LABEL="Aatilis"
```

**در `/etc/fstab` نیست، mount نیست، هیچ‌جا استفاده نمی‌شود.**

سه چیزی که قبل از هر فکری دربارهٔ این دیسک باید روشن باشد:

1. **لیبل `Aatilis`** — یعنی احتمالاً دادهٔ واقعی شرکت رویش است، نه دیسک خالی.
   تا سعید نگوید رویش چیست، هیچ کارتی حق لمسش را ندارد.
2. **NTFS برای والیوم داکر مناسب نیست** — `ntfs-3g` از راه FUSE است، مجوز
   POSIX واقعی ندارد و کند است. استفادهٔ درست یعنی فرمت به ext4/xfs، یعنی
   **نابودی محتوای فعلی**.
3. **`WD10EURX` یک درایو AV/نظارتی ۵۴۰۰ دور است**، نه دیسک سریع. برای نگهداری
   انبوه آبجکت MinIO قابل‌قبول است، برای دیتابیس نه.

### ۳) محل واقعی دادهٔ MinIO ی prod — روی `/` است

```
Docker Root Dir: /var/lib/docker
atlas-minio-prod → volume /var/lib/docker/volumes/atlas-prod_minio_prod_data/_data
```

یعنی ۲۴ گیگ باکت **مستقیماً روی همان `/`** می‌نشیند. سؤالی که به معمار داده شده
بود («MinIO روی `/` است یا والیوم جدا؟») جواب گرفت: روی `/`.

### جمع‌بندی برای مهاجرت

| گزینه | آزاد بعدش | ریسک | وضعیت |
|---|---|---|---|
| هیچ کاری نکن | ۳۳G → ۹G بعد از مهاجرت (≈۹۰٪) | تنگ | — |
| **`lvextend` ی ۲۶ گیگ** | ۵۹G → ۳۵G بعد از مهاجرت (≈۶۷٪) | کم، آنلاین | **پیشنهادشده، منتظر «برو»** |
| استفاده از `sdb` | +۹۳۱G | نامعلوم — لیبل `Aatilis` | ⛔ مسدود تا سعید بگوید رویش چیست |

### نتیجهٔ اجرا — `/` گسترش یافت ✅ (۱۴۰۵/۰۷/۰۲)

```
lvextend: 90.00 GiB (23040 extents) → <116.19 GiB (29744 extents)
resize2fs: on-line resizing, 30457856 بلاک ۴k
```

| | قبل | بعد |
|---|---|---|
| `/` | ۸۹G، ۳۲G آزاد، ۶۳٪ | **۱۱۴G، ۵۷G آزاد، ۴۹٪** |
| `VFree` ی VG | ۲۶.۱۹G | ۰ |

بدون داون‌تایم، بدون unmount، کانتینرها دست‌نخورده. **ریسک دیسک مهاجرت بسته شد:**
۲۴G باکت روی ۵۷G آزاد → مصرف نهایی ≈۷۰٪.

### دیسک ۱TB — محتوایش معلوم شد (mount فقط‌خواندنی، بعد unmount)

**`sdb1` «New Volume» — ۴۶۹G، ۱۰۱G مصرف، ۳۶۸G آزاد**

- ده‌ها بکاپ SQL Server ی **محک** (`Backup-Mahak-1400....zip`، نسخهٔ ۹.۲۱۱/SQL2014)، مال سال ۱۴۰۰
- نرم‌افزار **باران** (POS / باسکول) با فایل‌های زندهٔ SQL Server:
  `BaranDb.mdf`, `BaranDb22.mdf`, `BaranDb5.mdf`, `POSshop1.mdf` + فایل‌های `.ldf`
- ⚠️ **تازه‌ترین فایل‌ها ۲۰۲۶-۰۶-۱۵ هستند** — یعنی ~۳ ماه پیش. این پارتیشن مرده نیست.
- `AnyDesk.9.0.5`, `BPMPosPc`, یک پوشهٔ فارسی مال ۱۴۰۳

**`sdb2` «Aatilis» — ۴۶۳G، ۵۲G مصرف، ۴۱۱G آزاد**

- `Server/Aatilis-server/` — یک **ماشین مجازی VirtualBox** (`.vbox`, snapshot ی
  `.vhd` ی ۲.۶G, `VBox.log`, `VBoxHardening.log`)
- `Backup`, `PreRequisites`
- تازه‌ترین محتوای واقعی: **۲۰۲۴-۱۲-۰۴**. بقیه فقط `desktop.ini` ی سطل بازیافت (۲۰۲۵-۰۳).
  یعنی این پارتیشن حدود **دو سال** است دست نخورده.

#### تصمیم برای امروز: به هیچ‌کدام دست نمی‌زنیم

الان `/` پنجاه‌وهفت گیگ آزاد دارد که برای باکت ۲۴ گیگی کافی و راحت است. دلیلی
برای ریسک‌کردن روی این دیسک وجود ندارد.

**اگر بعداً فضای بیشتری لازم شد**، مسیر تمیزش این است و نه چیز دیگر: NTFS
برای والیوم داکر مناسب نیست (FUSE، بدون مجوز POSIX، کند)، پس باید پارتیشن به
ext4/xfs فرمت شود — یعنی محتوای فعلی نابود می‌شود. کاندیدای منطقی `sdb2` است
(۵۲G، دو سال دست‌نخورده، فقط یک VM) **بعد از** اینکه آن VM جای دیگری بکاپ شود.
`sdb1` کاندیدا **نیست** — داده‌اش تا خرداد ۱۴۰۵ تازه است.

> 🔔 **یافتهٔ خارج از دامنهٔ کالاپیکس که سعید باید بداند:** فایل‌های دیتابیس
> باران و بکاپ‌های محک روی یک دیسک تکی ۵۴۰۰دور (`WD10EURX`، درایو AV) بدون
> RAID و بدون بکاپ دوم نشسته‌اند، و این دیسک حتی mount هم نیست — یعنی هیچ‌کس
> سلامتش را پایش نمی‌کند. این ربطی به کالاپیکس ندارد ولی دادهٔ کسب‌وکار است.

---

# کارت‌های مهاجرت پروداکشن (۳ تا ۱۲) — نوشته‌شده ۱۴۰۵/۰۷/۰۲

> همهٔ اعداد این بخش **اندازه‌گیری‌شده‌اند**، نه فرض. منبع هر عدد کنار خودش است.
> هر کارت مستقلاً برگشت‌پذیر است و بند `rollback` دارد.

## صفر — سه چیزی که این نشست کشف کرد و ترتیب کارت‌ها را عوض می‌کند

### الف) «دو migration غایب» یک باگ کدی است، نه یک دستور اجرانشده

ایمیج prod دو migration کم دارد، ولی **با اجرای دستی prisma درست نمی‌شود** — چون
ریشه‌اش یک نسخهٔ دوم بیات از اسکیما داخل خود مخزن است:

| | مسیر | محتوا |
|---|---|---|
| مرجع (canonical) | `packages/core/database/prisma/kalapix/migrations/` | **۶ migration** |
| نسخهٔ سرویس (git-tracked) | `services/kalapix-api/prisma/migrations/` | **۴ migration** |
| نسخهٔ worker | `services/kalapix-worker/prisma/migrations/` | **۱ migration** |

و `docker/prod/Dockerfile.api` دقیقاً از همین دو منبع متفاوت برمی‌دارد:

```
# خط ~۷۱ — برای generate: مرجع درست
COPY packages/core/database/prisma/${PRISMA_APP} packages/core/database/prisma/${PRISMA_APP}
RUN cd packages/core/database && npx prisma generate --config=prisma.config.${PRISMA_APP}.ts
# خط ~۱۲۷ — برای runtime: نسخهٔ بیات
RUN cp -r services/${SERVICE_NAME}/prisma /out/prisma
```

نتیجه: **کلاینت Prisma از اسکیمای درست ساخته می‌شود، ولی migrationهایی که
هنگام بالا آمدن کانتینر اجرا می‌شوند از نسخهٔ بیات می‌آیند.** راستی‌آزمایی‌شده
داخل کانتینر زندهٔ prod:

```
$ docker exec atlas-kalapix-api-prod ls /app/prisma/migrations
20260823000001_init  20260829173155_add_product_sources
20260829173441_fix_taxonomy_map_unique_constraint  20260830222025_add_undo_log
```

اختلاف اسکیما هم دقیقاً یک بلوک است — `model SourceDomain` (خطوط ۹۳–۱۱۳ مرجع)
در نسخهٔ سرویس نیست. `model User` در هر دو هست (نسخهٔ سرویس ۴ سپتامبر sync شده،
ولی پوشهٔ migrations اش ۲ سپتامبر جا مانده).

### ب) migration دستی اصلاً لازم نیست — entrypoint خودش می‌زند

`docker/prod/entrypoint.api.sh` (خط ۱۹) هنگام بالا آمدن کانتینر این را اجرا می‌کند:

```sh
node_modules/.bin/prisma migrate deploy --config=./prisma.config.ts
```

و `docker-compose.etebar-onprem.yml:252` روی worker `SKIP_MIGRATIONS: "true"` گذاشته
تا دو کانتینر روی یک دیتابیس رقابت نکنند. یعنی **مسیر مجاز `DATABASE_MIGRATIONS.md`
(بخش «Production Deployment») از قبل خودکار است**؛ هیچ کارتی نباید `prisma` خام
per-app بزند. کاری که باید بشود این است که ورودی همین `migrate deploy` درست شود
(کارت ۳) و بعد کانتینر از نو ساخته و بالا بیاید (کارت ۵).

### پ) ترتیبی که مدیر داد یک تصحیح لازم دارد

مدیر گفت: «migration قبل از ریختن داده». درست است، ولی مکانیزمش فرق دارد:
dump ی `pg_dump` **خودش اسکیما و جدول `_prisma_migrations` را حمل می‌کند**. پس
بارگذاری `--data-only` روی یک اسکیمای migrate شده (شکنندهٔ ترتیب FK) لازم نیست و
نباید انجام شود؛ مسیر امن **جایگزینی کامل دیتابیس** است — چون دیتابیس prod
خالی است و ارزشی برای حفظ ندارد. بعد از restore، `migrate deploy` ی بوت بعدی
no-op می‌شود.

با این حال «کد اول، داده بعد» سر جایش می‌ماند و دلیلش عوض شده: اگر build روی سرور
بشکند (که قبلاً دو بار شکسته)، می‌خواهیم **قبل** از اینکه به داده دست زده باشیم بشکند.

**ترتیب نهایی:** ۳ (رفع اسکیمای بیات) → ۴ (بکاپ و نقطهٔ بازگشت) → ۵ (دیپلوی کد) →
۶ (endpoint عمومی MinIO) → ۷ (دیتابیس) → **۱۳ (خنثی‌کردن بمب بکاپ شبانه)** →
۸ (تصاویر) → ۹ (راستی‌آزمایی).
کارت ۶ عمداً **قبل** از ۸ است: هم restart ی MinIO وقتی باکت هنوز خالی است ارزان‌تر
است، هم بدون آن شرط قبولی کارت ۹ دروغ می‌شود (پایین، کارت ۶).

## یک — جواب دو سؤالی که معمار باید خودش حل می‌کرد

### ۱) جا هست؟ **بله، و مسئله دیگر بسته است.**

بخش «دیسک سرور تعاونی» ی همین فایل `lvextend` را انجام داد. وضعیت **همین حالا**
(اندازه‌گیری مجدد بعد از گسترش):

```
$ ssh tavonigas-local 'df -h /'
/dev/mapper/ubuntu--vg-ubuntu--lv  114G  52G  58G  48% /
```

دادهٔ MinIO ی prod روی همین `/` است (والیوم `atlas-prod_minio_prod_data` زیر
`/var/lib/docker/volumes`) — پس ۲۴G مستقیم اینجا می‌نشیند: **۵۸G → ≈۳۴G آزاد، ≈۷۰٪**.
راحت. نه انتقال مرحله‌ای لازم است، نه فشرده‌سازی، نه پاک‌سازی.

**ذخیرهٔ اضطراری، اگر لازم شد:** `docker system df` روی prod همین الان
`Build Cache 26.63GB (18.79GB reclaimable)` می‌دهد. یک `docker builder prune -af`
حدود ۱۹ گیگ دیگر آزاد می‌کند. **عمداً در هیچ کارتی نگذاشتیم** — چون build بعدی
را سرد می‌کند و الان لازم نیست. اگر کارت ۸ وسط کار به دیسک خورد، این اهرم است.

### ۲) با چه ابزاری، و چقدر طول می‌کشد؟ **`rsync` خام روی والیوم، ۱۰ تا ۲۰ دقیقه.**

**اندازه‌گیری‌شده امروز روی `tavonigas-local`** (هر دو تست انجام و فایل‌های تست پاک شدند):

| تست | حجم | زمان | نرخ |
|---|---|---|---|
| یک فایل ۳۰۰ مگابایتی | ۳۰۰ MB | ۸.۱ ثانیه | **۴۰.۳ MB/s** |
| ۲۰۰۰ prefix واقعی MinIO (۴٬۳۹۸ فایل + ۶٬۳۹۸ دایرکتوری) | ۱.۳۸۵ GB | ۳۲.۲ ثانیه | **۴۱.۴ MB/s** |

**عدد ۶ MB/s ی `ONPREM_REMOTE_BUILD.md` برای این مسیر بیات است.** نرخ واقعی حدود
هفت برابر آن است و فایل کوچک هم خَمَش نمی‌کند. برون‌یابی به ۲۴G روی دیسک:
**≈۱۰ دقیقه بار خالص**، با سربار ساخت ۴۷٬۵۰۹ دایرکتوری روی هم **۱۰ تا ۲۰ دقیقه**.
این یک کار «یک ساعته» هم نیست، چه رسد به شش ساعت.

**چرا `rsync` خام و نه `mc mirror`:**

1. **پورت S3 ی MinIO ی prod اصلاً به هاست publish نشده** — فقط کنسول:
   `docker port atlas-minio-prod` → `9001/tcp -> 127.0.0.1:9011`. یعنی `mc` از
   لپ‌تاپ اصلاً نمی‌تواند به آن وصل شود مگر اینکه اول compose عوض شود.
2. **هر دو طرف دقیقاً یک نسخهٔ MinIO دارند** — `RELEASE.2025-09-07T16-13-09Z`
   (commit `07c3a429`)، هر دو تک‌درایو. فرمت روی دیسک یکی است، پس کپی خام معتبر است.
3. **۷۶٬۶۱۵ آبجکت** (`mc du` روی dev) یعنی `mc mirror` هزینه‌اش رفت‌وبرگشت S3
   است نه پهنای باند؛ rsync همین داده را با ۴۱ MB/s اندازه‌گیری‌شده می‌برد.

اندازهٔ دقیق مبدأ: `mc du` → **22GiB / 76,615 objects**؛ `du -sh` روی دیسک →
**24G** (سربار `xl.meta`)؛ **۴۷٬۵۰۹** دایرکتوری سطح‌اول.

---

## کارت ۳ — رفع نسخهٔ بیات اسکیما/migration داخل `services/`

**مالکیت:** `services/kalapix-api/prisma/**`, `services/kalapix-worker/prisma/**`.
هیچ فایل دیگری — به‌خصوص `packages/core/database/**` که مرجع است و **درست است**.

**کپی از (هر سه راستی‌آزمایی‌شده که وجود دارند):**
- `packages/core/database/prisma/kalapix/schema.prisma`
- `packages/core/database/prisma/kalapix/migrations/20260903230730_add_user_auth/`
- `packages/core/database/prisma/kalapix/migrations/20260918022246_add_source_domains/`

**مهم — سه چیزی که یک `cp -r` ساده بی‌صدا خراب می‌کند:**

1. **خط ۳ ی `schema.prisma` را نباید عیناً کپی کرد.** مرجع
   `output = "../../../../../node_modules/@prisma/kalapix-client"` دارد (پنج سطح بالا،
   از `packages/core/database/prisma/kalapix`)، ولی نسخهٔ سرویس باید
   `output = "../../../node_modules/@prisma/kalapix-client"` بماند (سه سطح بالا، از
   `services/kalapix-api/prisma`). کپی کورکورانه، generate را به مسیر اشتباه می‌برد.
   **تنها تفاوت محتوایی واقعی بین دو فایل همین خط + بلوک `model SourceDomain` است**
   (`diff` امروز فقط همین دو hunk را داد) — پس مطمئن‌ترین کار: فقط بلوک
   `model SourceDomain` را اضافه کن و خط `output` را دست نزن.
2. **`services/kalapix-worker/prisma/migrations/` فقط `20260823000001_init` دارد** —
   پنج تا کم دارد. ولی worker در compose ی prod `SKIP_MIGRATIONS: "true"` است
   (`docker-compose.etebar-onprem.yml:252`) و هیچ‌وقت `migrate deploy` نمی‌زند، پس
   محتوای `migrations/` اش بی‌اثر است. **اسکیمایش** اثر دارد (کلاینت از آن ساخته
   نمی‌شود — از مرجع ساخته می‌شود — ولی واگرایی‌اش همین تله را دوباره می‌سازد).
   هر دو را sync کن و در گزارش بنویس کدام واقعاً اثر داشت.
3. **این کارت هیچ دستور `prisma` ای اجرا نمی‌کند.** نه `migrate dev`، نه
   `migrate deploy`، نه `db push`. فقط فایل. مسیر مجاز اجرای migration در prod
   خودکار است (entrypoint) و در کارت ۵ می‌افتد. `DATABASE_MIGRATIONS.md` بخش
   «Production Deployment» را بخوان اگر وسوسه شدی.

**تست پذیرش (روی هاست، بدون داکر):**
```bash
diff <(ls packages/core/database/prisma/kalapix/migrations) \
     <(ls services/kalapix-api/prisma/migrations)            # → بدون خروجی
grep -c "model SourceDomain" services/kalapix-api/prisma/schema.prisma   # → 1
grep -n 'output' services/kalapix-api/prisma/schema.prisma  # → ../../../node_modules/... (سه سطح، نه پنج)
pnpm --filter @atlas/kalapix-api typecheck                  # یا معادل مخزن → سبز
```

**rollback:** `git revert` ی همین کامیت. هیچ اثری بیرون مخزن ندارد — prod هنوز
لمس نشده.

**دامنهٔ کامیت:** فقط دو مسیر بالا، پیشوند `fix(kalapix):`.
**agent پیشنهادی:** `impl-build` — کار اسکیما/migration است و بند «مهم» ۱ نشان
می‌دهد که ظاهر مکانیکی‌اش دروغ است؛ یک `cp` بی‌فکر generate را می‌شکند.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۴ — نقطهٔ بازگشت روی prod: بکاپ + تگ ایمیج‌های فعلی

**مالکیت:** `docs/kalapix/deployment/PROD_MIGRATION_1405-07-02.md` (فایل جدید).
هیچ کد اپلیکیشنی. روی سرور فقط **خواندن + نوشتن در `/home/atlas/backups/`** و
`docker tag` — هیچ کانتینری ری‌استارت نمی‌شود.

**مهم — چیزی که اگر جا بیفتد، rollback کارت ۵ ناممکن می‌شود:**

- **ایمیج‌های فعلی باید تگ دوم بگیرند، وگرنه در کارت ۵ گم می‌شوند.** build کارت ۵
  همان تگ `atlas/kalapix:local` را دوباره می‌نویسد؛ ایمیج ۲۰۲۶-۰۸-۳۱ آن‌وقت
  dangling می‌شود و `docker image prune -f` ی خودِ `deploy-onprem-remote.sh`
  (خط ۳۵۹) حذفش می‌کند. پس **قبل** از هر build:
  ```bash
  ssh tavonigas-local 'docker tag atlas/kalapix:local     atlas/kalapix:pre-1405-07-02
                       docker tag atlas/kalapix-api:local atlas/kalapix-api:pre-1405-07-02
                       docker tag atlas/kalapix-worker:local atlas/kalapix-worker:pre-1405-07-02
                       docker images | grep pre-1405-07-02'
  ```
- **بکاپ از دیتابیس «خالی» هم گرفته می‌شود.** «خالی» فرض ماست و فرض‌ها همین امروز
  یک بار غلط از آب درآمدند. dump ی ۹ مگابایتی ارزان است.
- **`.env.production` را کپی بگیر ولی محتوایش را در هیچ سندی ننویس.** فقط روی
  سرور زندگی می‌کند و در مخزن نیست. اگر روزی گم شد، از
  `docker inspect` کانتینرهای در حال اجرا درمی‌آید (این مسیر بازیابی قبلاً یک بار
  جواب داده). در سند فقط **نام کلیدها** بیاید، نه مقدارها.
- **`sudo -n` روی prod بدون رمز کار می‌کند** (کاربر `atlas`) — راستی‌آزمایی شد.

**کارهای کارت:**
```bash
ssh tavonigas-local 'mkdir -p /home/atlas/backups
  docker exec atlas-postgres-prod pg_dump -U atlas -Fc kalapix_db \
    > /home/atlas/backups/kalapix_db-pre-1405-07-02.dump
  cp /home/atlas/projects/atlas-platform/.env.production \
     /home/atlas/projects/atlas-platform/.env.production.bak-1405-07-02
  ls -la /home/atlas/backups/'
```
و ثبت وضعیت «پیش از» در سند: `df -h /`، `docker system df`،
`docker ps --format "{{.Names}}\t{{.Status}}\t{{.CreatedAt}}"`، خروجی
`select count(*) from _prisma_migrations`، شمار سطر چهار جدول اصلی، فهرست باکت‌ها،
و **نام** کلیدهای `.env.production` (نه مقدار).

**تست پذیرش (روی هاست، از راه ssh):**
```bash
ssh tavonigas-local 'ls -l /home/atlas/backups/kalapix_db-pre-1405-07-02.dump;
  docker images --format "{{.Repository}}:{{.Tag}}" | grep -c pre-1405-07-02'
```
→ فایل dump با اندازهٔ غیرصفر وجود دارد **و** شمارش تگ‌ها `3` است.

**rollback:** چیزی برای برگشت نیست — این کارت فقط اضافه می‌کند. اگر لازم شد،
`docker rmi` ی سه تگ و `rm` ی dump.

**دامنهٔ کامیت:** فقط سند بالا، پیشوند `docs(kalapix):`.
**agent پیشنهادی:** `impl-build` — روی سرور زنده کار می‌کند و اصل کارت (تگ‌زدن
ایمیج‌ها) چیزی است که یک agent مکانیکی به‌عنوان «اضافی» رد می‌کند، در حالی که
تنها راه بازگشت کارت ۵ همان است.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۵ — رساندن کد فعلی به prod (build روی خود سرور)

**مالکیت:** هیچ مسیر مخزنی. کارت عملیاتی است.

**مرجع رویه:** [`docs/core/ops/ONPREM_REMOTE_BUILD.md`](../../../core/ops/ONPREM_REMOTE_BUILD.md)
و اسکریپت [`scripts/deploy/deploy-onprem-remote.sh`](../../../../scripts/deploy/deploy-onprem-remote.sh).
الگو را عوض نکن؛ فقط اجرا کن.

```bash
ATLAS_ONPREM_SSH_HOST=tavonigas-local ./scripts/deploy/deploy-onprem-remote.sh kalapix-api
ATLAS_ONPREM_SSH_HOST=tavonigas-local ./scripts/deploy/deploy-onprem-remote.sh kalapix
```

**مهم:**

- **`ATLAS_ONPREM_SSH_HOST=tavonigas-local` اجباری است.** اسکریپت (خط ۵۴) اول
  `tavonigas-remote` را امتحان می‌کند و آن **امروز timeout است** (تونل وایرگارد پایین).
  بدون این متغیر، اسکریپت پنج ثانیه معطل می‌شود و بعد `tavonigas-local` را می‌گیرد —
  یعنی احتمالاً کار می‌کند، ولی روی آن حساب نکن و صریح بده. متغیر درست
  `ATLAS_ONPREM_SSH_HOST` است (خط ۲۱۲)، نه `SSH_HOST`.
- **ترتیب مهم است: اول `kalapix-api`، بعد `kalapix`.** فقط api مالک
  `migrate deploy` است و `kalapix` در compose روی `kalapix-api: service_healthy`
  وابسته است.
- **کارت ۳ باید قبلش کامیت شده باشد.** اسکریپت سورس را با `git ls-files` می‌فرستد؛
  اگر اصلاح اسکیما کامیت نشده باشد، ممکن است برود یا نرود — و اگر نرود، این دیپلوی
  دقیقاً همان دو migration را دوباره جا می‌اندازد و هیچ خطایی هم نمی‌دهد.
- **`kalapix-worker` این‌جا build نمی‌شود** و اسکریپت با پیام روشن می‌ایستد
  (ایمیج پایهٔ Playwright از سرور در دسترس نیست). کارت ۱۱.
- **اسکریپت هرگز `--delete` به ریشهٔ prod نمی‌زند** — همین است که استفاده از آن
  را واجب می‌کند به‌جای rsync دستی. `.env.production` روی سرور دست‌نخورده می‌ماند.
- **این دیپلوی روی دیتابیس هنوز خالی اجرا می‌شود و همین عمدی است:** اگر
  `migrate deploy` بشکند، روی ۰ سطر می‌شکند نه روی ۴۱ هزار محصول.

**تست پذیرش (داخل کانتینر / روی سرور):**
```bash
ssh tavonigas-local 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -tAc \
  "select count(*) from _prisma_migrations where finished_at is not null"'         # → 6
ssh tavonigas-local 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -tAc \
  "select to_regclass('"'"'public.source_domains'"'"') is not null"'               # → t
ssh tavonigas-local 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -tAc \
  "select to_regclass('"'"'public.users'"'"') is not null"'                        # → t
ssh tavonigas-local 'curl -s -o /dev/null -w "%{http_code}\n" --max-time 5 http://127.0.0.1:4020/health
                     curl -s -o /dev/null -w "%{http_code}\n" --max-time 5 http://127.0.0.1:3018/api/health'
```
→ `6`، `t`، `t`، `200`، `200`. و `docker ps` نشان دهد `atlas-etebar-prod` و
`atlas-bazaar-prod` ری‌استارت **نشده‌اند** (خود اسکریپت این را در پایان چک می‌کند).

**rollback:**
```bash
ssh tavonigas-local 'docker tag atlas/kalapix-api:pre-1405-07-02 atlas/kalapix-api:local
                     docker tag atlas/kalapix:pre-1405-07-02     atlas/kalapix:local
  cd /home/atlas/projects/atlas-platform && docker compose \
    -f docker-compose.etebar-onprem.yml --env-file .env.production up -d kalapix-api kalapix'
```
دیتابیس روی ۶ migration می‌ماند — بی‌ضرر است، چون ایمیج قدیمی migration اضافه را
نادیده می‌گیرد (`migrate deploy` فقط pending را اجرا می‌کند). اگر خواستی کاملاً
برگردی: restore ی dump کارت ۴.

**دامنهٔ کامیت:** هیچ. نتیجه را به مدیر گزارش کن تا در همین PACK ثبت شود.
**agent پیشنهادی:** `impl-build` — build روی یک باکس زنده که `etebar` فروشگاه
رویش است؛ اگر گارد دیسک یا بار رد شد، باید فهمید چرا، نه اینکه دوباره امتحان شود.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۶ — تصاویر باید واقعاً دیده شوند: endpoint عمومی MinIO

**مالکیت:** `docker-compose.etebar-onprem.yml` (**فقط** بلوک `minio`، خط ۳۱۲ به بعد)
و `.env.production.example`.

**مسئله (خودِ فایل compose سه هفته پیش ثبتش کرده و هنوز باز است):** کامنت خط ۱۹۹
می‌گوید «پورت ۹۰۰۰ مینیو اصلاً publish نشده... فعلاً مشکلی نیست چون فاز ۲ هنوز
اجرا نشده و باکت خالی است. **پیش از فاز ۲ باید تصمیم گرفته شود.**» کارت ۸ همان
فاز ۲ است. پس حالا وقتش است.

مسیر تصویر در کد راستی‌آزمایی شد: `services/kalapix-api/src/s3/s3.service.ts:33-35`
یک کلاینت دوم فقط برای presigned URL می‌سازد از روی `MINIO_PUBLIC_ENDPOINT` /
`MINIO_PUBLIC_PORT`، و `images.service.ts:104` همان URL را به مرورگر می‌دهد
(`apps/kalapix/app/images/page.tsx:113` مستقیم `<img src={image.imageUrl}>`).
روی prod این‌ها پیش‌فرض `minio:9000` می‌گیرند — یک نام DNS داخل شبکهٔ داکر که
**هیچ مرورگری resolve نمی‌کند**. بدون این کارت، بعد از ریختن ۲۴ گیگ تصویر،
داشبورد همچنان تصویر شکسته نشان می‌دهد و ما فکر می‌کنیم مهاجرت شکست خورده.

**تغییر:** به بلوک `minio` یک پورت اضافه شود، در کنار ۹۰۱۱ ی موجود:
```yaml
    ports:
      - "127.0.0.1:9011:9001"
      - "127.0.0.1:9010:9000"   # S3 API — فقط لوکال؛ برای presigned URL از راه تونل ssh
```
و روی سرور، در `.env.production` (که در مخزن نیست، پس **دستی**):
```
KALAPIX_MINIO_PUBLIC_ENDPOINT=127.0.0.1
KALAPIX_MINIO_PUBLIC_PORT=9010
```
و همین دو کلید + `KALAPIX_MINIO_BUCKET` به `.env.production.example` اضافه شوند.

**مهم:**

- **پورت ۹۰۱۰ روی سرور آزاد است** — راستی‌آزمایی شد: `ss -ltn` روی رنج `90xx`
  فقط `127.0.0.1:9011` را دارد.
- **`127.0.0.1` عمدی است، `0.0.0.0` نه.** `kalapix` خودش هم فقط روی
  `127.0.0.1:3018` است و vhost ی nginx ندارد (کل nginx سرور فقط
  `etebar.tavonigas.ir` و `shop.divarg.ir` را proxy می‌کند). کاربر از راه تونل ssh
  کار می‌کند؛ باید **هر دو** پورت ۳۰۱۸ و ۹۰۱۰ را تونل کند. این هم‌راستا با تصمیم ۵
  ی `DECISIONS_PENDING.md` است که همین قاعده را برای ۳۰۱۸ گذاشت.
- **امضای presigned شامل host است.** اگر برای `127.0.0.1:9010` امضا شود و مرورگر
  هم `127.0.0.1:9010` بخواهد، جور است. هر ترکیب دیگری ۴۰۳ می‌دهد.
- **`.env.production` روی سرور ویرایش می‌شود، نه در مخزن، و قبلش کپی گرفته می‌شود**
  (کارت ۴ یک `.bak` ساخته؛ اگر آن کارت نیفتاده، اول کپی بگیر).
- **ری‌استارت MinIO باکت‌های `etebar`/`aip` را هم چند ثانیه قطع می‌کند** — الان
  انجامش بده که باکت کالاپیکس هنوز خالی است، نه بعد از ۲۴ گیگ.

**تست پذیرش (روی سرور):**
```bash
ssh -L 9010:127.0.0.1:9010 tavonigas-local 'docker port atlas-minio-prod'   # → 9000/tcp -> 127.0.0.1:9010
ssh tavonigas-local 'curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:9010/minio/health/live'  # → 200
ssh tavonigas-local 'docker inspect atlas-kalapix-api-prod \
  --format "{{range .Config.Env}}{{println .}}{{end}}" | grep MINIO_PUBLIC'
# → MINIO_PUBLIC_ENDPOINT=127.0.0.1 و MINIO_PUBLIC_PORT=9010
```

**rollback:** `git revert` ی کامیت، حذف دو خط از `.env.production` روی سرور (یا
برگرداندن `.bak`)، و `docker compose ... up -d minio kalapix-api`.

**دامنهٔ کامیت:** دو مسیر بالا، پیشوند `fix(kalapix):`. **فایل compose فایل مشترک
چند اپ است — فقط بلوک `minio` لمس شود.**
**agent پیشنهادی:** `impl-build` — compose ی پروداکشنِ مشترک بین چهار اپ، به‌اضافهٔ
یک فایل env که فقط روی سرور وجود دارد و در گیت نیست.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۷ — انتقال `kalapix_db` از dev به prod (جایگزینی کامل)

**مالکیت:** هیچ مسیر مخزنی. عملیاتی.

**مهم:**

- **جایگزینی کامل، نه `--data-only`.** dump خودش اسکیما و `_prisma_migrations` را
  حمل می‌کند؛ بارگذاری data-only روی اسکیمای موجود به ترتیب FK و
  `--disable-triggers` گیر می‌کند، بی‌دلیل. دیتابیس prod **صفر سطر مفید** دارد
  (راستی‌آزمایی: `products`/`images`/`store_products`/`sites` همه ۰) و کارت ۴ ازش
  بکاپ گرفته — پس drop کردنش هزینه‌ای ندارد.
- **بعد از restore، `_prisma_migrations` شش سطر دارد و `migrate deploy` ی بوت
  بعدی no-op می‌شود.** این درست است و نشانهٔ خرابی نیست.
- **نسخهٔ Postgres:** dev **۱۸.۳**، prod **۱۸.۴**. dump از ۱۸.۳ روی ۱۸.۴ بی‌مسئله
  restore می‌شود (جلورو). عکسش نه — پس این dump را هیچ‌وقت روی dev برنگردان.
- **`kalapix-api` و `kalapix-worker` باید حین drop پایین باشند**، وگرنه
  `DROP DATABASE` با «database is being accessed by other users» رد می‌شود.
- **مالکیت اشیا:** هر دو طرف کاربر `atlas` است، پس نه `--no-owner` لازم است نه
  نگاشت نقش.
- حجم: dump فشردهٔ `-Fc` از ۱۲۶ مگابایت دیتابیس، روی لینک ۴۱ MB/s — چند ثانیه.

**دنباله:**
```bash
# ۱) dump از dev (روی لپ‌تاپ)
docker exec atlas-postgres-dev pg_dump -U atlas -Fc kalapix_db > /tmp/kalapix_db-dev.dump
ls -lh /tmp/kalapix_db-dev.dump
# ۲) انتقال
rsync -a --info=progress2 /tmp/kalapix_db-dev.dump tavonigas-local:/home/atlas/backups/
# ۳) روی prod: خواباندن مصرف‌کننده‌ها، جایگزینی، بالا آوردن
ssh tavonigas-local 'cd /home/atlas/projects/atlas-platform
  docker compose -f docker-compose.etebar-onprem.yml --env-file .env.production stop kalapix kalapix-api kalapix-worker
  docker exec atlas-postgres-prod psql -U atlas -d postgres -c "DROP DATABASE kalapix_db;"
  docker exec atlas-postgres-prod psql -U atlas -d postgres -c "CREATE DATABASE kalapix_db OWNER atlas;"
  docker exec -i atlas-postgres-prod pg_restore -U atlas -d kalapix_db --no-owner \
    < /home/atlas/backups/kalapix_db-dev.dump
  docker compose -f docker-compose.etebar-onprem.yml --env-file .env.production up -d kalapix-api kalapix kalapix-worker'
```

**تست پذیرش (روی سرور):**
```bash
ssh tavonigas-local 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -tAc \
  "select (select count(*) from products), (select count(*) from images),
          (select count(*) from store_products), (select count(*) from sites),
          (select count(*) from _prisma_migrations)"'
```
→ **`41504|57158|28272|1|6`** (اعداد dev، ثبت‌شده در جدول بالای همین فایل).
و `curl http://127.0.0.1:4020/health` → `200`، و
`docker logs atlas-kalapix-api-prod --tail 30` هیچ خطای Prisma نداشته باشد.

**rollback:**
```bash
ssh tavonigas-local 'docker compose ... stop kalapix kalapix-api kalapix-worker
  docker exec atlas-postgres-prod psql -U atlas -d postgres -c "DROP DATABASE kalapix_db;"
  docker exec atlas-postgres-prod psql -U atlas -d postgres -c "CREATE DATABASE kalapix_db OWNER atlas;"
  docker exec -i atlas-postgres-prod pg_restore -U atlas -d kalapix_db --no-owner \
    < /home/atlas/backups/kalapix_db-pre-1405-07-02.dump
  docker compose ... up -d kalapix-api kalapix kalapix-worker'
```
یعنی برگشت به همان پوستهٔ خالی. **این rollback فقط با dump کارت ۴ کار می‌کند —
کارت ۷ را قبل از سبز شدن کارت ۴ شروع نکن.**

**دامنهٔ کامیت:** هیچ. گزارش به مدیر.
**agent پیشنهادی:** `impl-build` — `DROP DATABASE` روی پروداکشن؛ گران‌ترین چیزی که
می‌شود اشتباه انجام داد در این pack.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۸ — انتقال باکت `kalapix-images` (۲۴G / ۷۶٬۶۱۵ آبجکت)

**مالکیت:** هیچ مسیر مخزنی. عملیاتی.

> 🔴 **پیش‌شرط سخت: کارت ۱۳ باید سبز شده باشد.** بکاپ شبانهٔ سرور هر شب کل والیوم
> MinIO را `tar -czf` می‌کند و ۱۴ روز نگه می‌دارد. با باکت خالی این ۶ مگابایت در
> شب است؛ با ۲۴ گیگ JPEG (که فشرده نمی‌شود) می‌شود ≈۲۲G در شب × ۱۴ = **بیش از
> ۳۰۰ گیگ روی دیسکی که ۵۸ گیگ آزاد دارد**. یعنی این کارت بدون کارت ۱۳، سه شب بعد
> `/` را پر می‌کند و `etebar` و `bazaar` را هم با خودش می‌خواباند. جزئیات در کارت ۱۳.

**روش: `rsync` خام روی دایرکتوری والیوم MinIO.** دلیل کامل در بخش «یک» بالا
(پورت S3 ی prod publish نشده؛ هر دو طرف `RELEASE.2025-09-07T16-13-09Z`؛
۷۶ هزار آبجکت یعنی `mc mirror` گران است). **بودجهٔ زمانی اندازه‌گیری‌شده: ۱۰ تا ۲۰ دقیقه.**

**مهم — چهار چیزی که این کارت را می‌شکنند و هیچ‌کدام از لاگ معلوم نمی‌شوند:**

1. **باکت باید اول از راه خود MinIO ساخته شود، نه با `mkdir`.** فقط `mkdir` متادیتای
   `.minio.sys/buckets/kalapix-images/` را نمی‌سازد. و **`kalapix-api` خودش باکت را
   نمی‌سازد** — `bucketExists`/`makeBucket` فقط در `packages/core/s3/src/index.ts:48`
   و `services/ai-print-api/.../minio.service.ts:49` هست؛ `services/kalapix-api/src/s3/`
   هیچ‌کدام را ندارد (grep شد). پس:
   ```bash
   ssh tavonigas-local 'docker exec atlas-minio-prod sh -c \
     "mc alias set p http://localhost:9000 \$MINIO_ROOT_USER \$MINIO_ROOT_PASSWORD && mc mb -p p/kalapix-images"'
   ```
   `mc` داخل ایمیج هست (`/usr/bin/mc`) و اعتبارنامه‌ها داخل env کانتینر‌اند — **هیچ
   رمزی در هیچ فایلی نوشته نمی‌شود**. alias ی از پیش موجود `local` اعتبارنامه ندارد
   و `Access Denied` می‌دهد؛ به آن تکیه نکن.
2. **`rsync` باید هر دو سر root باشد و `sudo` ی محلی، ssh را از کاربر عوض می‌کند.**
   دادهٔ والیوم `root:root` است. دستور کارکرده (این سه بار شکست تا درست شد):
   ```bash
   sudo rsync -a --info=progress2 \
     -e "ssh -F /home/saeed/.ssh/config -o UserKnownHostsFile=/home/saeed/.ssh/known_hosts" \
     --rsync-path="sudo rsync" \
     /var/lib/docker/volumes/atlas-dev_minio_data/_data/kalapix-images/ \
     tavonigas-local:/var/lib/docker/volumes/atlas-prod_minio_prod_data/_data/kalapix-images/
   ```
   بدون `-F .../config` میزبان `tavonigas-local` برای root ناشناخته است و به
   `192.168.100.70:22` می‌رود (پورت درست **۲۰۸۲** است) → timeout. بدون
   `UserKnownHostsFile` → `Host key verification failed`. `sudo -n` روی prod
   بدون رمز کار می‌کند (راستی‌آزمایی شد).
3. **`/` ی انتهایی هر دو مسیر لازم است** و **`--delete` ممنوع** — مقصد همان والیومی
   است که `invoices`، `personnel` و `aip-assets` ی زندهٔ etebar رویش هستند.
   مسیر را دقیق تا `kalapix-images/` بنویس، نه یک سطح بالاتر.
4. **دو بار اجرا کن.** MinIO حین کپی بالا می‌ماند (خواباندنش یعنی قطع شدن فاکتورهای
   etebar برای ۲۰ دقیقه، که نمی‌ارزد). rsync هر فایل را temp+rename می‌نویسد پس
   تک‌فایل اتمیک است، ولی یک آبجکت دو فایل دارد (`xl.meta` + `part.1`). پاس دوم
   باید **صفر فایل منتقل کند** — همین شرط، کامل بودن را ثابت می‌کند.

بعد از پاس دوم: `ssh tavonigas-local 'docker restart atlas-minio-prod'` تا اسکنر
آمار مصرف را از نو بسازد.

**تست پذیرش (داخل کانتینر prod):**
```bash
ssh tavonigas-local 'docker exec atlas-minio-prod sh -c \
  "mc alias set p http://localhost:9000 \$MINIO_ROOT_USER \$MINIO_ROOT_PASSWORD >/dev/null && mc du p/kalapix-images"'
```
→ **`22GiB` و `76615 objects`** (عدد dev، امروز با همین دستور اندازه‌گیری شد).
و `ssh tavonigas-local 'df -h /'` → آزاد ≈۳۴G، مصرف ≈۷۰٪.

**rollback:** باکت قبلاً اصلاً وجود نداشت، پس برگشت تمیز است:
```bash
ssh tavonigas-local 'docker exec atlas-minio-prod sh -c "mc rb --force p/kalapix-images"
  sudo rm -rf /var/lib/docker/volumes/atlas-prod_minio_prod_data/_data/kalapix-images
  docker restart atlas-minio-prod'
```
⚠️ مسیر را کاراکتر‌به‌کاراکتر چک کن؛ یک `rm -rf` روی یک سطح بالاتر، انبار etebar را می‌برد.

**اگر وسط کار دیسک کم آمد:** `ssh tavonigas-local 'docker builder prune -af'`
حدود ۱۹ گیگ آزاد می‌کند (اندازه‌گیری‌شده). هزینه‌اش سرد شدن build بعدی است.

**دامنهٔ کامیت:** هیچ. گزارش به مدیر.
**agent پیشنهادی:** `impl-build` — کپی خام داخل والیوم یک MinIO زنده که انبار
`etebar` هم رویش است، با root روی هر دو سر و یک `rm -rf` در مسیر rollback.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۹ — چرخهٔ راستی‌آزمایی: اثبات اینکه prod دیگر خالی نیست

**مالکیت:** `docs/kalapix/deployment/PROD_MIGRATION_1405-07-02-after.md` (فایل جدید)
و `docs/kalapix/INDEX.md` (فقط افزودن **دو** ردیف: سند «پیش از» ی کارت ۴ و سند
«پس از» ی همین کارت، به جدول «ساختار مستندات»؛ و به‌روزرسانی خط «آخرین به‌روزرسانی»).

**مهم:** هیچ‌کدام از چهار تست قبلی به‌تنهایی «prod دیگر خالی نیست» را ثابت نمی‌کند —
هر کدام یک لایه را تست کرد. این کارت **زنجیره** را تست می‌کند: دیتابیس →
presigned URL → آبجکت واقعی → بایت‌های تصویر در مرورگر. و شرط قبولی‌اش باید
**قابل‌مشاهده** باشد، نه «لاگ خطا نداشت».

**چهار گام، همه با شرط عددی:**

```bash
# ۱) داده — روی سرور
ssh tavonigas-local 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -tAc \
  "select count(*) from images where \"storageKey\" is not null"'
#    → باید با شمار آبجکت‌های باکت هم‌خوان باشد (اختلاف کم طبیعی است؛ عدد را ثبت کن)

# ۲) API — presigned URL واقعی می‌دهد؟
ssh tavonigas-local 'curl -s --max-time 10 "http://127.0.0.1:4020/images?limit=1"' | head -c 600
#    → فیلد imageUrl باید با http://127.0.0.1:9010/kalapix-images/ شروع شود
#      (اگر minio:9000 بود، یعنی کارت ۶ نیفتاده — همین‌جا بایست)

# ۳) آبجکت — همان URL واقعاً بایت می‌دهد؟
ssh tavonigas-local 'curl -s -o /dev/null -w "%{http_code} %{size_download}\n" "<URL گام ۲>"'
#    → 200 و size_download غیرصفر

# ۴) مرورگر — تونل بزن و با چشم ببین
ssh -L 3018:127.0.0.1:3018 -L 9010:127.0.0.1:9010 tavonigas-local
#    http://127.0.0.1:3018/images → شبکهٔ تصاویر واقعی بارگذاری شود، نه placeholder
```

**شرط قبولی کل کارت:** گام ۳ کد `200` با اندازهٔ غیرصفر بدهد **و** گام ۴ یک
اسکرین‌شات با حداقل ده تصویر واقعی بدهد. اگر گام ۴ ممکن نشد، خود همین را
بنویس — «تصویر در مرورگر دیده نشد» یک نتیجهٔ معتبر است، «احتمالاً کار می‌کند» نیست.

**سند «پس از» باید این‌ها را داشته باشد:** جدول قبل/بعد برای هر پنج سنجهٔ جدول
«اندازه‌های واقعی» ی بالای همین فایل، خروجی واقعی چهار گام، `df -h /` نهایی،
زمان واقعی انتقال ۲۴G (برای مقایسه با برآورد ۱۰–۲۰ دقیقه)، و هر چیزی که طبق
برآورد پیش نرفت.

**rollback:** فقط سند است؛ `git revert`. اگر خود چرخه شکست، rollback مال کارت‌های
۷ و ۸ است، نه این.

**دامنهٔ کامیت:** دو مسیر بالا، پیشوند `docs(kalapix):`.
**agent پیشنهادی:** `impl-build` برای اجرا و نوشتن سند — بعد **`impl-verify` به‌صورت
جدا** فقط گام ۱ تا ۳ را دوباره بزند و بگوید چه دید. گزارش کارگر توصیف یک لحظهٔ
گذشته است (پروتکل §۶)، و این تنها کارتی است که کل pack به درستی‌اش تکیه می‌کند.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۱۰ — `kalapix_db` در بکاپ شبانه نیست

**مالکیت:** `scripts/backup/backup-postgres.sh` — فقط همین فایل.
**مستقل از کل سری؛ هر وقت قابل واگذاری است.**

**مسئله:** خط `DATABASES="etebar_db payroll_db aip_db mizban_db"` — `kalapix_db`
در آن نیست. تا امروز مهم نبود چون خالی بود. بعد از کارت ۷ روی آن ۴۱ هزار محصول
و ۵۷ هزار رکورد تصویر می‌نشیند **بدون هیچ پوشش بکاپی**.

**مهم:**
- **🔴 این اسکریپت روی سرور تعاونی اجرا نمی‌شود.** کران واقعی آن سرور این است:
  ```
  30 3 * * * /usr/bin/flock -n /tmp/atlas-backup.lock /www/backup/scripts/backup-daily.sh
  ```
  یعنی یک اسکریپت **سرورـمحلی که در مخزن نیست**. اسکریپت مخزن باکت مقصدش
  `atlas-backups` است و روی MinIO ی تعاونی چنین باکتی وجود ندارد (باکت‌های موجود:
  `aip-assets`, `invoices`, `personnel`) — پس حتی اگر اجرا شود شکست می‌خورد.
  **پوشش بکاپ واقعی تعاونی کار کارت ۱۳ است، نه این کارت.** این کارت فقط اسکریپت
  مخزن را برای بقیهٔ مقصدها درست می‌کند و این واگرایی را در یک کامنت کنار
  `DATABASES` ثبت می‌کند تا نشست بعدی از نو کشفش نکند.
- `bazaar_db` هم در فهرست نیست و روی همین سرور زنده است. اگر کارگر خواست آن را هم
  اضافه کند، بکند و در گزارش بنویسد — ولی به‌عنوان تصمیم جدا.

**تست پذیرش (روی هاست):**
```bash
bash -n scripts/backup/backup-postgres.sh                     # خطای نحوی ندارد
grep -n '^DATABASES=' scripts/backup/backup-postgres.sh       # شامل kalapix_db
```

**rollback:** `git revert`.
**دامنهٔ کامیت:** یک فایل، پیشوند `fix(ops):`.
**agent پیشنهادی:** `impl-chore` — یک نام در یک لیست به‌اضافهٔ یک کامنت؛ بند «مهم»
همهٔ قضاوت لازم را از قبل گرفته است.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۱۱ — ایمیج `kalapix-worker` (build روی لپ‌تاپ، انتقال ایمیج)

**مالکیت:** هیچ مسیر مخزنی. عملیاتی. **غیرمسدودکننده** — مهاجرت داده بدون این هم
کامل می‌شود؛ worker فقط حلقهٔ کشف و fetch را می‌چرخاند که همین حالا هم پشت بلاک
گوگل/برتینا خوابیده است.

**چرا جدا:** ایمیج پایه‌اش `mcr.microsoft.com/playwright` است و از سرور در دسترس
نیست؛ `deploy-onprem-remote.sh` خودش با پیام روشن می‌ایستد.

**مهم — از `scripts/deploy/deploy-kalapix-onprem.sh` استفاده نکن مگر با چشم باز.**
آن اسکریپت دو کار دارد که اسکریپت جدیدتر عمداً حذفشان کرد:
- خط ۱۷۹: `scp docker-compose.etebar-onprem.yml → $REMOTE_DIR/docker-compose.prod.yml`
  — همان غیرمستقیم‌سازی‌ای که یک بار `up` را با «no such service: bazaar» شکست.
- خط ۱۸۲: `rsync -az --delete docker/ → $REMOTE_DIR/docker/`
  — `--delete` است؛ روی زیرشاخهٔ `docker/` نه ریشه، ولی همان الگو.

مسیر تمیزتر، سه دستور صریح (دستور build عیناً از خط ۸۵ همان اسکریپت، تأییدشده —
فایل `docker/prod/Dockerfile.kalapix-worker` موجود است):
```bash
docker build -f docker/prod/Dockerfile.kalapix-worker \
  --build-arg SERVICE_NAME=kalapix-worker --build-arg PRISMA_APP=kalapix \
  -t atlas/kalapix-worker:local .
docker save atlas/kalapix-worker:local | gzip | ssh tavonigas-local 'gunzip | docker load'
ssh tavonigas-local 'cd /home/atlas/projects/atlas-platform && docker compose \
  -f docker-compose.etebar-onprem.yml --env-file .env.production up -d kalapix-worker'
```
ایمیج فشرده روی لینک ۴۱ MB/s کمتر از یک دقیقه است.

> ⚠️ **درس ثبت‌شده در خود اسکریپت (خط ۹۰):** ۱۴۰۵/۰۶/۰۹ این build **پنج دور پشت سر
> هم** با یک وابستگی گم‌شدهٔ جدید شکست خورد (`@atlas/s3`, `@nestjs/common`,
> `@prisma/client-runtime-utils`, `zod`, `@atlas/images`) و هر دور ≈۴۵ دقیقه بود.
> اگر دور اول شکست، **قبل از build دوم** کل بستهٔ وابستگی را وارسی کن؛ دور زدن
> کورکورانه این کارت را از یک ساعت به یک بعدازظهر می‌برد.

- **`SKIP_MIGRATIONS: "true"` را دست نزن** (compose خط ۲۵۲) — دو کانتینر نباید روی
  یک دیتابیس `migrate deploy` بزنند.
- **`ENABLE_KALAPIX_WATCHERS` باید `false` بماند.** کامنت 🔴 بالای همان بلوک
  می‌گوید بدون تصمیم صریح و جدا روشن نشود. این کارت آن تصمیم نیست.

**تست پذیرش:**
```bash
ssh tavonigas-local 'docker inspect atlas-kalapix-worker-prod --format "{{.Created}} {{.State.Status}}"
                     docker logs atlas-kalapix-worker-prod --tail 20'
```
→ تاریخ ایمیج امروز باشد نه ۲۰۲۶-۰۸-۳۱، وضعیت `running`، و لاگ اتصال BullMQ
بدون خطای Prisma.

**rollback:** `docker tag atlas/kalapix-worker:pre-1405-07-02 atlas/kalapix-worker:local`
و `up -d kalapix-worker` (تگ در کارت ۴ ساخته شده).

**دامنهٔ کامیت:** هیچ. گزارش به مدیر.
**agent پیشنهادی:** `impl-build` — build و انتقال ایمیج، و باید دور دو تلهٔ اسکریپت
قدیمی بپیچد نه اینکه صدایش بزند.
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۱۲ — ⛔ حذف ریشه‌ای نسخهٔ دوم اسکیما (منتظر تصمیم، نه برای امروز)

**مالکیت (اگر تصویب شد):** `docker/prod/Dockerfile.api`.

کارت ۳ **علامت** را درمان می‌کند، نه بیماری را. تا وقتی `Dockerfile.api` برای
`generate` از `packages/core/database/` و برای runtime از `services/*/prisma`
بردارد، این واگرایی دوباره برمی‌گردد — و دفعهٔ بعد هم بی‌صدا. درمان ریشه‌ای یک خط است:

```
- RUN cp -r services/${SERVICE_NAME}/prisma /out/prisma
+ RUN cp -r packages/core/database/prisma/${PRISMA_APP} /out/prisma
```

**چرا امروز کارت نمی‌شود:** این Dockerfile مشترک است و `ai-print-api` هم از آن
build می‌شود. باید اول جواب داده شود که `services/ai-print-api/prisma/` چه وضعی
دارد و آیا همین تله آن‌جا هم هست. آن تحقیق در پنجرهٔ حضور سعید روی شبکهٔ تعاونی
جا نمی‌شود و ریسکش را هم به مهاجرت امشب اضافه می‌کند.

با قاعدهٔ «تمرکز عمومی به‌جای کپی per-app» ی خود مخزن هم‌راستا است، پس گم نشود.

**agent پیشنهادی:** `impl-architect` — تصمیمی است که دو اپ را هم‌زمان لمس می‌کند.
**وضعیت:** ⛔ منتظر تصمیم

---

## کارت ۱۳ — 🔴 بکاپ شبانهٔ سرور، سه شب بعد از کارت ۸، دیسک را پر می‌کند

**مالکیت:** `docs/kalapix/deployment/ONPREM.md` (بخش جدید «بکاپ شبانه») در مخزن،
و فایل سرورـمحلی `/www/backup/scripts/backup-daily.sh` که **در هیچ مخزنی نیست**.

**پیش‌شرط بلوکه‌کننده برای کارت ۸. قبل از ریختن ۲۴ گیگ باید افتاده باشد.**

**مسئله (کشف‌شده در این نشست، روی خود سرور):**

```bash
$ sudo crontab -l | grep backup
30 3 * * * /usr/bin/flock -n /tmp/atlas-backup.lock /www/backup/scripts/backup-daily.sh ...
```

و داخل آن اسکریپت:

```bash
MINIO_SRC=/var/lib/docker/volumes/atlas-prod_minio_prod_data/_data
RETENTION_DAYS=14
tar -czf "$MINIO_BACKUP_DIR/minio_${DATE}.tar.gz" -C "$MINIO_SRC" .
find "$MINIO_BACKUP_DIR" -type f -mtime "+${RETENTION_DAYS}" -delete
```

**هر شب کل والیوم MinIO را tar می‌کند و ۱۴ نسخه نگه می‌دارد.** الان این بی‌ضرر است
چون والیوم کوچک است — اندازه‌گیری‌شده:

```
-rw-r--r-- root root 6212578 Sep 24 03:30 minio_20260924_033001.tar.gz    ← ۶.۲ مگابایت
/www/backup/atlas/minio → ۵۹M کل
```

بعد از کارت ۸ همین خط روی ۲۴ گیگ JPEG اجرا می‌شود. **JPEG با gzip فشرده نمی‌شود**،
پس هر تاربال ≈۲۲ گیگ است و ۱۴ تا از آن‌ها **بیش از ۳۰۰ گیگ** روی دیسکی که ۵۸ گیگ
آزاد دارد. حساب سرانگشتی: **شب سوم `/` پر است.** و چون اسکریپت `set -euo pipefail`
دارد، `tar` که با «no space left» بشکند، اجرا را **قبل از** خط پاک‌سازی retention
قطع می‌کند — یعنی خودش را هم تمیز نمی‌کند و گیر می‌کند.

پر شدن `/` یعنی خوابیدن `etebar` (فروشگاه زنده)، `bazaar` و `kalapix` با هم.

**دو چیز دیگر که همان‌جا دیده شد و باید در سند ثبت شوند (نه لزوماً درست شوند):**
- `/www/backup` روی **همان** `/` است (`df /www` → همان LV). یعنی این «بکاپ» در
  برابر خرابی دیسک هیچ محافظتی ندارد؛ فقط در برابر خطای انسانی است.
- این اسکریپت فقط `etebar_db` را dump می‌کند (+ `globals`). **`kalapix_db` و
  `bazaar_db` و `aip_db` در هیچ بکاپی نیستند.** بعد از کارت ۷، ۴۱ هزار محصول و
  ۵۷ هزار رکورد تصویر بدون پوشش می‌مانند.

**تغییر پیشنهادی (دو خط):**

```diff
-tar -czf "$MINIO_BACKUP_DIR/minio_${DATE}.tar.gz" -C "$MINIO_SRC" .
+# kalapix-images (≈۲۴G عکس) عمداً مستثنا است: gzip رویش بی‌اثر است و ۱۴ نسخه
+# دیسک را پر می‌کند. نسخهٔ معتبرش روی MinIO ی dev و هارد اکسترنال است.
+tar -czf "$MINIO_BACKUP_DIR/minio_${DATE}.tar.gz" --exclude=./kalapix-images -C "$MINIO_SRC" .
```
و کنار dump ی `etebar_db`:
```diff
+docker exec atlas-postgres-prod pg_dump -U atlas -Fc kalapix_db > "$DB_BACKUP_DIR/kalapix_db_${DATE}.dump"
+echo "[$(date '+%F %T')] dumped kalapix_db"
```

**مهم:**
- **اول کپی بگیر:** `sudo cp /www/backup/scripts/backup-daily.sh{,.bak-1405-07-02}`.
  این فایل در هیچ مخزنی نیست؛ اگر خراب شود، از هیچ‌جا برنمی‌گردد.
- **`--exclude` باید `./kalapix-images` باشد، نه `kalapix-images`** — چون
  `tar -C "$MINIO_SRC" .` مسیرها را با `./` شروع می‌کند. الگوی بدون `./` بی‌صدا
  هیچ‌چیز را مستثنا نمی‌کند و شما تازه شب سوم می‌فهمید.
- **مستثنا کردن یک تصمیم است، نه یک بدیهی.** دلیلش این است که این ۲۴ گیگ **دو
  نسخهٔ تأییدشدهٔ دیگر** دارد (MinIO ی dev، و بایگانی هارد اکسترنال که در همین
  فایل فایل‌به‌فایل راستی‌آزمایی شد). اگر سعید نظر دیگری داشت، جایگزین درست
  «بکاپ افزایشی به‌جای tar کامل» است نه «tar کامل را نگه داریم».
- **`bazaar_db` و `aip_db` را در این کارت اضافه نکن** — قضاوت جداست و مالکش
  کالاپیکس نیست. فقط در سند ثبتشان کن.
- کارت ۱۰ (اسکریپت مخزن) و این کارت **دو فایل کاملاً متفاوت‌اند** و هیچ ربطی به
  هم ندارند جز اسمشان. هر دو لازم‌اند.

**تست پذیرش (روی سرور، اجرای دستی یک‌بارهٔ اسکریپت — امن است، idempotent است):**
```bash
ssh tavonigas-local 'sudo /www/backup/scripts/backup-daily.sh
  ls -la /www/backup/atlas/minio | tail -2
  ls -la /www/backup/atlas/db | tail -3
  df -h /'
```
شرط قبولی، **بعد از اینکه کارت ۸ افتاد** و باکت پر است:
- تازه‌ترین `minio_*.tar.gz` باید **زیر ۱۰۰ مگابایت** بماند (نه ۲۲ گیگ)
- یک `kalapix_db_*.dump` تازه با اندازهٔ غیرصفر وجود داشته باشد
- `df -h /` نسبت به قبل از اجرا بیش از چند صد مگابایت تغییر نکند

اگر کارت ۱۳ **قبل** از کارت ۸ اجرا می‌شود (که باید)، شرط قبولی سبک‌تر است:
`tar tzf` ی تاربال جدید هیچ ورودی‌ای با پیشوند `./kalapix-images` نداشته باشد، و
`kalapix_db_*.dump` ساخته شده باشد.

**rollback:** `sudo cp /www/backup/scripts/backup-daily.sh.bak-1405-07-02 \
/www/backup/scripts/backup-daily.sh` — و برای بخش مخزن `git revert`.

**دامنهٔ کامیت:** فقط `docs/kalapix/deployment/ONPREM.md`، پیشوند `docs(kalapix):`.
تغییر اسکریپت سرور در هیچ کامیتی نمی‌آید (فایل در مخزن نیست) — **پس سند باید
دیف نهایی را عیناً نقل کند**، وگرنه این تغییر با اولین بازنصب سرور گم می‌شود.
**agent پیشنهادی:** `impl-build` — فایلی را ویرایش می‌کند که فقط روی سرور
پروداکشن وجود دارد و حالت شکستش «سه شب بعد، دیسک پر، فروشگاه خواب» است؛ این
دقیقاً همان کارتی است که نباید به ارزان‌ترین agent برود.
**وضعیت:** 🔴 آماده، پیش‌شرط کارت ۸
**انحراف گزارش‌شده:**

---

## کارت ۱۰ — نتیجه ✅ `faf7ea6b`

`DATABASES="etebar_db payroll_db aip_db kalapix_db mizban_db"` — `bash -n` سبز،
`card-audit.sh` تمیز. کارگر یک کامنت هم اضافه کرد که توضیح می‌دهد این اسکریپت مال
محیط cloud/self-hosted است و سرور تعاونی اسکریپت جداگانهٔ خودش را دارد — تا نشست
بعدی همین تفاوت را از نو کشف نکند.

> ⚠️ **این کارت گپ پروداکشن را نمی‌بندد.** با `grep` روی خود سرور تأیید شد که
> `/www/backup/scripts/backup-daily.sh` فقط این‌ها را dump می‌کند:
> ```
> 13: pg_dump -U atlas -Fc etebar_db
> 15: pg_dumpall -U atlas --globals-only
> ```
> یعنی روی پروداکشن `kalapix_db`، `bazaar_db`، `aip_db` و `payroll_db` در **هیچ
> بکاپی نیستند**. بستن این گپ داخل کارت ۱۳ است (همان فایل، همان مراجعه).

---

# ⏸ نشست به درخواست سعید متوقف شد — ۱۴۰۵/۰۷/۰۲

**«فعلا متوقف شو تا بگم ادامه بدی».** هیچ کارت جدیدی واگذار نشد. کارت ۳ که در
جریان بود متوقف شد.

## 🔴 کارت ۳ نیمه‌کاره روی working tree مانده — اولین کاری که نشست بعدی باید ببیند

کارگر کارت ۳ **کار را عملاً انجام داده بود** ولی به کامیت نرسید. آخرین چیزی که
گزارش داد: «کلاینت تولیدشده حالا `SourceDomain` را دارد» — یعنی درست پیش رفته
بود و داشت می‌رفت سراغ typecheck که متوقف شد.

وضعیت دقیق working tree در لحظهٔ توقف:

```
 M services/kalapix-api/prisma/schema.prisma
 M services/kalapix-worker/prisma/schema.prisma
?? services/kalapix-api/prisma/migrations/20260903230730_add_user_auth/
?? services/kalapix-api/prisma/migrations/20260918022246_add_source_domains/
?? services/kalapix-worker/prisma/migrations/20260829173155_add_product_sources/
?? services/kalapix-worker/prisma/migrations/20260829173441_fix_taxonomy_map_unique_constraint/
?? services/kalapix-worker/prisma/migrations/20260830222025_add_undo_log/
?? services/kalapix-worker/prisma/migrations/20260903230730_add_user_auth/
?? services/kalapix-worker/prisma/migrations/20260918022246_add_source_domains/
```

`services/kalapix-api/prisma/migrations/` حالا ۷ ورودی دارد (۶ migration +
`migration_lock.toml`) — یعنی هر دو migration غایب کپی شده‌اند.

**هیچ‌چیز stage نشده و هیچ‌چیز کامیت نشده.**

> ⚠️ **این دقیقاً همان شکستی است که این نشست با کارت ۱ رفعش کرد.** کار
> تست‌نشده و کامیت‌نشده روی یک چک‌اوت مشترک می‌ماند تا یا `git add` ی نشست
> دیگری آن را ببلعد یا کسی آن را دور بریزد. کارت ۱ همین بود و یک هفته آنجا ماند.
> **نشست بعدی اول این را تعیین‌تکلیف کند، بعد هر کار دیگری.**

دو چیزی که هنوز **انجام نشده** و قبل از کامیت لازم‌اند:
1. تست پذیرش کارت ۳ (typecheck) اجرا نشد.
2. تلهٔ کارت — مسیر `output` ی generator بین دو نسخه عمداً فرق دارد
   (`../../../` در برابر `../../../../../`). باید تأیید شود که این در
   `schema.prisma` های ویرایش‌شده **حفظ** شده و verbatim کپی نشده.

## وضعیت کل pack در لحظهٔ توقف

| کارت | وضعیت |
|---|---|
| ۱ | ✅ `c2f7e4e4` — audit تمیز |
| ۲ | ⬜ نوشته‌نشده |
| **۳** | ⏸ **نیمه‌کاره، uncommitted — بالا** |
| ۴–۹ | ⬜ زنجیرهٔ سریِ سخت، مسدود به ۳ |
| ۱۰ | ✅ `faf7ea6b` — audit تمیز |
| ۱۱ | ⬜ بعد از ۵ |
| ۱۲ | ⛔ منتظر تصمیم |
| ۱۳ | ⬜ 🔴 باید قبل از ۸ بیفتد |

## کاری که روی سرور انجام شد و برگشت‌پذیر نیست

**`lvextend` + `resize2fs`** — `/` از ۸۹G به ۱۱۴G، آزاد از ۳۲G به ۵۷G.
آنلاین، بدون داون‌تایم، کانتینرها دست‌نخورده. تنها تغییر پایدار این نشست روی
پروداکشن. هیچ داده‌ای منتقل نشد، هیچ ایمیجی build/deploy نشد، هیچ migration ای
اعمال نشد. **پروداکشن هنوز همان پوستهٔ خالی است.**

دو پارتیشن NTFS ی دیسک ۱TB فقط‌خواندنی mount و بلافاصله unmount شدند — بدون
هیچ نوشتنی.

## تصمیمی که منتظر سعید ماند

کارت ۶ — `MINIO_PUBLIC_ENDPOINT`. پیشنهاد ثبت‌شده: `127.0.0.1:9010:9000` طبق
تصمیم ۵. پیامدش این است که دیدن تصاویر prod نیاز به تونل‌کردن **دو** پورت دارد
(۳۰۱۸ و ۹۰۱۰). سعید هنوز تأیید یا ردش نکرده.

---

# ▶️ ادامه با دامنهٔ محدود — ۱۴۰۵/۰۷/۰۲

**«بیزحمت تصاویر را حداقل به سرور منتقل کن، و دیتابیس را، بقیه کارها را ریموت میشه انجام داد».**

منطقش درست است: انتقال ۲۴ گیگ تنها چیزی است که واقعاً به حضور روی شبکهٔ محلی نیاز
دارد (۴۱ MB/s روی LAN در برابر تونلی که امروز اصلاً بالا نیست). دیپلوی کد،
پیکربندی، و راستی‌آزمایی همگی از راه تونل انجام‌شدنی‌اند.

## مسیر فعال امروز: ۴ → ۷ → ۱۳ → ۸

| کارت | چرا در مسیر امروز هست یا نیست |
|---|---|
| **۴** | تنها نقطهٔ بازگشت کارت ۷. اجباری |
| ~~۵~~ | دیپلوی کد — **ریموت‌شدنی**، امروز نه |
| ~~۶~~ | `MINIO_PUBLIC_ENDPOINT` فقط روی *دیده‌شدن* تصویر اثر دارد نه روی *بودنش* — **ریموت‌شدنی** |
| **۷** | دیتابیس. اجباری |
| **۱۳** | 🔴 پیش‌شرط سخت کارت ۸ — بدون آن `/` سه شب بعد پر می‌شود |
| **۸** | ۲۴ گیگ تصویر. دلیل اصلی این پنجره |
| ~~۹~~ | راستی‌آزمایی — **ریموت‌شدنی** |
| ~~۱۱، ۱۲~~ | **ریموت‌شدنی** |

### چرا کارت ۷ به کارت‌های ۳ و ۵ وابسته نیست (بررسی شد، نه فرض)

کارت ۷ یک `pg_restore` کامل است، نه `--data-only`. dump خودش اسکیما **و**
`_prisma_migrations` را حمل می‌کند. پس هر شش migration به‌صورت «اعمال‌شده» وارد
prod می‌شوند، بدون اینکه ایمیج بیات ۲۰۲۶-۰۸-۳۱ نقشی داشته باشد. `migrate deploy`
در بوت بعدی no-op می‌شود. یعنی **داده می‌تواند قبل از کد برود** — که دقیقاً چیزی
است که امروز لازم داریم.

کارت ۳ هم چون فقط مخزنی است و هیچ تماسی با سرور ندارد، **موازی** با این زنجیره
اجرا می‌شود؛ هم‌پوشانی مسیر ندارند.

> ⚠️ دو چیزی که امروز عمداً انجام **نمی‌شوند** و نشست ریموت بعدی باید بداند:
> پروداکشن بعد از کارت ۷ و ۸ **داده دارد ولی کد بیات**. یعنی جدول `users` از راه
> dump می‌آید ولی ایمیجی که سرو می‌کند هنوز کد auth را ندارد — **ورود کار نخواهد
> کرد تا کارت ۵**. این وضعیت موقت و مورد انتظار است، نه باگ.
> و تصاویر تا کارت ۶ در مرورگر لود نمی‌شوند (presigned URL روی `minio:9000`).

---

## کارت ۴ — نتیجه ✅ `2c75674f`

`card-audit.sh` تمیز. علاوه بر گزارش کارگر، **مدیر مستقل روی سرور راستی‌آزمایی کرد**
(چون کل امنیت کارت ۷ به این یک کارت بند است):

```
kalapix_db-pre-1405-07-02.dump   64,729 بایت
  → pg_restore --list: Format CUSTOM · TOC Entries 179 · Dump Version 1.16-0 · خواندنی ✅
atlas/kalapix:pre-1405-07-02          2026-08-31 14:13:29 UTC
atlas/kalapix-api:pre-1405-07-02      2026-08-31 13:59:00 UTC
atlas/kalapix-worker:pre-1405-07-02   2026-08-31 16:04:52 UTC
.env.production.bak-1405-07-02        7,250 بایت
```

یعنی نقطهٔ بازگشت **واقعاً قابل‌بازگشت است**، نه فقط یک فایل با نام درست —
dump با `pg_restore --list` باز شد، نه صرفاً `ls` شد.

**دو انحراف مفید کارگر:**
1. دستور `pg_restore --clean --if-exists` ی بازگردانی را هم در سند نوشت، با این
   استدلال که این سند *همان* نقطهٔ بازگشت کارت ۷ است و نباید زیر فشار از نو
   بازسازی شود. درست.
2. هشدار داد که dump ی این کارت فقط وضعیت خالی prod را دارد، پس کارت ۷ باید
   dump تازه از dev هم بگیرد. در پرامپت کارت ۷ منتقل شد، به‌همراه ترتیب اجباری:
   **اول dump ی dev را بگیر و با `pg_restore --list` سالم بودنش را تأیید کن،
   بعد روی prod چیزی drop کن** — وگرنه بین دو حالت خالی گیر می‌کنی.

هیچ مقداری از `.env.production` در سند ننشست (فقط نام کلیدها) — با grep تأیید شد.

---

## کارت ۷ — ✅ انجام شد. **پروداکشن برای اولین بار داده دارد.**

راستی‌آزمایی **مستقل مدیر** روی سرور (نه گزارش کارگر):

| سنجه | قبل (امروز صبح) | **بعد** |
|---|---|---|
| `kalapix_db` | ۹۰۰۶ kB | **۱۲۰ MB** |
| `products` | ۰ | **۴۱٬۵۰۴** |
| `images` | ۰ | **۵۷٬۱۵۸** |
| `store_products` | ۰ | **۲۸٬۲۷۲** |
| `sites` | ۰ | **۱** |
| `_prisma_migrations` | ۴ | **۶** |
| جدول `users` | وجود نداشت | **هست** |
| جدول `source_domains` | وجود نداشت | **هست** |
| `/health` | — | **۲۰۰** |
| دیسک `/` | ۵۷G آزاد | ۵۷G آزاد (۴۸٪) |

هر شش migration ثبت شده‌اند، شامل `20260903230730_add_user_auth` و
`20260918022246_add_source_domains` — همان دو تایی که یک ماه غایب بودند.

**دنبالهٔ rename به‌جای drop — انحرافی که مدیر دستور داد و جواب داد.** کارگر
قبلی همین کارت وسط کار با rate-limit مرد؛ اگر آن مرگ در پنجرهٔ بین
`DROP DATABASE` و پایان `pg_restore` اتفاق افتاده بود، prod هیچ دیتابیسی نداشت.
دنبالهٔ اجراشده:

1. `pg_dump -Fc` تازه از dev → ۱۱ MB، ۱۹۴ ورودی TOC، با `pg_restore --list` **قبل از انتقال** تأیید شد
2. `rsync` به prod، و **دوباره** با باینری خود prod تأیید شد — تا اینجا prod دست‌نخورده
3. `CREATE DATABASE kalapix_db_new` و restore داخل آن
4. شمارش سطرها **روی `kalapix_db_new`** تأیید شد — هنوز هیچ‌چیز زنده‌ای لمس نشده
5. تازه حالا: خواباندن سه کانتینر، دو `ALTER DATABASE ... RENAME`، بالا آوردن
6. `kalapix_db_old` (پوستهٔ خالی ۹ مگابایتی) **نگه داشته شد**

پنجرهٔ خطر از چند دقیقه به چند ثانیه رسید، و rollback حالا یک rename است نه یک restore.

> **`kalapix_db_old` را حذف نکنید** تا وقتی کارت ۵ و ۹ (ریموت) سبز شوند. ۹ مگابایت
> است و ارزان‌ترین بیمهٔ این مهاجرت.

**دو چیزی که الان روی prod درست به نظر نمی‌رسند و باگ نیستند:**
- **ورود کار نمی‌کند** — جدول `users` آمد ولی ایمیج در حال اجرا مال ۲۰۲۶-۰۸-۳۱ است
  و کد auth ندارد. لاگ بوت `4 migrations found in prisma/migrations` می‌گوید
  (همان نسخهٔ بیات کارت ۳) ولی `No pending migrations to apply` — چون dump
  هر شش سطر را با خودش آورد. **رفع: کارت ۵، از راه تونل.**
- **تصاویر در مرورگر لود نمی‌شوند** — presigned URL روی `minio:9000`. **رفع: کارت ۶.**

---

## کارت ۳ — ✅ `be11933b` (بعد از دو بار مردن وسط کار)

`card-audit.sh` تمیز (هر ۹ فایل داخل مالکیت). **راستی‌آزمایی مستقل مدیر:**

```
diff <(ls packages/core/.../migrations) <(ls services/kalapix-api/prisma/migrations)   → یکسان ✓
diff <(ls packages/core/.../migrations) <(ls services/kalapix-worker/prisma/migrations) → یکسان ✓

generator output:
  packages/core/database/prisma/kalapix  → ../../../../../node_modules/@prisma/kalapix-client
  services/kalapix-api/prisma            → ../../../node_modules/@prisma/kalapix-client
  services/kalapix-worker/prisma         → ../../../node_modules/@prisma/kalapix-client
```

**تلهٔ کارت رد شد:** مسیر `output` در نسخه‌های `services/` سه‌سطحی مانده و
پنج‌سطحیِ core روی آن کپی **نشده** — یعنی تولید کلاینت نمی‌شکند. این دقیقاً
همان چیزی بود که یک کپی verbatim خرابش می‌کرد.

**یافتهٔ کارگر که ارزش ثبت دارد:** از این دو مسیر، آنکه واقعاً زنده بود
`services/kalapix-worker/prisma/schema.prisma` است (کلاینت مشترک از آن تولید
می‌شود). `services/kalapix-worker/prisma/migrations/` در پروداکشن بی‌اثر است چون
worker با `SKIP_MIGRATIONS: "true"` بالا می‌آید و هرگز `migrate deploy` نمی‌زند —
با این حال طبق کارت sync شد تا تله دوباره سر بلند نکند.

> **این کارت دو بار به کامیت نرسید** (یک‌بار توقف دستی، یک‌بار rate-limit) و هر بار
> کار تمام‌شده‌اش uncommitted روی یک چک‌اوت مشترک ماند. درس برای retro: کارتی که
> تست پذیرشش گران است، باید **اول تست بعد کامیت** را در پرامپت صریح داشته باشد —
> نشست سوم همین را گفت و همان بار کامیت شد.

---

## کارت ۱۳ — ✅ `80ed5462`. مدیر کل اسکریپت سرور را خواند، نه فقط گزارش را.

`card-audit.sh` تمیز. اسکریپت `/www/backup/scripts/backup-daily.sh` روی سرور
کامل خوانده شد. ساختار نهایی درست است:

- `set -uo pipefail` (بدون `-e`) + بررسی صریح exit هر قدم با پرچم `$FAILED`
- هر سه dump (`etebar_db`, **`kalapix_db`**, `globals`) جدا چک می‌شوند
- **هر دو `find ... -delete` ی retention همیشه اجرا می‌شوند** — این همان باگی بود
  که کارت پیدا کرد: `tar` که با «no space left» می‌شکست، اجرا را قبل از
  پاک‌سازی قطع می‌کرد، پس اسکریپت خودش را تمیز نمی‌کرد و گیر می‌ماند
- `--exclude=./kalapix-images` با `./` ی ابتدایی — درست است، چون
  `tar -C "$MINIO_SRC" .` ورودی‌ها را با همین پیشوند نام‌گذاری می‌کند
- `exit "$FAILED"` — پس cron همچنان خطا را می‌بیند
- `backup-daily.sh.bak-1405-07-02` قبل از ویرایش ساخته شد ✅

**انحراف کارگر از «دو خطِ» کارت، موجه بود:** برداشتن `set -e` و افزودن بررسی
per-step بزرگ‌تر از دیف پیشنهادی کارت است، ولی دقیقاً همان ریسکی را می‌بندد که
خود کارت نام برده بود. رفتار جدید: «هر چه می‌تواند dump می‌کند، همیشه پاک‌سازی
می‌کند، و non-zero برمی‌گردد تا در لاگ دیده شود.»

### ریسک باقی‌مانده که این کارت نبست — برای بعد، نه مسدودکننده

با برداشته‌شدن `set -e`، اگر یک `pg_dump` شکست بخورد، redirect ی
`> "$DB_BACKUP_DIR/..._${DATE}.dump"` **همچنان یک فایل صفر‌بایتی یا ناقص
می‌سازد**. شکست در لاگ دیده می‌شود، ولی فایل تا ۱۴ روز می‌ماند و از بیرون شبیه
یک بکاپ سالم است. رفع درستش: بعد از هر dump اندازه/سلامت را چک کن و فایل ناقص
را پاک کن (یا اول به فایل موقت بنویس و بعد از موفقیت rename کن). **این الگو
ربطی به کالاپیکس ندارد و به همان کار بکاپ `bazaar_db`/`aip_db` تعلق دارد.**

---

# ✅ کارت ۸ — ۲۴ گیگ منتقل شد. **کاری که به شبکهٔ محلی نیاز داشت تمام است.**

راستی‌آزمایی **مستقل مدیر** روی سرور:

```
باکت‌های MinIO ی prod:  aip-assets · invoices · kalapix-images · personnel
mc du p/kalapix-images →  22GiB   76615 objects     ← دقیقاً برابر مبدأ dev
باکت‌های دیگر دست‌نخورده: invoices 11 · personnel 9 · aip-assets 0
دیسک /:  ۱۱۴G، ۳۴G آزاد، ۷۰٪       (قبل: ۵۷G آزاد، ۴۸٪)
کانتینرها: هر سه Up و healthy
kalapix_db: products=41504 · images=57158  ← دست‌نخورده
```

**انتقال:** `rsync` مستقیم روی والیوم، ۱۵۲٬۹۴۹ فایل / ۲۴٬۰۷۸٬۱۹۹٬۸۴۷ بایت،
**۴۰.۸ MB/s در ۹ دقیقه و ۲۲ ثانیه**. پاس دوم `xfr#0` داد — یعنی پاس اول واقعاً
کامل بود (شامل جفت‌های `xl.meta`+`part.1` هر آبجکت). باکت با `mc mb` ساخته شد
نه `mkdir`، تا MinIO خودش آن را به‌رسمیت بشناسد.

> عدد ۴۰.۸ MB/s تخمین ۴۱ MB/s معمار را تأیید کرد. یادداشت ۶ MB/s در
> `ONPREM_REMOTE_BUILD.md` برای این مسیر حدود **۷ برابر** بیات است.

## 🔴 مهم‌ترین چیزی که این کارت ثابت کرد: `--exclude` واقعاً کار می‌کند

کارت ۱۳ وقتی تست شد که باکت **وجود نداشت** — یعنی `--exclude=./kalapix-images`
عملاً روی هیچ تست شده بود. این کارت (به دستور مدیر) اسکریپت بکاپ را **با باکت
واقعاً پر** یک بار دستی اجرا کرد:

```
minio_20260924_114539.tar.gz  →  14.6 MB   (نه ۲۲ گیگ)
tar tzf ... | grep -c '^\./kalapix-images'  →  0
kalapix_db_20260924_114539.dump  →  10.5 MB، غیرصفر
```

**یعنی خطر «شب سوم دیسک پر می‌شود و `etebar` می‌خوابد» واقعاً بسته شد**، نه
فرض شد. فایل‌های این اجرای دستی پاک شدند؛ فایل‌های واقعی cron دست‌نخورده.

## زباله‌ای که کارگر گزارش داد و مدیر عمداً پاک نکرد

`/www/backup/atlas/db/etebar_db_20260924_112821.dump` — از اجرای دستی کارگر
کارت ۱۳ جا مانده (آن کارگر سه فایل را پاک کرد ولی این یکی را جا انداخت).
**عمداً پاک نشد:** یک dump سالم از دیتابیس زندهٔ `etebar` است، ضرری ندارد، و
خودش با retention ی ۱۴ روزه می‌رود. پاک‌کردن بی‌دلیل فایل بکاپ ارزشش را ندارد.

---

# 📍 وضعیت پروداکشن کالاپیکس — ۱۴۰۵/۰۷/۰۲، پایان پنجرهٔ محلی

| | ۰۶/۲۶ و امروز صبح | **الان** |
|---|---|---|
| `kalapix_db` | ۹ MB، همه‌چیز صفر | **۱۲۰ MB · ۴۱٬۵۰۴ محصول · ۵۷٬۱۵۸ تصویر** |
| migrationها | ۴ | **۶** (`add_user_auth` + `add_source_domains`) |
| باکت `kalapix-images` | **وجود نداشت** | **۲۲GiB · ۷۶٬۶۱۵ آبجکت** |
| دیسک `/` | ۸۹G، ۳۲G آزاد | **۱۱۴G، ۳۴G آزاد** |
| بکاپ شبانه | `kalapix_db` نداشت · تصاویر را می‌بلعید | **دارد · exclude اثبات‌شده** |

**«پروداکشن یک پوستهٔ خالی است» دیگر درست نیست.** این جمله در `ROADMAP.md` و
`DECISIONS_PENDING.md` باید عوض شود — کارت ۲.

## آنچه از راه تونل مانده (هیچ‌کدام به حضور محلی نیاز ندارند)

| کارت | کار | چرا هنوز لازم است |
|---|---|---|
| ۵ | دیپلوی کد | ایمیج هنوز ۲۰۲۶-۰۸-۳۱ است → **ورود کار نمی‌کند** |
| ۶ | `MINIO_PUBLIC_ENDPOINT` | → **تصاویر در مرورگر لود نمی‌شوند** |
| ۹ | چرخهٔ راستی‌آزمایی کامل | تنها کارتی که کل صحت pack رویش بند است |
| ۱۱ | ایمیج worker | غیرمسدودکننده |
| ۱۲ | حذف ریشه‌ای نسخهٔ دوم اسکیما | منتظر تصمیم (فایل با ai-print-api مشترک) |

> ⚠️ **`kalapix_db_old` را تا سبز شدن ۵ و ۹ حذف نکنید.**

---

# 🔌 ۱۴۰۵/۰۷/۰۵ (2026-09-27) — دسترسی به سرور قطع است. این حالا مسدودکنندهٔ اصلی است.

سه روز از انتقال گذشته. هر دو مسیر SSH امتحان شد، **هیچ‌کدام جواب نمی‌دهد**:

```
ssh tavonigas-local  (192.168.100.70:2082) → Connection timed out   ← دیگر روی LAN تعاونی نیستیم
ssh tavonigas-remote (10.0.1.1:2082)       → Connection timed out   ← تونل وایرگارد همچنان پایین
```

## چیزی که در نتیجه راستی‌آزمایی **نشده** و مهم‌ترین کار نشست بعدی است

کارت ۱۳ پیش‌بینی کرده بود که بدون `--exclude`، **شب سوم** دیسک پر می‌شود. از
انتقال (۰۷/۰۲) سه شب گذشته، یعنی بکاپ شبانه **سه بار اجرا شده** — و هیچ‌کس
نتیجه‌اش را ندیده.

اجرای دستی کارت ۸ نشان داد exclude کار می‌کند (تاربال ۱۴.۶MB، صفر ورودی
`kalapix-images`). ولی آن یک اجرای **دستی** بود؛ اجرای واقعی cron ساعت ۳:۳۰ با
`flock` و کاربر root هرگز با باکت پر دیده نشده.

**اولین کار نشست بعدی، به‌محض وصل‌شدن دسترسی:**

```bash
ssh <tavonigas> 'df -h /; \
  sudo ls -lh /www/backup/atlas/minio/ | tail -6; \
  sudo ls -lh /www/backup/atlas/db/ | tail -8; \
  sudo du -sh /www/backup/atlas/*; \
  sudo tail -40 /www/backup/scripts/backup-daily.log'
```

انتظار سالم: هر `minio_*.tar.gz` حدود ۱۵ مگابایت، سه `kalapix_db_*.dump` تازه
(هر کدام ≈۱۰.۵MB)، دیسک حدود ۳۴G آزاد / ۷۰٪.
**علامت خطر:** تاربال چندگیگابایتی، یا دیسک زیر ۱۰G، یا `== done with errors ==`
در لاگ.

> اگر دیسک پر شده باشد، `etebar` (فروشگاه زنده) هم قربانی است، نه فقط کالاپیکس.
> این را قبل از هر کارت دیگری چک کنید.

## تونل، از یادداشت جانبی به مسدودکنندهٔ اصلی ارتقا پیدا کرد

در ۰۷/۰۲ نوشتم «`tavonigas-remote` امروز جواب نمی‌دهد» به‌عنوان یک نکتهٔ جانبی،
چون آن روز روی LAN بودیم و `tavonigas-local` کار می‌کرد. حالا که از LAN خارج
شده‌ایم، **همان نکتهٔ جانبی تنها راه دسترسی بود و وجود ندارد.**

کارت‌های ۵، ۶، ۹ و ۱۱ همه «ریموت‌شدنی» علامت خورده‌اند — و این درست است — ولی
**هیچ‌کدام بدون تونل قابل‌اجرا نیستند.** پس ترتیب واقعی نشست بعدی:

| # | کار | چرا |
|---|---|---|
| ۰ | **تونل وایرگارد `tavonigas-srv` را برگردان** | پیش‌شرط همه‌چیز. خارج از دامنهٔ کالاپیکس |
| ۱ | **چک دیسک/بکاپ بالا** | ممکن است فوریتِ واقعی باشد |
| ۲ | کارت ۵ — دیپلوی کد | تا آن نشود ورود کار نمی‌کند |
| ۳ | کارت ۶ — `MINIO_PUBLIC_ENDPOINT` | تا آن نشود تصاویر لود نمی‌شوند |
| ۴ | کارت ۹ — راستی‌آزمایی کامل، با `impl-verify` مستقل | تنها کارتی که صحت کل pack رویش بند است |
| ۵ | کارت ۲ — راست‌گو کردن روادمپ | الان در جهت **مخالف** غلط است |

## روادمپ حالا در جهت مخالف غلط است

`ROADMAP.md` و `DECISIONS_PENDING.md` هر دو می‌گویند «پروداکشن خالی و بیات است».
بخش داده‌اش **دیگر درست نیست**: ۴۱٬۵۰۴ محصول، ۵۷٬۱۵۸ تصویر، ۲۲GiB باکت، ۶
migration. بخش **کد**ش هنوز درست است (ایمیج ۲۰۲۶-۰۸-۳۱). کارت ۲ باید این تفکیک
را دقیق بنویسد، نه اینکه کل بنر را پاک کند.

**تصمیم باز که هنوز جواب نگرفته:** کارت ۶ — `127.0.0.1:9010` (طبق تصمیم ۵،
نیازمند تونل‌کردن دو پورت) یا vhost ی nginx. سعید هیچ‌کدام را تأیید یا رد نکرد.
