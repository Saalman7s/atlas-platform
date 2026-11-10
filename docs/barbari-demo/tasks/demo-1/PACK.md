# barbari-demo / demo-1 — سامانه مدیریت بارنامه، دموی زنده (BRB-M1)

spec (بیرون مخزن، **دست‌نخورده**) — `SPEC_DIR` = `~/projects/aatilis_ops/اسناد`:
`$SPEC_DIR/حقوقی/قراردادها/برنامه نویسی/باربری/پیوست شماره ۱ — دامنه کار و برنامه زمان‌بندی.md`
بند ۱ تعاریف · بند ۲ (۱۳ امکان) · ۲-۱ (ساخته ولی خاموش) · ۳-۱ (معیار دمو) ·
`.../پیشنهاد فنی و مالی — سامانه مدیریت بارنامه.md` بند ۱۲ · `$SPEC_DIR/بازاریابی/باربری/پرونده-باربری.md` §۲–۴

قالب و قواعد: `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` §۳ و §۴ · UI: `docs/core/AGENT_TEMPLATE.md` (قانون ۰ تا ۱۴، الزامی)
commit prefix: `feat(barname):` مگر کارت چیز دیگری بگوید · parallel sessions: ≤۴ در هر موج

> **وضعیت این سند:** تصمیم‌ها و فهرست کارت در اجرای **مرحله‌ی ۱**، متن کارت‌ها در اجرای ۲ (۰۱–۰۶) و
> اجرای ۳ (۰۷–۱۷). **۱۷ کارت:** کارت ۱۶ ی قبلی در اجرای ۳ به دو کارت شکست — صف آفلاین «واقعاً کارکرده»
> (۱۶) در یک کارت جا نمی‌شد؛ manifest/نشانگر به کارت ۱۷ رفت و موج ۵ ساخته شد. `public/**` ی کارت ۱ به
> `public/{fonts,media}/**` باریک شد (sw.js ← ۱۶، icons ← ۱۷) و گارد `isLocked` در `lib/auth.ts` مالک گرفت (۱۱).

---

## ۱. تصمیم‌ها — خلاصه (متن کامل و شواهد: [`DECISIONS.md`](./DECISIONS.md))

| | تصمیم |
|---|---|
| ت۱ | اپ محصولی تازه **`apps/barname`**، چندمستأجری از روز اول؛ این باربری **tenant یکم** (`Carrier`)، نه یک اپ |
| ت۲ | سند زیر **`docs/barbari-demo/`** (برابر slug دفتر و کد BRB)؛ دایرکتوری اپ `apps/barname` — نامتقارنی عمدی |
| ت۳ | داده‌ی دمو declarative در **`demos/barbari/`**، loader `prisma/barname/seed-demo.ts` **بی هیچ رشته‌ی مخصوص مشتری** (آماده‌ی دموساز) |
| ت۴ | به core فقط **`SignaturePad`** (`packages/core/ui`)؛ صندوق پیامک، پیگیری عمومی، PWA/صف، فرمول تسویه در اپ |
| ت۵ | مرجع اسکلت **`apps/etebar`** (تازه‌ترین، بیشترین مصرف core)؛ auth کمینه `apps/payroll`؛ تم مشترک `@atlas/ui` + `packages/core/ui/styles` — §۲ |
| ت۶ | سرویس dev `barname` (کپی بلوک `etebar`، `docker-compose.dev.yml:33-85`)، پورت **۳۰۱۷** (آزاد، سنجیده). `barname_db` + `BARNAME_DATABASE_URL` + `pnpm install` میزبان **هیچ‌کدام نیست و لازم است** |
| ت۷ | آدرس بیرونی **نه** (زیرساختش در مخزن نیست)؛ دمو روی `http://192.168.2.11:3017` (الگوی smart-org). prod/registry دست‌نخورده |
| ت۸ | پول **ریال** (`Int`)، تاریخ جلالی در نمایش؛ مدل داده و وضعیت‌ها در `DECISIONS.md` §ت۸ |
| ت۹ | نگاشت نقش → صفحه در `DECISIONS.md` §ت۹ (۴ نقش + صفحه‌ی عمومی `/track/[number]`) |
| ت۱۰ | اثر بیرونی خاموش: `@atlas/sms` با `devMode` + صندوق ساختگی در پنل؛ امضا «تصویری، نه الکترونیکی»؛ تسویه «نمونه» |

## ۲. الگوهای انتخابی (بخش → اپ/مسیر مرجع) — همه `ls` شده

| بخش | مرجع دقیق (موجود) |
|---|---|
| اسکلت اپ (package.json / next.config / tsconfig) | `apps/etebar/{package.json,next.config.ts,tsconfig.json}` |
| root layout (RTL + `lang="fa"` + فونت) | `apps/etebar/app/layout.tsx` (خط ۱۷: `<html lang="fa" dir="rtl" …>`) + `apps/etebar/app/globals.css` |
| providers (i18n + session + settings) | `apps/etebar/app/providers.tsx` · `apps/etebar/i18n/config.ts` |
| تنظیمات layout مترونیک | `apps/etebar/config/settings.config.ts` |
| پوسته‌ی داشبورد (sidebar+header+content) | `apps/etebar/components/layouts/dashboard-layout.tsx` + `components/layouts/{sidebar,header}/**` |
| منو | `apps/etebar/config/menu.ts` |
| گیت احراز داشبورد | `apps/etebar/app/dashboard/layout.tsx` (`getServerSession`؛ منطق مخصوص اعتبار **کپی نشود**) |
| auth کمینه با core | `apps/payroll/lib/auth.ts` (۶ خط، `createAuthOptions({db})`) · middleware: `apps/payroll/middleware.ts` |
| صفحه‌ی ورود | `apps/etebar/app/(auth)/login/{page.tsx,actions.ts}` |
| جدول با فیلتر/صفحه‌بندی سمت سرور | `apps/etebar/app/dashboard/suppliers/{page.tsx,_components/suppliers-{table,filters}.tsx}` |
| فرم ایجاد/ویرایش (zod + rhf) | `apps/etebar/app/dashboard/suppliers/{_components/supplier-form.tsx,new/page.tsx}` |
| دیالوگ | `apps/etebar/app/dashboard/contracts/_components/contracts-table.tsx` |
| داشبورد KPI (کارت آمار/چارت) | `apps/etebar/app/dashboard/overview/{page.tsx,_components/**}` |
| صفحه‌ی چاپ A5 | `apps/etebar/app/dashboard/introductions/[id]/print/page.tsx` + `@atlas/print` |
| خروجی xlsx | `apps/bazaar/app/api/accounting/reports/[key]/export/route.ts` (مصرف `@atlas/export` → `xlsx-writer`) |
| صفحه‌ی عمومی بی ورود | `apps/aatilis-panel/app/(public)/**` |
| سابقه‌ی تغییرات | `packages/core/database/prisma/etebar/schema.prisma:950` (`model ActivityLog`) + `apps/etebar/app/dashboard/logs/page.tsx` |
| افزودن tenant | `packages/core/database/prisma/bazaar/add-tenant.ts` |
| seed دمو | `packages/core/database/prisma/{smart-org,vakil-yar}/seed-demo.ts` + `prisma.config.etebar.ts` |
| بلوک سرویس dev | `docker-compose.dev.yml` خط ۳۳–۸۵ (`etebar`) |
| ایمیج dev | `docker/dev/Dockerfile` (بی تغییر، فقط `APP_NAME`) — فایل تازه نساز |
| مرجع هر اختلاف UI | `vendor/metronic/metronic-tailwind-react-{demos,concepts,starter-kit}` |

## ۳. بسته‌های مشترک مصرف‌شده (نوشتن از صفر ممنوع)

| بسته | چه چیزی از آن مصرف می‌شود | کجا |
|---|---|---|
| `@atlas/ui` | `Container Toolbar DataGrid Dialog Sheet AlertDialog Tabs Badge Button Card Input Select KeenIcon SettingsProvider useSettings` + `common/province-city-select.tsx` + تم مشترک | همه‌ی UI |
| `@atlas/auth` | `createAuthOptions`, `rbac`, `current-user` | ۵ |
| `@atlas/database` | کلاینت Prisma و الگوی `lib/db.ts` | ۱، ۲ |
| `@atlas/persian-date` | `toJalali toJalaliDateTime formatJalali JalaliDatePicker` | همه |
| `@atlas/sms` | `createSMSProvider`, `devMode` (بی ارسال واقعی) | ۶، ۱۲ |
| `@atlas/export` | `xlsx-writer` (اکسل ماهانه) | ۱۰ |
| `@atlas/print` | `print-document`, `print-button`, `number-to-persian-words` | ۷ |
| `@atlas/s3` | آپلود امضا/عکس بار/عکس کسری در MinIO | ۶، ۹ |
| `@atlas/excel-import` | `importer`, `analyzer`, `normalize-persian` (ورود اکسل، فلگ خاموش) | ۱۵ |
| `@atlas/persian-text` | نرمال‌سازی فارسی/اعداد در جست‌وجو | ۸ |
| `@atlas/entitlements` | فلگ پلن (اعزام/اکسل خاموش) — **اول بسنج**؛ زورکی شد: `config/features.ts` | ۶، ۱۵ |

---

## ۴. جدول مالکیت و وضعیت

مالکیت‌ها انحصاری‌اند. `apps/barname/lib/**` بین کارت ۱ و ۶ **با نام فایل** تقسیم شده، نه با glob مبهم.

| # | عنوان | agent | چرا این agent | موج | وابسته به | paths | status | commit |
|---|---|---|---|---|---|---|---|---|
| [۱](./cards/01.md) | App skeleton + dev service + DB + env + i18n | impl-build | Compose، DB تازه، workspace — اشتباهش گران برمی‌گردد | ۱ | — | `apps/barname/{package.json,next.config.ts,tsconfig.json,postcss.config.mjs,tailwind.config.ts,eslint.config.js,globals.d.ts,app/layout.tsx,app/globals.css,app/providers.tsx,app/page.tsx,lib/db.ts,lib/utils.ts,config/settings.config.ts,providers/**,styles/**,i18n/**,public/{fonts,media}/**}` · `docker-compose.dev.yml` · `docker/postgres/init-databases.sh` · `.env.development.example` | ⬜ | |
| [۲](./cards/02.md) | Prisma schema + config + migration + base seed | impl-build | اسکیما و migration | ۱ | — | `packages/core/database/prisma/barname/{schema.prisma,migrations/**,seed.ts}` · `packages/core/database/prisma.config.barname.ts` · `packages/core/database/package.json` | ⬜ | |
| [۳](./cards/03.md) | Demo spec (declarative) + generic seed loader | impl-build | مولد چند‌هزار ردیف واقع‌نما + قاعده‌ی «کد بی نام مشتری» | ۱ | ۲ | `demos/barbari/**` · `packages/core/database/prisma/barname/seed-demo.ts` | ⬜ | |
| [۴](./cards/04.md) | `SignaturePad` در `@atlas/ui` | impl-build | کامپوننت مشترک core با canvas/touch و قانون ۱۳ | ۱ | — | `packages/core/ui/components/ui/signature-pad.tsx` · یک خط export در `packages/core/ui/index.ts` | ⬜ | |
| [۵](./cards/05.md) | Auth + login page + dashboard shell + sidebar menu | impl-metronic | کپی layout/منو/ورود = انباشت قضاوت ریز (تلهٔ فاز ۱۶) | ۲ | ۱، ۲ | `apps/barname/{lib/auth.ts,config/menu.ts,middleware.ts}` · `apps/barname/app/(auth)/**` · `apps/barname/app/api/auth/**` · `apps/barname/app/dashboard/layout.tsx` · `apps/barname/components/**` | ⬜ | |
| [۶](./cards/06.md) | Server helpers: tenant, rbac, activity-log, sms+outbox, upload, numbering, settlement, flags | impl-build | شماره‌ی پیشوند-شعبه و تسویه منطق واقعی‌اند؛ یک مالک ⇒ موج ۳ بی تصادم | ۲ | ۱، ۲ | `apps/barname/lib/server/**` · `apps/barname/config/features.ts` | ⬜ | |
| [۷](./cards/07.md) | ثبت بارنامه (متصدی مبدأ) + چاپ A5 | impl-build | شماره‌گذاری یکتا + چاپ؛ هم API و هم فرم | ۳ | ۵، ۶ | `apps/barname/app/dashboard/issue/**` · `apps/barname/app/api/waybills/**` | ⬜ | |
| [۸](./cards/08.md) | دفتر مرکزی: جست‌وجو/فیلتر + جزئیات (تحویل‌گیرنده و امضا) | impl-metronic | DataGrid سمت‌سرور + صفحه‌ی جزئیات تب‌دار، کپی وفادار | ۳ | ۵، ۶ | `apps/barname/app/dashboard/waybills/**` | ⬜ | |
| [۹](./cards/09.md) | نماینده: فهرست توزیع امروز + ثبت تحویل (امضا/عکس) + کسری و مفقودی | impl-build | آپلود چندفایلی، فهرست فقط‌خواندنی، نمای تبلت | ۳ | ۴، ۵، ۶ | `apps/barname/app/dashboard/distribution/**` · `apps/barname/app/api/{deliveries,discrepancies}/**` | ⬜ | |
| [۱۰](./cards/10.md) | گزارش‌ها: تفکیک ماهانه‌ی شهرها + اکسل + تسویه‌ی نمایندگی («نمونه») | impl-build | جمع‌های پولی و گروه‌بندی ماهانه | ۳ | ۵، ۶ | `apps/barname/app/dashboard/reports/**` · `apps/barname/app/api/reports/**` | ⬜ | |
| [۱۱](./cards/11.md) | مدیریت: شهر، شعبه/نمایندگی، کاربر و نقش، تعرفه، قفل کاربر | impl-feature | CRUD متعارف با الگوی موجود `suppliers` | ۳ | ۵، ۶ | `apps/barname/app/dashboard/admin/**` · `apps/barname/app/api/admin/**` · `apps/barname/lib/auth.ts` (**فقط** گارد `isLocked`؛ کارت ۵ در موج ۲ تمام شده ⇒ نویسنده‌ی هم‌زمان ندارد) | ⬜ | |
| [۱۲](./cards/12.md) | صندوق پیامک ساختگی + صفحه‌ی پیگیری عمومی | impl-feature | لیست + یک صفحه‌ی عمومی، الگو موجود | ۳ | ۵، ۶ | `apps/barname/app/dashboard/sms/**` · `apps/barname/app/track/**` · `apps/barname/app/api/track/**` | ⬜ | |
| [۱۳](./cards/13.md) | سابقه‌ی تغییرات (صفحه + فیلتر) | impl-feature | لیست فیلتردار روی `ActivityLog`، مرجع مستقیم دارد | ۳ | ۵، ۶ | `apps/barname/app/dashboard/logs/**` | ⬜ | |
| [۱۴](./cards/14.md) | داشبورد KPI (کارت آمار + چارت) | impl-metronic | کپی `overview`، قضاوت «کدام داده واقعی، کدام نمونه» | ۴ | ۷–۱۳ | `apps/barname/app/dashboard/overview/**` | ⬜ | |
| [۱۵](./cards/15.md) | امکانات ساخته‌شده ولی خاموش: ثبت اعزام + ورود اکسل | impl-feature | دو صفحه پشت فلگ، بی منطق تازه | ۴ | ۵، ۶ | `apps/barname/app/dashboard/{dispatch,import}/**` · `apps/barname/app/api/{dispatch,import}/**` | ⬜ | |
| [۱۶](./cards/16.md) | صف آفلاین واقعی: service worker + IndexedDB + ارسال پس از وصل‌شدن | impl-build | بی هیچ سابقه در مخزن (نه sw، نه IndexedDB، نه workbox — سنجیده)؛ بی‌تکراری/بی‌گم‌شدنی منطق واقعی است | ۴ | ۷، ۹ | `apps/barname/public/sw.js` · `apps/barname/lib/offline/**` | ⬜ | |
| [۱۷](./cards/17.md) | PWA قابل‌نصب + ثبت sw + نشانگر آفلاین و شمارنده‌ی صف | impl-feature | manifest و یک نشانگر؛ منطقش در کارت ۱۶ است | ۵ | ۱۶ | `apps/barname/app/manifest.ts` · `apps/barname/public/icons/**` · `apps/barname/app/dashboard/template.tsx` · `apps/barname/app/dashboard/_components/offline/**` | ⬜ | |

**موج‌ها:** ۱ = ۴ کارت موازی · ۲ = ۲ کارت موازی · ۳ = ۷ کارت موازی (سقف ۴ در هر نوبت ⇒ ۲ نوبت) · ۴ = ۳ کارت موازی (۱۴، ۱۵، ۱۶) · ۵ = ۱ کارت (۱۷، وابسته به ۱۶).
هر موج ⇒ یک `wave-runner`؛ پایان هر موج یک `impl-tester` با `scripts/ops/flow-check.mjs` روی
`http://localhost:3017` (کارگر جریان زنده نمی‌زند). بیرون از کارت‌ها، کار مدیر:
`docs/barbari-demo/DEMO_SCRIPT.md` (مسیر کلیکی جلسه، به ترتیب ۱۳ امکان بند ۲) در پایان موج ۴.

---

## ۵. ابهام‌ها — هیچ‌کدام مسدودکننده‌ی موج ۱ نیست

| # | ابهام | پیشنهاد |
|---|---|---|
| ا۱ | `dev-ctl` بیرون مخزن است (`/home/saeed/.local/bin/dev-ctl:5`) و پیکربندی میزبان دامنه‌ی CORE است | کارت BRB نشود؛ یک ردیف به نشست CORE تحویل شود: افزودن `[barname]="docker atlas-barname-dev"` + سنجاق `dev-idle-reaper`. تا آن‌وقت `docker compose … up -d barname` کافی است |
| ا۲ | فرمول تسویه‌ی نمایندگی (جای خالی ۳ پیوست) | درصد + مبلغ ثابت قابل‌تنظیم در `SettlementRule`، گزارش با برچسب «نمونه» — همان که بند ۳-۴ اجازه داده |
| ا۳ | قالب چاپ کاغذی (جای خالی ۲) | A5 یک‌برگی از `introductions/[id]/print` با برچسب «نمونه»؛ نمونه‌ی ۴ برگی کارفرما نرسیده |
| ا۴ | حجم «۵۰۰ در روز» تأیید نشده (جای خالی ۱) | seed: ۳ ماه اخیر، ~۲۵۰/روز کاری ⇒ ~۱۶٫۵k ردیف؛ عدد پارامتر `demo.json` است نه کد. سنگین شد: ۳۰ روز کامل + ماه‌های قبل تجمیعی |
| ا۵ | `formatCurrency` در `etebar` دو جا تکرار شده و جایش core است | این فاز کپی app-local؛ ردیف تحویل به CORE (قاعده‌ی ۳ §۱) — نه در این pack |
| ا۶ | `@atlas/entitlements` برای فلگ «ساخته ولی خاموش» کافی است یا نه | کارت ۶ اول می‌سنجد؛ اگر مدل پلنش جور نبود، `config/features.ts` ی ساده و یک خط دلیل در `outcome:` |
| ا۷ | ورود fixture ی دمو (یک کاربر برای هر نقش) | در `demos/barbari/data/users.json` با رمز یکسان dev و مستند در `DEMO_SCRIPT.md`؛ هیچ داده‌ی واقعی کارفرما |

---

## ۶. موج ۶ — core-first (کارت ۲۳–۳۱، **پشت‌سرهم**، یک agent در هر لحظه)

دستور سعید (۱۴۰۵-۰۸-۱۹، از PMO): (۱) mount ی `./demos` از سرویس `barname` برگردد و seed بی آن
اجرا شود — تصمیم [`DECISIONS.md` §ت۱۱](./DECISIONS.md) · (۲) هر چیز قابل‌استفاده‌ی مجدد طبق
`docs/core/AGENT_TEMPLATE.md` قانون ۰ و ۱۴ به core برود، اپ فقط مصرف‌کننده · (۳) با حفظ importها و
tsc سبز. فهرست کامل «به core رفت / ماند / معادل core» در [`DECISIONS.md` §ت۱۲](./DECISIONS.md) —
HANDOFF از همان جدول برمی‌دارد.

🔴 **پایه‌ی سنجش پیش از موج ۶ (سنجیده، ۱۴۰۵-۰۸-۱۹):** `apps/barname` یک خطای tsc **دارد** —
`packages/core/auth/lib/current-user.ts(10,10) TS2352` — و `apps/etebar` tsc **سبز** است. پس
کارت ۲۳ اول اجرا می‌شود، وگرنه `test:` هیچ کارت دیگری قابل‌رسیدن نیست.

**قاعده‌ی موج:** موازی‌سازی ندارد (`wave-runner` نه). هر کارت پس از تأیید کارت قبلی dispatch شود.
`packages/core/ui/index.ts` بین کارت ۲۸، ۲۹ و ۳۰ **append-only مشترک** است (هر کارت فقط خط export
خودش را اضافه می‌کند) — چون اجرا پشت‌سرهم است این تصادم ندارد؛ بقیه‌ی مالکیت‌ها انحصاری‌اند.
`test:` همه‌ی کارت‌ها روی **میزبان**، بی جریان زنده‌ی مرورگر:
`cd apps/barname && ../../node_modules/.bin/tsc --noEmit` ⟶ بی خروجی، **و** همان در `apps/etebar`
(مصرف‌کننده‌ی `@atlas/ui`/`@atlas/auth`/`@atlas/s3`/`@atlas/persian-date` و پایه‌ی سبز).

| # | عنوان | agent | چرا این agent | ترتیب | paths (انحصاری) | status | commit |
|---|---|---|---|---|---|---|---|
| [۲۳](./cards/23.md) | `currentUser` ی generic در `@atlas/auth` + رفع TS2352 | impl-feature | تغییر تایپ با generic و دو مصرف‌کننده‌ی core؛ chore نیست چون امضای پکیج مشترک عوض می‌شود | ۱ (مسدودکننده) | `packages/core/auth/lib/current-user.ts` · `apps/barname/lib/current-user.ts` | ✅ | `e34efad7` |
| [۲۴](./cards/24.md) | بازگرداندن mount ی `demos` + اجرای seed از میزبان (ت۱۱) | impl-build | Compose + مسیر spec + اجرای واقعی seed روی DB | ۲ | `docker-compose.dev.yml` (فقط بلوک `barname`) · `packages/core/database/prisma/barname/seed-demo.ts` · `docs/barbari-demo/RUNBOOK.md` (تازه) | ✅ | `87a52ddd` |
| [۲۵](./cards/25.md) | `Discrepancy.clientUuid String? @unique` + replay بی‌تکرار | impl-build | migration با اسکریپت‌های `packages/core/database` + بی‌تکراری واقعی | ۳ | `packages/core/database/prisma/barname/{schema.prisma,migrations/**}` · `apps/barname/app/api/discrepancies/route.ts` · `apps/barname/app/dashboard/distribution/_components/{discrepancy-schema.ts,discrepancy-sheet.tsx}` | ✅ | `a8cd1511` |
| [۲۶](./cards/26.md) | فرمت ریال/عدد → `@atlas/persian-text` · پنجره‌ی شمسی → `@atlas/persian-date` | impl-feature | انتقال تابع با حفظ import؛ تله‌ی `dist` ی persian-text قضاوت لازم دارد | ۴ | `packages/core/persian-text/src/{format-number.ts,to-persian-digits.ts,index.ts}` · `packages/core/persian-date/src/{jalali-window.ts,index.ts}` · `apps/barname/lib/utils.ts` · `apps/barname/app/dashboard/overview/_components/format-count.ts` · `apps/barname/app/dashboard/overview/_lib/jalali-window.ts` | ✅ | `e70d4021` |
| [۲۷](./cards/27.md) | پکیج تازه‌ی `@atlas/offline` (صف + submit) ← `lib/offline` | impl-build | پکیج تازه‌ی workspace + IndexedDB + `pnpm install`؛ اشتباهش گران برمی‌گردد | ۵ | `packages/core/offline/**` (تازه) · `apps/barname/lib/offline/**` · `apps/barname/package.json` · `apps/barname/next.config.ts` | ✅ | `e94e20ce` |
| [۲۸](./cards/28.md) | `DetailList` + `DetailHero` در `@atlas/ui` | impl-metronic | «کپی وفادار، تصمیم کوچک در هر خط» — تله‌ی فاز ۱۶ | ۶ | `packages/core/ui/components/common/{detail-list.tsx,detail-hero.tsx}` · `packages/core/ui/index.ts` (append) · `apps/barname/app/dashboard/waybills/[id]/_components/{detail-list.tsx,waybill-hero.tsx}` | ✅ | `43532a58` |
| [۲۹](./cards/29.md) | `KpiCard`/`KpiGrid` + `FeatureNotEnabledNotice` + سوییچ `FileUpload` | impl-metronic | tile ی مترونیک با `href`/`sample`؛ هر tile یک قضاوت «کدام بخش دامنه است» | ۷ | `packages/core/ui/components/common/{kpi-card.tsx,feature-not-enabled.tsx}` · `packages/core/ui/index.ts` (append) · `apps/barname/app/dashboard/overview/_components/{stats-grid.tsx,dashboard-kpi-cards.tsx}` · `apps/barname/app/dashboard/{dispatch,import}/page.tsx` · `apps/barname/app/dashboard/import/_components/file-upload-zone.tsx` | ✅ | `2c1064ab` |
| [۳۰](./cards/30.md) | `OfflineIndicator` + دو hook به `@atlas/ui` | impl-feature | کامپوننت props-محور + دو hook بی‌وابستگی؛ منطقش در ۲۷ است | ۸ (بعد از ۲۷) | `packages/core/ui/components/common/offline-indicator.tsx` · `packages/core/ui/hooks/{use-body-class.ts,use-scroll-position.ts}` · `packages/core/ui/index.ts` (append) · `apps/barname/app/dashboard/_components/offline/offline-indicator.tsx` · `apps/barname/app/dashboard/template.tsx` · `apps/barname/components/layouts/hooks/{use-body-class.ts,use-scroll-position.ts}` | ✅ | `3031c91e` |
| [۳۱](./cards/31.md) | helper ی آپلود/presign → `@atlas/s3` | impl-build | پکیج `dist`-محور با build دستی + کلید-محوربودن آپلود | ۹ | `packages/core/s3/src/{upload-helpers.ts,index.ts}` · `apps/barname/lib/server/upload.ts` · `apps/barname/app/dashboard/waybills/[id]/_lib/presign.ts` | ✅ | `a8502f72` |
| [۳۲](./cards/32.md) | flow-check: گام‌های `offline` و `waitForText` + fast-path `enqueueRaw` | impl-build | ابزار ops + تله‌ی TanStack `mutationFn` / IDB | ۱۰ | `scripts/ops/flow-check.mjs` · `packages/core/offline/src/queue-client.ts` | ✅ | `e4addd25` |
| [۳۳](./cards/33.md) | `networkMode:'always'` روی mutation های صف‌پذیر | impl-build | علت واقعی آفلاین: TanStack هرگز `mutationFn` نمی‌زند وقتی آفلاین است | ۱۱ | `apps/barname/app/dashboard/{issue/_components/waybill-form.tsx,distribution/_components/{delivery-sheet,discrepancy-sheet}.tsx}` · `packages/core/offline` | ✅ | `430ed48e` |
| [۳۴](./cards/34.md) | DEMO_SCRIPT + به‌روزرسانی DECISIONS.md §ت۱۲ + PACK status | impl-worker | سند جلسه‌ی دمو + کامل‌کردن جدول core | ۱۲ | `docs/barbari-demo/DEMO_SCRIPT.md` · `docs/barbari-demo/tasks/demo-1/DECISIONS.md` · `docs/barbari-demo/tasks/demo-1/PACK.md` | ✅ | `9d92d56c` |

**ردیف‌های تحویل به CORE (کارت BRB نمی‌شوند):** ۱) `formatCurrency`/`formatRial`/`formatNumber`/
`toPersianDigits` در `etebar`(۴ کپی)، `bazaar`، `smart-org`(۳)، `mizban`، `payroll`(۴)، `kalapix`،
`ai-print` ⇒ سوییچ به `@atlas/persian-text` در نوبت خود آن اپ‌ها (این موج هیچ اپ دیگری را دست
نمی‌زند). ۲) `apps/*/styles/metronic/**` عیناً در ۶ اپ تکرار است. ۳) `apps/*/components/layouts/**`
(پوسته‌ی داشبورد) در ۶ اپ محلی است. ۴) `UserHero` ی core پس از کارت ۲۸ می‌تواند روی `DetailHero`
بازنویسی شود. ۵) `dev-ctl` (ا۱).
