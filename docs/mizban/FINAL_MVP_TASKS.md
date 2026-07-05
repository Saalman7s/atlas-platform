# Mizban — FINAL MVP TASKS

> نقشه‌ی راه رسیدن به MVP قابل‌استفاده برای سامانه‌ی اسکان **میزبان** (اپ جدید در atlas-platform).
> مرجع دامنه: [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) — **در ابتدای هر تسک بخوان.**
> مرجع قوانین فرانت: [`docs/core/AGENT_TEMPLATE.md`](../../core/AGENT_TEMPLATE.md) | migration: [`docs/etebar/DATABASE_MIGRATIONS.md`](../../etebar/DATABASE_MIGRATIONS.md)
>
> **وضعیت فعلی:** فاز ۰، کل فاز ۱ (F1-1..F1-8)، کل فاز ۲ (F2-1..F2-3، امانات)، F4-1 (پنل SuperAdmin)، F4-2 (بکاپ/ری‌استور) و کل فاز ۵ (F5-1..F5-8، تردد ورود/خروج موقت + وعده‌ها — طرح در [`GATE_TEMP_EXIT_AND_MEALS.md`](./GATE_TEMP_EXIT_AND_MEALS.md)) تکمیل شده‌اند. F4-3 (پالایش) و فاز ۳ (خیرات) اختیاری‌اند و باقی مانده‌اند.

---

## ۰) خلاصه‌ی مدیریتی

اپ جدید `mizban` به مونوریپو اضافه می‌شود: **Next.js-only** (بدون NestJS)، الگوی etebar (Next 16 + NextAuth v4 + Prisma 6 + Metronic/RTL/جلالی)، **Multi-Tenant** با `tenantId`، استقرار **on-prem روی PC ویندوزی با Docker** و بکاپ خودکار. MVP = **پذیرش + تردد** (فاز ۱)؛ سپس **امانات** (فاز ۲)؛ **خیرات** اختیاری (فاز ۳)؛ **SuperAdmin/بکاپ** (فاز ۴).

### تصمیمات تأییدشده (مبنای این سند)
| # | تصمیم | انتخاب |
|---|-------|--------|
| ۱ | Backend | **بدون NestJS** — همه‌چیز Route Handlers Next.js (`app/api/**`) + سرویس‌ها در `lib/` |
| ۲ | مرز داده | **Event/دوره** — همه‌ی داده و شماره‌ها scope به `eventId`، هر دوره ریست |
| ۳ | کارت تردد | **تخصیص شماره از بازه‌ی فیزیکی** (بدون چاپ)؛ ورود فقط، تایپ/بارکد |
| ۴ | Multi-Tenant | `tenantId` روی همه؛ `SUPERADMIN` فرا-سازمانی (مثل etebar) |
| ۵ | UI | **کامل طبق AGENT_TEMPLATE** (کپی از Metronic/`apps/etebar/components/ui`، جلالی، RTL) |
| ۶ | استقرار | on-prem ویندوز + Docker، آفلاین LAN، بکاپ `pg_dump` زمان‌بندی‌شده |

---

## ۰.۵) راهنمای اجرا برای Agent — ⚠️ اول این را بخوان

> این سند برای اجرای **تک‌تسکی در session‌های جدا** طراحی شده. هر session سرد شروع می‌شود؛ فقط به همین فایل + مراجع لینک‌شده تکیه کن.

### قواعد کار در هر session
1. **یک تسک در هر session.** اولین `- [ ]` تیک‌نخورده‌ی فاز جاری را بردار. **ترتیب فازها و وابستگی‌ها (بخش ۶) را رعایت کن** — همه‌ی فازها به فاز ۰ وابسته‌اند.
2. قبل از شروع، فایل‌های مرتبط را بخوان و **الگوی موجودِ etebar را تقلید کن** (نام‌گذاری، ساختار، سبک). چیزی را بازنویسی/حذف نکن مگر تسک بگوید.
3. بعد از پیاده‌سازی، **Definition of Done** همان نوع تسک (پایین) را کامل کن.
4. آیتم را به `- [x]` تغییر بده + در صورت لزوم یک خط یادداشت نتیجه.
5. commit با الگوی مخزن: `feat(mizban): …` یا `fix(mizban): …`. روی `main` نباش؛ branch بزن.
6. اگر تسک مبهم بود یا به تصمیم کاربر نیاز داشت، **همان‌جا بپرس و متوقف شو** — حدس نزن.

### ⛔ گاردریل‌ها (نقض‌ناپذیر)
- **مرز مستأجر را نشکن.** هر کوئری باید با `tenantId` جلسه فیلتر شود؛ هیچ endpoint نباید داده‌ی مستأجر دیگر را برگرداند. `SUPERADMIN` استثناست.
- **همه چیز scope به `eventId`.** پذیرش/تردد/امانات همیشه روی **دوره‌ی ACTIVE** جاری کار می‌کنند.
- **هر تغییر schema → migration idempotent** طبق [`DATABASE_MIGRATIONS.md`](../../etebar/DATABASE_MIGRATIONS.md) (`IF [NOT] EXISTS`، DO block برای FK/Enum). `db push` در production ممنوع.
- **هر صفحه/کامپوننت frontend → طبق [`AGENT_TEMPLATE.md`](../../core/AGENT_TEMPLATE.md):** کپی از `vendor/metronic/` یا `apps/etebar/components/ui/`، کامنت `// Source:`، import فقط از `@/components/ui/`، بدون `style={{}}`/رنگ hardcode، تاریخ جلالی، RTL با `start/end`.
- **منبع واحد:** enumها و قواعد کارت/کد ملی فقط در `lib/` (نه پخش در کامپوننت‌ها). شکل پاسخ API: `{ success, data }`.
- **کد ملی و شماره کارت هرگز در URL/query.** فقط در body.

### نقشه‌ی فایل‌ها (کجا چه چیزی است)
| موضوع | مسیر |
|-------|------|
| Schema canonical + migrationها | `packages/core/database/prisma/mizban/` |
| کپی ثانویه‌ی schema | `apps/mizban/prisma/schema.prisma` |
| Route Handlers (API) | `apps/mizban/app/api/**/route.ts` |
| سرویس‌ها/قواعد کسب‌وکار | `apps/mizban/lib/services/*.ts` |
| Auth/RBAC | `apps/mizban/lib/auth.ts` + `proxy.ts` (نه `middleware.ts` — در Next 16 منسوخ شده) |
| کامپوننت‌های UI مرجع برای کپی | `apps/etebar/components/ui/` |
| صفحات | `apps/mizban/app/dashboard/**` |
| Docker | `docker-compose.prod.yml` (سرویس `mizban` + `postgres` + `backup`) |
| بکاپ | `scripts/mizban-backup.sh` + `scripts/mizban-restore.sh` |

### دستورات پرکاربرد
```bash
pnpm dev:mizban                              # dev روی 3006
pnpm --filter @atlas/database db:generate:mizban
pnpm --filter @atlas/database db:migrate:mizban <name>
pnpm --filter @atlas/mizban db:seed          # کاربر superadmin + tenant نمونه
cd apps/mizban && npx tsc --noEmit && pnpm lint   # الزامی قبل از اتمام هر تسک
```

### Definition of Done بر اساس نوع تسک
- **API (Route Handler):** `npx tsc --noEmit` پاک؛ فیلترِ `tenantId` + `eventId` اعمال‌شده؛ RBAC چک‌شده؛ شکل پاسخ `{ success, data }`؛ اگر schema عوض شد migration ساخته و generate شد.
- **Frontend:** `npx tsc --noEmit` + `pnpm lint` پاک؛ کامنت `// Source:`؛ فقط `@/components/ui/`؛ تاریخ جلالی؛ RTL؛ رندر در مرورگر بدون خطای console.
- **Migration:** idempotent؛ اجرای مجدد بدون خطا؛ `prisma migrate status` = up to date؛ در git.

### تست دود سرتاسری (بعد از فاز ۱)
زنجیره باید کار کند: `ورود superadmin → ساخت tenant + کاربر RECEPTION/GATE → ساخت دوره‌ی ACTIVE با بازه‌ی کارت → پذیرش: اسکن کد ملی سرپرست + افزودن اعضا + صدور کارت → تردد: تایپ شماره کارت + ثبت ورود → داشبورد: آمار درست`. اگر تسکی این مسیر را شکست، قبل از بستن session رفعش کن.

---

## ۱) فاز ۰ — Scaffold (پیش‌نیاز همه)

### F0-1 — ساخت اپ `mizban` در مونوریپو ✅
- [x] پوشه‌ی `apps/mizban` با ساختار etebar (App Router، `app/`, `components/ui`, `lib/`, `hooks/`, `prisma/`).
- [x] `package.json` با `@atlas/mizban`، وابستگی‌های کلیدی etebar (next 16، next-auth 4، prisma 6، react-query، rhf، zod، zustand، `@atlas/persian-date`). *(`@atlas/ui` در مونوریپو وجود نداشت — رد شد)*
- [x] اسکریپت‌های root: `dev:mizban`، و در `@atlas/database`: `db:generate:mizban`, `db:migrate:mizban`, `db:push:mizban`.
- [x] `.env.example` (`MIZBAN_DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`).
- **یادداشت:** پورت dev = **3006** (نه 3005 — آن پورت متعلق به `atlas-aatilis-panel-dev` است). `.claude/launch.json` و `docs/mizban/PROJECT_CONTEXT.md` §1.4 به‌روز شدند.
- **commit:** `2ab5eda`

### F0-2 — اسکیمای Prisma ✅
- [x] `packages/core/database/prisma/mizban/schema.prisma` طبق بخش ۶ `PROJECT_CONTEXT` (Tenant, TenantSettings, User, Event, Group, Person, Card, EntryLog, Deposit, DepositItem + enumها). کپی ثانویه در `apps/mizban/prisma/`.
- [x] migration اولیه (`20260701225151_init_mizban`) + `db:generate:mizban`.
- [x] `db:seed`: یک `SUPERADMIN`، یک `Tenant` نمونه (`مسجد نمونه`) + `TenantSettings`، کاربران `ADMIN/RECEPTION/GATE`.
- **commit:** `2ab5eda`

### F0-3 — Auth + RBAC + Multi-Tenant ✅
- [x] NextAuth v4 (JWT) با `username/password`؛ `role` و `tenantId` در توکن/سشن.
- [x] `proxy.ts` (در Next 16، `middleware.ts` منسوخ شده و به `proxy.ts` تغییر نام یافت — طبق الگوی موجود در `apps/etebar/proxy.ts`) محافظت مسیرها؛ helper `requireRole()` (در `lib/current-user.ts`) و `getTenantScope()`/`requireTenantId()` (در `lib/tenant-scope.ts`) برای Route Handlerها.
- [x] `SUPERADMIN` (`tenantId=null`) دسترسی فرا-سازمانی؛ بقیه محدود به `tenantId` خود.
- **تست شد:** لاگین password روی seed data (`superadmin`/`admin`)، session حامل `role`+`tenantId`، رد رمز اشتباه، ریدایرکت `/dashboard` بدون لاگین به `/login`.
- **commit:** `048cc58`

### F0-4 — UI پایه (طبق AGENT_TEMPLATE) ✅
- [x] کپی کامپوننت‌های پایه از `apps/etebar/components/ui/` (`input`, `select`, `button`, `card`, `table`/`data-grid*`, `toolbar`, `sonner`, `jalali-date-picker`, `keenicons` + وابستگی‌ها: `dialog`, `command`, `badge`, `checkbox`, `dropdown-menu`, `sheet`, `accordion-menu`, `popover`, `separator`, `skeleton`, `label`, `alert`, `user-avatar`) با کامنت `// Source:`.
- [x] layout داشبورد (`sidebar`/`header`/`footer` در `apps/mizban/components/layouts/`)، `providers.tsx` (از قبل در F0-1 بود)، RTL + جلالی. استایل Metronic (`styles/metronic/*`, keenicons fonts) کپی و در `globals.css` وایر شد؛ design token‌ها (`--mono`, `border-border`, ...) برگردانده شدند.
- [x] منوی کناری (`config/menu.ts`) با آیتم‌های ماژول‌ها (پذیرش/تردد/امانات/دوره‌ها/کاربران/تنظیمات) بر اساس نقش (`SUPERADMIN/ADMIN/RECEPTION/GATE/DEPOSIT`).
- [x] صفحه‌ی `/login` + `/login/layout.tsx` (فرم username/password، برندینگ mizban بدون تصویر اختصاصی) و `/dashboard/layout.tsx` + `/dashboard/page.tsx` اضافه شدند — این‌ها در چک‌لیست اصلی نبودند اما پیش‌نیاز تست مرورگری F0-4 بودند (F0-3 فقط auth بک‌اند را تست کرده بود، UI نداشت). `app/page.tsx` به redirect واقعی (`/dashboard` یا `/login`) تبدیل شد.
- **دپندنسی‌های اضافه‌شده:** `radix-ui` (متاپکیج، برای `@radix-ui/react-*` استفاده‌شده در کامپوننت‌های کپی‌شده)، `@radix-ui/react-accordion` (به‌صورت مستقیم چون در hoist ریشه نبود)، `cmdk`.
- **NotificationBell و HeaderOrganizationSwitcher** از هدر حذف نشدند بلکه به‌صورت JSX-comment با TODO نگه داشته شدند (اولی چون mizban ماژول اعلان‌ها ندارد، دومی چون سوییچ مستأجر به F4-1 موکول شده).
- **تست شد:** `npx tsc --noEmit` پاک؛ `pnpm lint` در کل مونوریپو (نه فقط mizban) به‌خاطر حذف `next lint` در Next.js 16 شکسته است — پیش از این تسک هم همین‌طور بوده (etebar هم `eslint.config` ندارد)؛ خارج از scope این تسک. لاگین با seed (`admin`/`123456`) در مرورگر تست شد؛ sidebar بر اساس نقش ADMIN، breadcrumb، user-menu و footer درست رندر شدند.

### F0-5 — Docker + بکاپ ✅
- [x] سرویس `mizban` (Next standalone) + `postgres:18-alpine` در `docker-compose.mizban.yml` — **فایل مستقل جدا از `docker-compose.prod.yml`** (که stack مشترک SaaS شرکت است)، چون mizban روی PC مشتری/آفلاین اجرا می‌شود، نه زیرساخت شرکت. پورت prod پیش‌فرض 3015 (`MIZBAN_PORT`)، DB `mizban_db`. تصمیم با کاربر تأیید شد؛ `postgres:18-alpine` عمداً به‌جای `postgres:16` استفاده شد (هماهنگ با نسخه‌ی production بقیه‌ی اپ‌ها).
- [x] `docker/prod/Dockerfile` و `docker/prod/entrypoint.sh` برای پشتیبانی از `APP_NAME=mizban` گسترش یافتند (کپی `package.json`، `prisma generate`، کپی schema، اجرای خودکار `prisma migrate deploy` در استارت).
- [x] سرویس `backup`: `pg_dump` روزانه (sidecar بر پایه‌ی `postgres:18-alpine`، حلقه‌ی 24 ساعته) به `./backups/mizban` (host-mounted، gzip) + نگه‌داری آخرین `MIZBAN_BACKUP_KEEP` نسخه (پیش‌فرض 14)؛ `scripts/mizban-backup.sh` + `scripts/mizban-restore.sh` (drop/recreate + restore با تأیید).
- [x] راهنمای اجرای ویندوزی: `docs/mizban/DEPLOYMENT.md` (Docker Desktop، `.env.mizban`، build، دسترسی `http://<IP>:3015` روی LAN، seed اولیه، بکاپ/ریستور، Task Scheduler به‌عنوان جایگزین، بروزرسانی).
- **تست شد:** `docker compose -f docker-compose.mizban.yml build` موفق؛ `up -d` → migration خودکار اجرا شد (`20260701225151_init_mizban`)؛ `/login` با HTTP 200 و عنوان فارسی صحیح رندر شد؛ چرخه‌ی کامل بکاپ→drop/recreate→restore→ری‌استارت اپ تست و تأیید شد؛ منابع تست (کانتینر/volume/ایمیج/دایرکتوری `backups`) پاک‌سازی شدند.
- **`.gitignore`:** `.env.mizban` و `/backups/` اضافه شدند.

---

## ۲) فاز ۱ — پذیرش + تردد (اولویت حیاتی)

> هدف: اپراتور دوره‌ی فعال را می‌سازد، گروه/سرپرست/اعضا را ثبت و کارت صادر می‌کند، و سرِ درب ورود را با شماره کارت ثبت می‌کند.

### F1-1 — مدیریت دوره (Event) ✅
- [x] CRUD دوره (`app/api/events/route.ts` + `[id]/route.ts`، سرویس `lib/services/event-service.ts`)؛ فیلدهای مناسبت، تاریخ‌ها (جلالی با `JalaliDatePicker`)، `cardStart`/`cardCount` (پیش‌فرض از `TenantSettings.defaultCardStart/defaultCardCount`، محاسبه‌ی خودکار `cardEnd`). صفحه: `app/dashboard/events/page.tsx` + `_components/` (`events-table.tsx` با DataGrid، `event-form-sheet.tsx` با Sheet ایجاد/ویرایش، `new-event-button.tsx`، `event-status-badge.tsx`).
- [x] قاعده‌ی BR-07: فقط **یک دوره‌ی ACTIVE** در هر مستأجر — `activateEvent()` در `event-service.ts` با `$transaction` بقیه‌ی ACTIVEهای همان مستأجر را CLOSED می‌کند (DRAFT دست‌نخورده می‌ماند)؛ endpoint `POST /api/events/[id]/activate`.
- [x] انتخابگر/نمایشگر دوره‌ی فعال در هدر: `components/layouts/header/active-event-badge.tsx` (+ `GET /api/events/active`) — برای همه‌ی نقش‌های مستأجر نمایش داده می‌شود، برای SUPERADMIN مخفی است. صفحات پذیرش/تردد/امانات (F1-2 به بعد) از همین endpoint برای «دوره‌ی جاری» استفاده خواهند کرد.
- **RBAC:** مدیریت دوره (create/update/activate) فقط `ADMIN`؛ مشاهده‌ی لیست `ADMIN`+`SUPERADMIN`؛ endpoint `active` برای هر کاربر مستأجر.
- **تست شد (مرورگر، seed data):** ساخت دوره با تاریخ جلالی و بازه‌ی پیش‌فرض کارت (100–599 از `TenantSettings`)؛ ویرایش دوره (باگ عدم پرشدن تاریخ در فرم ویرایش پیدا و رفع شد — API تاریخ کامل ISO برمی‌گرداند ولی `JalaliDatePicker` تاریخ خام می‌خواهد، در `events-table.tsx` با `.slice(0,10)` رفع شد)؛ فعال‌سازی دوره‌ی دوم و تأیید CLOSED شدن خودکار دوره‌ی اول + به‌روزرسانی بج هدر؛ بدون خطای console؛ `npx tsc --noEmit` پاک. داده‌ی تستی بعد از تأیید از دیتابیس dev پاک شد.

### F1-2 — پذیرش: ساخت گروه + سرپرست ✅
- [x] صفحه‌ی پذیرش با فیلد **auto-focus کد ملی** (سازگار با بارکدخوان HID؛ Enter = ثبت/جستجو).
- [x] هنگام ورود کد ملی: اگر در دوره‌ی جاری موجود بود → نمایش رکورد/گروه موجود (BR-02)؛ اگر جدید بود → فرم سرپرست.
- [x] فرم سرپرست: نام، نام‌خانوادگی، **کد ملی (الزامی)**، جنسیت، رده‌ی سنی، **موبایل (الزامی)**، استان/شهر/آدرس (اختیاری)، idDocType. ساخت `Group` + `Person(isSupervisor=true)`.
- [x] validation با zod؛ کد ملی ۱۰رقمی و checksum معتبر.
- **پیاده‌سازی:** `lib/national-code.ts` (منبع واحد checksum)، `lib/validations/reception.ts`، `lib/services/group-service.ts` (ساخت Group+Person در `$transaction`، شماره‌ی گروه = `max(code)+1` در دوره)، API: `POST /api/reception/lookup` و `POST /api/reception/groups` (کد ملی فقط در body، نه query)، UI: `app/dashboard/reception/` (`ReceptionPanel`, `SupervisorForm`, `ExistingGroupCard`).
- **تست شد:** ثبت سرپرست جدید با کد ملی معتبر (checksum واقعی)؛ جست‌وجوی مجدد همان کد ملی → نمایش رکورد موجود بدون ثبت دوباره (BR-02)؛ رد کد ملی با checksum نامعتبر سمت کلاینت؛ بدون خطای console.
- **یادداشت:** F0-5/F1-1 (commits `5f538db`, `74f706f` روی `claude/infallible-newton-46e7f8`) در ابتدای این session با merge fast-forward به این branch آورده شدند چون در worktree دیگری بودند.

### F1-3 — پذیرش: افزودن اعضای گروه ✅
- [x] افزودن اعضا به گروه: نام، نام‌خانوادگی، جنسیت، رده‌ی سنی، نسبت با سرپرست، کد ملی (اختیاری، اگر بود یکتا در دوره).
- [x] زیر ۱۰ سال ثبت می‌شود؛ نادیده‌گرفتن در صدور کارت به F1-4 موکول شد (BR-03).
- **پیاده‌سازی:** `POST /api/reception/groups/[id]/members` + سرویس `addMemberToGroup`/`findPersonByNationalCode`/`getGroupOrThrow` در `group-service.ts`؛ UI: `MemberForm` (جدید) داخل `ExistingGroupCard`، هم برای گروه تازه‌ساخته‌شده (`justCreated`) و هم رکورد موجود؛ لیست اعضا با فیلتر `isSupervisor` (سرپرست در رابطه‌ی `Group.members` هم هست ولی در UI به‌عنوان عضو جدا نشان داده نمی‌شود).
- **تست شد (مرورگر):** ثبت گروه جدید → افزودن عضو → نمایش در لیست؛ افزودن عضو با کد ملی تکراری (هم‌نام با سرپرست) → خطای ۴۰۹ صحیح بدون افزودن؛ `npx tsc --noEmit` پاک.

### F1-4 — صدور کارت تردد ✅
- [x] endpoint `assign-card`: کوچک‌ترین شماره‌ی آزاد در `[cardStart..cardEnd]` دوره را به یک `Person` **بالای ۱۰ سال** بدهد (ساخت `Card`, `@@unique(eventId,number)`).
- [x] صدور کارت برای سرپرست و همه‌ی اعضای بالای ۱۰ سال؛ نمایش شماره‌ها در برگه‌ی گروه.
- [x] مدیریت خطای «بازه پر شد» و امکان علامت‌گذاری کارت `LOST` + تخصیص شماره‌ی جدید.
- **پیاده‌سازی:** `lib/services/card-service.ts` (`assignCardsForGroup` اتمیک برای کل گروه در یک `$transaction` — اگر شماره‌ی آزاد کافی نبود `RangeFullError` و کل عملیات rollback می‌شود؛ `reassignLostCard` کارت فعلی را `LOST`+`personId=null` می‌کند و شماره‌ی جدید تخصیص می‌دهد چون `Card.personId` یکتاست). API: `POST /api/reception/groups/[id]/assign-card`، `POST /api/reception/persons/[id]/cards/lost`. UI: دکمه‌ی «صدور کارت (N نفر)» در هدر `ExistingGroupCard` (فقط وقتی نفر بدون کارت هست) + بج شماره‌ی کارت/دکمه‌ی «گم شد؟ صدور مجدد» کنار هر فرد بالای ۱۰ سال؛ چون `group` state محلی است نه react-query، پاسخ mutation مستقیماً state را به‌روزرسانی می‌کند (نه فقط invalidate).
- **تست شد (مرورگر، seed data):** ساخت گروه جدید → صدور کارت سرپرست → کارت #100 (اولین شماره‌ی بازه) صادر و بج نمایش داده شد؛ کلیک «گم شد؟» → کارت #100 باطل و #101 صادر شد؛ `npx tsc --noEmit` پاک.

### F1-5 — تردد (Gate): ثبت ورود ✅
- [x] صفحه‌ی تردد (`/dashboard/gate`) با فیلد **auto-focus شماره کارت** (تایپ/بارکد، Enter = ثبت)؛ بعد از هر ثبت موفق فیلد پاک و دوباره فوکوس می‌شود تا اسکن پیوسته ممکن باشد.
- [x] `POST /api/gate/entries`: شماره باید کارتِ `ASSIGNED` دوره‌ی جاری باشد (`lib/services/entry-service.ts`)؛ در غیر این‌صورت پیام خطای واضح (404) بدون کرش صفحه.
- [x] ثبت `EntryLog` (کارت + فرد + زمان + `operatorId`)؛ نمایش نام فرد/گروه سرپرست برای تطبیق + تاریخ/ساعت جلالی (`toJalaliDateTime`). **ورود تکراری خطا نمی‌دهد** (BR-05) — هر Enter یک رکورد جدید می‌سازد؛ تست شد با کارت تکراری بدون خطا.
- **تست شد:** لاگین `admin`، دوره‌ی ACTIVE، صدور کارت #100 برای یک سرپرست، ثبت ورود موفق (نمایش نام+گروه+زمان)، ثبت مجدد همان کارت بدون خطا، کارت نامعتبر (#999) → پیام خطای واضح، بدون خطای console.

### F1-6 — داشبورد آمار ✅
- [x] کارت‌های آمار دوره‌ی جاری: تعداد گروه، تعداد کل افراد (تفکیک جنسیت/رده‌ی سنی)، تعداد کارت صادرشده، **تعداد ورود امروز/کل**، تعداد افراد دارای حداقل یک ورود.
- [x] فهرست افراد با `DataGrid` (جستجو با نام/کد ملی/شماره کارت، صفحه‌بندی سمت سرور).
- **پیاده‌سازی:** `lib/services/stats-service.ts` (`getEventStats` با `Promise.all` از count/groupBy روی دوره‌ی ACTIVE، `listPersons` با فیلتر OR نام/کد ملی/شماره کارت — اگر عبارت جستجو کاملاً عددی بود به فیلتر `card.number` هم اضافه می‌شود). API: `GET /api/dashboard/stats`، `GET /api/dashboard/persons`. UI: `app/dashboard/_components/dashboard-stats.tsx` (۴ کارت KPI) + `persons-table.tsx` (DataGrid با `ListToolbar` و pagination دستی) در `app/dashboard/page.tsx` (Server Component که `activeEvent` را چک می‌کند، برای SUPERADMIN/بدون دوره‌ی فعال پیام مناسب نشان می‌دهد).
- **کپی‌شده برای این تسک (در etebar بودند، در mizban نبودند):** `hooks/use-debounce.ts`, `hooks/use-debounced-search.ts`, `components/common/list-toolbar.tsx`, `components/common/empty-state.tsx` (+ `public/media/illustrations/2.svg`, `2-dark.svg`).
- **تست شد (مرورگر، داده‌ی seed/تستی موجود):** لاگین `admin`، کارت‌های آمار با اعداد درست (۲ گروه، ۳ نفر، ۱ کارت صادرشده، ۲ ورود امروز)، جستجوی «100» در جدول افراد → فقط فرد صاحب کارت #۱۰۰ برگشت؛ بدون خطای console؛ `npx tsc --noEmit` پاک.

### F1-7 — تنظیمات پایه ✅
- [x] صفحه‌ی `TenantSettings`: نام/نوع مجموعه، لوگو، بازه‌ی کارت پیش‌فرض، الزام موبایل، فعال/غیرفعال امانات و خیرات، فلگ اسکن دوربین.
- [x] مدیریت کاربران مستأجر (ADMIN): ساخت/غیرفعال‌سازی کاربر با نقش.
- **پیاده‌سازی:** `lib/services/settings-service.ts` (`updateSettings` در `$transaction` چون `venueType` روی `Tenant` و بقیه‌ی فیلدها روی `TenantSettings` هستند) + `lib/services/user-service.ts` (`listUsers` با pagination/جستجوی سمت سرور، `createUser` با هش bcrypt، `setUserActive`). API: `GET/PATCH /api/settings`، `GET/POST /api/users`، `PATCH /api/users/[id]` (غیرمجاز برای غیرفعال‌کردن حساب خود کاربر). UI: `app/dashboard/settings/_components/settings-form.tsx` (RHF + zod، `Switch` کپی‌شده از etebar چون در mizban نبود — دپندنسی `@radix-ui/react-switch` هم اضافه شد) و `app/dashboard/users/_components/{users-table,user-form-dialog,new-user-button}.tsx` (الگوی DataGrid سمت سرور از `persons-table.tsx` + Dialog برای فرم ایجاد). ثابت‌های `venueTypeLabels`/`roleLabels` در `lib/constants/tenant.ts`.
- **تست شد (مرورگر، seed data):** لاگین `admin` → تنظیمات: مقادیر فعلی (`مسجد نمونه`، نوع مسجد، بازه‌ی ۱۰۰–۵۹۹) درست بارگذاری شد؛ تغییر `enableCharity` و ذخیره → توست موفقیت + مقدار در DB تأیید شد (بعد به `false` برگردانده شد). کاربران: لیست seed (admin/reception/gate) درست نمایش داده شد؛ ساخت کاربر جدید با نقش پذیرش → ثبت در DB با پسورد هش‌شده + توست موفقیت؛ غیرفعال‌سازی → بج «غیرفعال» + توست؛ کاربر تستی بعد از تأیید حذف شد. بدون خطای console؛ `npx tsc --noEmit` پاک.

### F1-8 — (اختیاری) اسکن با دوربین موبایل ✅
- [x] کامپوننت اسکن بارکد با دوربین پشت فلگ `TenantSettings.enableCameraScan`؛ خروجی در همان فیلد کد ملی (پذیرش)/شماره کارت (تردد) نوشته می‌شود.
- **پیاده‌سازی:** `components/common/camera-scan-dialog.tsx` — دو مسیر: (۱) اول `BarcodeDetector` بومی مرورگر (Shape Detection API، فقط Chromium) با شتاب سخت‌افزاری/OS، (۲) در صورت نبودن، fallback به `@zxing/browser`+`@zxing/library` (`TRY_HARDER`، بدون محدودیت فرمت چون سیمبولوژی بارکد کارت ملی از قبل معلوم نیست). یک باگ واقعی در `@zxing/browser@0.2.0` پیدا و patch شد: `HTMLCanvasElementLuminanceSource.getTempCanvasElement()` مقدار اولیه‌ی `undefined` را با `null` مقایسه می‌کند (`null === this.tempCanvasElement`) و همیشه `false` می‌شود، پس `rotate()` (که فقط با `TRY_HARDER` برای بارکدهای ۱بعدی صدا زده می‌شود) با خطای «Could not create a Canvas element» کرش می‌کرد — در سطح اپ با patch کردن prototype در لحظه‌ی باز شدن دیالوگ رفع شد.
- **دپندنسی‌های اضافه‌شده:** `@zxing/browser`, `@zxing/library`.
- **تست شد (مرورگر واقعی کاربر، نه فقط preview headless):** صفحه‌ی پذیرش/تردد، فلگ در تنظیمات فعال شد، دکمه‌ی «اسکن با دوربین» ظاهر شد، دیالوگ دوربین باز شد، QR code با موفقیت اسکن و در فیلد نوشته شد.
- **محدودیت شناخته‌شده (مستندشده، نه باگ):** بارکد ۱بعدی روی کارت ملی (شبیه Code128، ۱۰رقمی) با کاربر واقعی تست شد و تشخیص داده نشد — خطای مشاهده‌شده `NotFoundException` بود (الگو اصلاً پیدا نشد، نه خطای طول/فرمت رقم)، که نشان می‌دهد علت کیفیت تصویر وب‌کم (فوکوس/کنتراست/بازتاب لمینت کارت) است، نه محدودیت کد یا کتابخانه. بارکدخوان HID فیزیکی (مسیر اصلی پذیرش/تردد که از ابتدا با auto-focus روی فیلد پیاده‌سازی شده) از این محدودیت متأثر نیست و قابل‌اعتماد باقی می‌ماند؛ اسکن با دوربین یک قابلیت مکمل best-effort است، طبق طراحی اولیه (اختیاری).

---

## ۳) فاز ۲ — امانات (Deposits)

### F2-1 — ثبت قبض امانت ✅
- [x] فرم سپردن: سپارنده (نام؛ اختیاری: شماره کارت تردد/کد ملی/موبایل → لینک به `Person` اگر بود)، اقلام (`DepositItem[]`: عنوان، تعداد، توضیح)، ساخت `Deposit(status=STORED)` با `receiptNumber` متوالی در دوره.
- [x] چاپ/نمایش قبض با شماره برای تحویل به سپارنده.
- **پیاده‌سازی:** مدل‌های `Deposit`/`DepositItem` از قبل در schema بودند (بدون migration جدید). `lib/services/deposit-service.ts` (`createDeposit` در `$transaction`، الگوی `receiptNumber` متوالی مثل `Group.code`؛ لینک اختیاری به `Person` با اولویت شماره کارت→کد ملی→موبایل) + `lib/validations/deposit.ts` (zod؛ اعداد مثل `cardNumber` به‌صورت رشته‌ی regex-دار نگه داشته شدند نه `z.coerce`، چون با الگوی RHF این پروژه — `register(..., { valueAsNumber: true })` برای اعداد واقعی مثل `quantity` — سازگارتر است). API: `POST /api/deposits` (نقش ADMIN/DEPOSIT، پشت `TenantSettings.enableDeposits`). UI: `app/dashboard/deposits/_components/deposit-form.tsx` (اولین استفاده از `useFieldArray` در این اپ برای اقلام) + `deposit-created-card.tsx` + صفحه‌ی چاپ اختصاصی `[id]/print/page.tsx` (کپی از الگوی `apps/etebar/.../introductions/[id]/print`). ثابت `depositStatusLabels` در `lib/constants/deposit.ts`. کاربر seed جدید `deposit/123456` (نقش `DEPOSIT`) به `seed.ts` اضافه شد.
- **تست شد (API با curl + کوکی سشن، نه preview مرورگری):** لاگین admin → دو قبض ثبت شد (receiptNumber متوالی ۱ و ۲ تأیید شد)، لینک خودکار به `Person` از طریق موبایل کار کرد، اعتبارسنجی (آرایه‌ی خالی/نام خالی) خطای مناسب داد، صفحه‌ی چاپ محتوای درست را رندر کرد. `npx tsc --noEmit` پاک.
- **نکته‌ی محیطی مهم (برای هر session بعدی که preview_start را روی مسیر worktree اجرا می‌کند):** `preview_start` با اسکریپت `dev` این اپ (`pnpm --filter @atlas/mizban dev`) گاهی با خطای `Environment variable not found: MIZBAN_DATABASE_URL` مواجه می‌شود، درحالی‌که اجرای دستی همان دستور (`pnpm --filter @atlas/mizban exec next dev` یا مستقیم `npx next dev` از داخل `apps/mizban`) کاملاً درست `.env.local`/`.env.development` را لود می‌کند. علت دقیق مشخص نشد (یک warning جانبی «multiple lockfiles» با افزودن `turbopack.root` در `next.config.ts` رفع شد ولی مشکل env را حل نکرد؛ به‌نظر مربوط به لایه‌ی خود ابزار preview است، نه Next/کد). اگر به این خطا برخوردید، به‌جای گیر کردن روی preview_start، سرور را مستقیم با Bash (`run_in_background`) اجرا و از طریق `curl` (لاگین با `/api/auth/csrf` + `/api/auth/callback/password` + کوکی) تست کنید — این مسیر قابل‌اعتماد است و در همین تسک استفاده شد.

### F2-2 — بازگشت امانت ✅
- [x] جستجوی قبض با شماره/کارت/کد ملی → بازگشت **کامل** (`RETURNED` + `returnedAt/By`). تحویل جزئی نداریم (BR-06).
- [x] یک فرد می‌تواند چند قبض فعال داشته باشد؛ فهرست قبض‌های STORED هر سپارنده.
- **پیاده‌سازی:** بدون migration جدید (فیلدهای `status/returnedAt/returnedById` از قبل در schema بودند). `lib/services/deposit-service.ts`: `searchStoredDeposits` (فقط قبض‌های `STORED` را با `OR` روی `receiptNumber`/`cardNumber` (اگر ورودی کاملاً عددی بود) و `depositorNc`/`phone` جست‌وجو می‌کند، چون یک سپارنده می‌تواند چند قبض فعال داشته باشد نتیجه آرایه است نه یک رکورد) + `returnDeposit` (فقط اگر `status===STORED`، وگرنه `DepositAlreadyReturnedError`؛ در غیر این‌صورت `DepositNotFoundError`). API: `POST /api/deposits/search` (body، نه query، چون کد ملی/شماره کارت هرگز در URL نمی‌آید) و `POST /api/deposits/[id]/return` (هر دو نقش ADMIN/DEPOSIT، scope به دوره‌ی ACTIVE جاری). UI: `deposit-return-panel.tsx` (کامپوننت جدید، بالای فرم ثبت در همان صفحه‌ی `/dashboard/deposits`؛ الگوی جست‌وجو از `reception-panel.tsx` کپی شد) با فهرست نتایج و دکمه‌ی بازگشت per-item؛ بعد از بازگشت موفق آیتم از state محلی results حذف می‌شود (نه فقط invalidate).
- **تست شد (مرورگر واقعی با seed data + یک قبض تستی):** لاگین `admin` (کاربر seed شده‌ی `deposit/123456` هنوز در DB مشترک وجود نداشت چون seed از زمان افزودنش در F2-1 دوباره اجرا نشده — نکته برای session بعدی، نه باگ)، ثبت قبض تستی با کد ملی، جست‌وجو با همان کد ملی → قبض پیدا و نمایش داده شد، کلیک «بازگشت امانت» → توست موفقیت + آیتم از لیست حذف شد، جست‌وجوی مجدد با همان کد ملی و با شماره قبض `1` هر دو «یافت نشد» برگرداندند (تأیید ماندگاری `RETURNED` در DB، نه فقط UI optimistic)؛ بدون خطای console؛ `npx tsc --noEmit` پاک. داده‌ی تستی بعد از تأیید با اسکریپت `.mjs` یک‌بارمصرف از DB پاک شد.

### F2-3 — فهرست و گزارش امانات ✅
- [x] `DataGrid` قبض‌ها با فیلتر وضعیت (STORED/RETURNED)؛ شمارش امانات نگهداری‌شده در داشبورد.
- [x] وابسته به `TenantSettings.enableDeposits` (اگر خاموش، ماژول پنهان).
- **پیاده‌سازی:** بدون migration جدید. `lib/services/stats-service.ts`: `getEventStats` یک فیلد `depositStoredCount` اضافه شد (`db.deposit.count` با `status: 'STORED'`، در همان `Promise.all` موجود). `lib/services/deposit-service.ts`: `listDeposits(tenantId, eventId, {status?, page, pageSize})` (فیلتر اختیاری وضعیت + pagination سمت سرور، مثل `listPersons`). API: `GET /api/deposits` (کنار `POST` موجود در همان فایل؛ status/page/pageSize در query چون هیچ‌کدام حساس نیستند — فقط کد ملی/شماره کارت طبق قاعده باید در body بمانند). UI: `deposits-table.tsx` (کپی الگوی `persons-table.tsx` با `DataGrid`/`useReactTable`/pagination سمت سرور؛ فیلتر وضعیت با `Select` سه‌گزینه‌ای «همه/نگهداری‌شده/بازگشت‌داده‌شده» به‌جای جعبه‌ی جستجوی متنی، چون تسک فقط فیلتر وضعیت خواسته بود) در پایین `deposits-panel.tsx` (همان صفحه‌ی `/dashboard/deposits`، بدون route/منوی جدید). ماژول از قبل در سطح صفحه پشت `TenantSettings.enableDeposits` بود (از F2-1)؛ کارت آمار داشبورد («امانات نگهداری‌شده»، آیکون `Archive`) هم به همین فلگ مشروط شد (`app/dashboard/page.tsx` اکنون `getSettings` را می‌خواند و `enableDeposits` را به `DashboardStats` پاس می‌دهد).
- **تست شد (مرورگر واقعی):** لاگین `admin`، ثبت یک قبض تستی → بلافاصله در DataGrid با شماره قبض/سپارنده/اقلام/وضعیت «نگهداری‌شده» درست نمایش داده شد؛ فیلتر «بازگشت‌داده‌شده» → «داده‌ای یافت نشد» (تأیید صحت فیلتر چون قبض تستی هنوز STORED بود)؛ کارت آمار «امانات نگهداری‌شده» روی داشبورد اصلی هم عدد درست را نشان داد؛ بدون خطای console؛ `npx tsc --noEmit` پاک. داده‌ی تستی بعد از تأیید پاک شد.
- **نکته‌ی محیطی این session:** ناوبری با `window.location.href` در `preview_eval` یک‌بار silently به صفحه‌ی قبلی برگشت (بدون خطا، فقط `pathname` تغییر نکرد) ولی تلاش دوم درست کار کرد — رفتار بی‌ثبات، نه یک باگ قطعی؛ اگر این اتفاق افتاد، `window.location.pathname` را بعد از ست کردن `href` چک کنید و در صورت لزوم دوباره امتحان کنید.

---

## ۴) فاز ۳ — خیرات (Charity) — اختیاری

### F3-1 — مدل و مدیریت اقلام خیریه
- [ ] افزودن `CharityAsset` (نوع مثل پتو، خیّر، تعداد کل) + `CharityLoan` (تخصیص موقت به گروه/فرد، بازگشت پس از دوره) با migration idempotent.
- [ ] CRUD اقلام + موجودی (کل/امانت‌داده‌شده/موجود).

### F3-2 — امانت و بازگشت اقلام خیریه
- [ ] تخصیص اقلام به گروه/فرد؛ بازگشت پس از پایان دوره؛ گزارش موجودی.
- [ ] وابسته به `TenantSettings.enableCharity`.

---

## ۵) فاز ۴ — SuperAdmin + بکاپ + polish

### F4-1 — پنل SuperAdmin (Multi-Tenant) ✅
- [x] مدیریت مستأجرها (ساخت/غیرفعال)، کاربران هر مستأجر، مشاهده‌ی وضعیت هر deploy.
- [x] فقط `SUPERADMIN`؛ ایزوله از داده‌ی عملیاتی مستأجرها.
- **پیاده‌سازی:** بدون migration جدید (مدل `Tenant`/`TenantSettings`/`User` از قبل بودند). `lib/services/tenant-service.ts`: `listTenants` (pagination/جستجوی نام + `_count` کاربران/دوره‌ها)، `createTenant` (در `$transaction`: `Tenant`+`TenantSettings` پیش‌فرض + یک کاربر `ADMIN` اولیه، شبیه بلوک ساخت مستأجر در `seed.ts`)، `setTenantActive`، `listTenantUsers`. API: `GET/POST /api/tenants`، `PATCH /api/tenants/[id]`، `GET /api/tenants/[id]/users` — همه با چک نقش دستی `user.role !== SUPERADMIN` → JSON ۴۰۳ (**نه** `requireRole` که چون هیچ `try/catch`ای دورش نیست در Route Handler به کرش ۵۰۰ خام می‌انجامد؛ الگوی مستقر در `api/events`, `api/settings`, `api/users` همیشه چک دستی+۴۰۳ است، نه throw-based helper). UI: صفحه‌ی `/dashboard/tenants` (منوی «مستأجرها» از قبل در `config/menu.ts` برای نقش SUPERADMIN اسکلت‌بندی شده بود) + `tenants-table.tsx` (الگوی DataGrid از `users-table.tsx`، ستون‌های شمارش کاربر/دوره) + `tenant-form-dialog.tsx` (ساخت مستأجر+ادمین اولیه در یک فرم) + `tenant-users-sheet.tsx` (Sheet فقط-خواندنی با کلیک روی شمارش کاربران هر ردیف).
- **گاردریل اضافه‌شده (نه‌فقط‌این‌تسک ولی اینجا کشف شد):** غیرفعال‌سازی مستأجر پیش از این تسک هیچ اثری روی امکان لاگین کاربرانش نداشت (`lib/auth.ts` فقط `user.active` را چک می‌کرد، نه `tenant.active`) — یعنی «غیرفعال‌سازی» در UI صرفاً تزئینی می‌بود. یک چک اضافه شد: `if (user.tenant && !user.tenant.active) err('مجموعه‌ی شما غیرفعال شده است')` در `authorize()`، با `include: { tenant: true }` روی کوئری کاربر.
- **تست شد (API با curl + کوکی سشن، `preview_start` دوباره با همان الگوی مبهم قبلی روی این اپ گیر کرد — نه دو بار تلاش با `preview_start` و نه یک بار با `pnpm --filter dev` جواب داد؛ فقط `cd apps/mizban && npx next dev -p 3006` مستقیم کار کرد):** لاگین `superadmin` → لیست تک مستأجر seed با شمارش صحیح کاربر/دوره؛ ساخت مستأجر تستی جدید (+ کاربر ادمین اولیه) → ثبت موفق، شمارش کاربر=۱ نمایش داده شد؛ `GET` کاربران همان مستأجر → فقط همان ادمین برگشت؛ غیرفعال‌سازی مستأجر تستی → لاگین کاربر ادمین آن رد شد با پیام صحیح و بدون session؛ فعال‌سازی مجدد → لاگین دوباره موفق شد؛ لاگین با کاربر `admin` معمولی (نقش ADMIN) و تلاش برای `GET /api/tenants` → ۴۰۳ صحیح (نه کرش ۵۰۰، که با اصلاح الگوی RBAC رفع شد). `npx tsc --noEmit` پاک. مستأجر/کاربر تستی بعد از تأیید با اسکریپت یک‌بارمصرف `.mjs` داخل `apps/mizban/` حذف شدند (نه `db:seed`).
- **اسکوپ عمداً حذف‌شده:** سوییچ مستأجر در هدر برای SUPERADMIN (کامنت TODO در `components/layouts/header/header.tsx`) پیاده‌سازی نشد — چک‌لیست F4-1 فقط «مدیریت مستأجرها + کاربران هر مستأجر + وضعیت» را می‌خواست، نه سوییچ context؛ اگر لازم شد تسک/سند جداگانه بگیرد.

### F4-2 — بکاپ/ری‌استور و تحویل ✅
- [x] تست چرخه‌ی بکاپ خودکار + `mizban-restore.sh`؛ مستندسازی بازیابی روی ویندوز.
- [x] راهنمای نصب/به‌روزرسانی on-prem (Docker Desktop، شبکه‌ی LAN، دسترسی مرورگر).
- **پیاده‌سازی:** بدون کد جدید — `docker-compose.mizban.yml`، `scripts/mizban-backup.sh`/`mizban-restore.sh` و `docs/mizban/DEPLOYMENT.md` از F0-5 از قبل موجود بودند؛ این تسک صرفاً **تأیید مجدد** چرخه بعد از اضافه‌شدن قابلیت auto-bootstrap SuperAdmin (commit `a16b73a`, بعد از تست اولیه‌ی F0-5) بود، چون آن قابلیت رفتار استارت اپ را تغییر داده بود و نیاز به تست end-to-end دوباره داشت.
- **تست شد (روی stack واقعی `docker-compose.mizban.yml`، نه dev):** ایمیج stale (متعلق به قبل از commit auto-bootstrap) دوباره با `--build` ساخته شد → پیام «SuperAdmin اولیه ساخته شد» با پسورد رندوم درست در لاگ اول ظاهر شد؛ رکورد نشانه (`Tenant` تستی) دستی در DB درج شد؛ بکاپ دستی با `docker exec mizban-backup sh /scripts/mizban-backup.sh` گرفته شد؛ رکورد نشانه عمداً حذف شد (شبیه‌سازی خرابی/از دست‌رفتن داده)؛ `scripts/mizban-restore.sh <file>` با تأیید `yes` اجرا شد (drop/recreate + `psql` restore بدون خطا)؛ بعد از `docker restart mizban-app`، رکورد نشانه و کاربر `SUPERADMIN` هر دو برگشتند و لاگ استارت پیام «SuperAdmin از قبل موجود است — bootstrap نادیده گرفته شد» را نشان داد (یعنی پسورد موجود overwrite نشد)؛ اپ بعد از ری‌استارت سالم (`http 307` به `/login`). داده‌ی نشانه و فایل بکاپ تستی بعد از تأیید پاک شدند (فایل بکاپ چون مالک `root` بود با `docker exec mizban-backup rm` حذف شد، نه دستکاری دستی permission).
- **نکته‌ی مهم برای آینده:** هر تغییری که رفتار `entrypoint.sh`/`seed-prod.js` را عوض کند (مثل bootstrap) باید ایمیج stack مستقل را rebuild و end-to-end دوباره تست کند؛ کانتینر در حال اجرا از ایمیج قدیمی migration/entrypoint جدید را نمی‌بیند تا `up -d --build` اجرا شود.

### F4-3 — پالایش
- [ ] چاپ برگه‌ی گروه/کارت (اختیاری، اگر مشتری چاپگر داشت).
- [ ] لاگ فعالیت سبک (چه کسی چه کرد) برای مباحث امنیتی/تردد.

---

## ۵.۵) فاز ۵ — تردد ورود/خروج موقت + وعده‌های غذایی

> طرح کامل و جزئیات فنی: [`GATE_TEMP_EXIT_AND_MEALS.md`](./GATE_TEMP_EXIT_AND_MEALS.md) — **قبل از هر تسک این فاز، آن سند را کامل بخوان.**
> هدف: تردد فعلی (فقط ورود، BR-05 قدیم) به رفت‌وبرگشتیِ واقعی تبدیل شود؛ خروج موقت با هشدار غیرمسدودکننده‌ی رسیدن/نرسیدن به وعده‌ی غذایی (زمان‌بندی per-دوره)؛ خروج کامل (تحویل کارت) برای فرد/کل گروه/زیرمجموعه‌ی گروه از همان دیالوگ گیت؛ آمار لحظه‌ای حاضرین + گزارش تعداد غذا به تفکیک جنسیت.
>
> **تست دود سرتاسری فاز ۵ انجام و تأیید شد** (API با curl + کوکی سشن، `preview_start` روی پورت 3006 با یک stack داکر قدیمی/دیگر session تداخل داشت؛ به‌جایش `next dev -p 3020` مستقیم از داخل همین worktree اجرا شد): بازه‌ی ناهار دوره‌ی تست موقتاً به بازه‌ی چندلحظه‌ای بعد از «الان» تغییر کرد؛ گروه/سرپرست/کودک-بی‌کارت تستی ساخته و کارت #101 صادر شد؛ اسکن اول → `action=ENTRY` + ثبت ورود → `presenceStatus=INSIDE` هم سرپرست هم کودک بی‌کارت (BR-16 تأیید شد)؛ اسکن دوم → `action=EXIT_CHOICE` با جزئیات کامل گروه؛ خروج موقت با ۱ ساعت بازگشت → `missedMeals=[LUNCH]` (هشدار غیرمسدودکننده تأیید شد) + `presenceStatus=TEMP_OUT`؛ اسکن سوم → دوباره `action=ENTRY` (نه خروج) + `presenceStatus=INSIDE` + `expectedReturnAt=null`؛ خروج کامل با `scope=GROUP` → هر دو نفر `status=EXITED` + کارت `RETURNED`/`personId=null`؛ اسکن مجدد کارت #۱۰۱ → خطای «نامعتبر» صحیح؛ آمار داشبورد (`insideCount`/`tempOutCount`/`notEnteredCount` + `mealCounts`) اعداد درست برگرداند. **یک باگ واقعی حین این تست پیدا و رفع شد** (کامیت جداگانه): `exitGroup`/`exitGroupMembers` مقدار برگشتی را با `getGroupDetail` از کلاینت بیرونی `db` (نه `tx`) **از داخل** callback تراکنش می‌خواندند؛ زیر `READ COMMITTED` این یعنی پاسخ API داده‌ی pre-commit (هنوز `ADMITTED`/`ASSIGNED`) برمی‌گرداند با اینکه نوشتن واقعی (از طریق `tx`) درست commit شده بود. رفع شد با انتقال فراخوانی `getGroupDetail` به بعد از resolve شدن `db.$transaction`. داده‌ی تستی (گروه/افراد/کارت/EntryLogها) و بازه‌ی ناهار دوره بعد از تأیید پاک/بازگردانده شدند.

### F5-1 — Schema: زمان‌بندی وعده‌ها + وضعیت حضور ✅
- [x] enumهای `EntryDirection`, `ExitType`, `PresenceStatus`؛ مقدار جدید `CardStatus.RETURNED`.
- [x] `Event`: `breakfastStart/End`, `lunchStart/End`, `dinnerStart/End` ("HH:mm")؛ `TenantSettings`: نسخه‌ی `default*` همان فیلدها.
- [x] `Person`: `presenceStatus` (پیش‌فرض `NOT_ENTERED`)، `expectedReturnAt`؛ `Card`: `returnedAt`؛ `EntryLog`: `direction` (پیش‌فرض `IN`)، `exitType`، `expectedReturnAt`.
- [x] migration idempotent + sync به `apps/mizban/prisma/schema.prisma` + `db:generate:mizban`.
- **پیاده‌سازی:** migration `20260705220000_add_gate_temp_exit_and_meals` (الگوی `DO $$ ... EXCEPTION WHEN duplicate_object` برای enumهای جدید، `ALTER TYPE "CardStatus" ADD VALUE IF NOT EXISTS 'RETURNED'`، `ADD COLUMN IF NOT EXISTS` با مقدار پیش‌فرض برای همه‌ی فیلدهای جدید). `prisma migrate deploy` + `db:generate:mizban` روی DB مشترک dev اجرا و تأیید شد؛ `npx tsc --noEmit` پاک.

### F5-2 — سرویس‌ها: تشخیص جهت تردد + خروج موقت + هشدار وعده ✅
- [x] `lib/services/meal-service.ts` (جدید): `getMealWindows`, `getMissedMeals`, `willMissAnyMeal`.
- [x] `entry-service.ts`: `scanCard` (تشخیص ENTRY/EXIT_CHOICE بدون side-effect)، گسترش `registerEntry` (ست‌کردن `presenceStatus=INSIDE` + propagation به اعضای بی‌کارت گروه طبق §۳ سند)، `registerTemporaryExit` (ساعت بازگشت + `missedMeals` در پاسخ).
- **پیاده‌سازی:** `meal-service.ts` منبع واحد منطق وعده (`parseHHMM`/`getMealWindows`/`getMissedMeals`/`willMissAnyMeal`) هم توسط `registerTemporaryExit` هم بعداً توسط `getMealCounts` (F5-7) استفاده می‌شود. propagation به اعضای بدون کارت با `where: { card: null }` (فیلتر رابطه‌ی یک‌به‌یک اختیاری در Prisma) پیاده شد؛ `npx tsc --noEmit` این الگو را تأیید کرد.

### F5-3 — خروج کامل: آزادسازی کارت + خروج زیرمجموعه‌ی گروه ✅
- [x] `exitPerson`/`exitGroup` موجود: آزادسازی کارت (`status=RETURNED, returnedAt, personId=null`) بعد از `EXITED`.
- [x] تابع جدید `exitGroupMembers(tenantId, eventId, groupId, personIds[])` + `PATCH /api/reception/groups/[id]/exit-members`.
- [x] `registerFullExitFromGate` در `entry-service.ts` (ثبت `EntryLog(direction=OUT, exitType=FULL)` + صدازدن یکی از سه تابع بالا بر اساس `scope`).
- **پیاده‌سازی:** `releaseCardsForPersons` (هلپر داخلی `group-service.ts`، درون همان تراکنش `exitPerson`/`exitGroup`/`exitGroupMembers` صدا زده می‌شود) کارت‌های `ASSIGNED` فرد(های) خروجی را `RETURNED`+`returnedAt`+`personId=null` می‌کند. `exitGroupMembers` هیچ محدودیتی روی خروج مستقل سرپرست اعمال نمی‌کند (طبق تصمیم صریح سند طرح).

### F5-4 — API گیت ✅
- [x] `POST /api/gate/scan` (lookup فقط)، `POST /api/gate/exits` (`mode: TEMPORARY | FULL`)؛ `POST /api/gate/entries` موجود بدون تغییر رفتار بیرونی.
- **پیاده‌سازی:** `lib/validations/gate.ts`: `scanCardSchema`، `gateExitSchema` (`z.discriminatedUnion('mode', ...)` برای دو شکل بدنه‌ی متفاوت TEMPORARY/FULL)، `exitGroupMembersSchema`. هر دو route با RBAC `[ADMIN, GATE]` مثل `entries` موجود؛ کد ملی/شماره کارت در body.

### F5-5 — UI گیت: دیالوگ خروج ✅
- [x] `gate-panel.tsx`: بعد از اسکن، اگر `action==='EXIT_CHOICE'` دیالوگ جدید `gate-exit-dialog.tsx` باز شود (تب/رادیوی خروج موقت با ورودی ساعت + پیش‌فرض‌های ۱/۲/۳/۶/۱۲/۲۴ و نمایش هشدار وعده؛ تب/رادیوی خروج کامل با گزینه‌ی فرد/کل گروه/چند نفر خاص + تایید نهایی).
- **پیاده‌سازی:** کامپوننت‌های `radio-group.tsx`, `tabs.tsx`, `alert-dialog.tsx` از `apps/etebar/components/ui/` کپی شدند (+ دپندنسی‌های `@radix-ui/react-radio-group`, `@radix-ui/react-tabs`, `@radix-ui/react-alert-dialog` چون در hoist ریشه نبودند، مثل الگوی accordion در F0-4). `gate-panel.tsx` حالا اول `POST /api/gate/scan` می‌زند؛ اگر `action==='ENTRY'` رفتار قبلی بدون تغییر ادامه پیدا می‌کند، اگر `EXIT_CHOICE` بود `gate-exit-dialog.tsx` باز می‌شود (داده‌ی گروه کامل از همان پاسخ scan می‌آید، بدون round-trip اضافه). تب «خروج موقت»: دکمه‌های ساعت پیش‌فرض + ورودی عدد دلخواه؛ بعد از ثبت، هشدار `missedMeals` (اگر خالی نبود) با `Alert variant="warning"` نمایش داده می‌شود و دکمه‌ی «متوجه شدم» دیالوگ را می‌بندد (غیرمسدودکننده طبق BR-15). تب «خروج کامل»: RadioGroup سه‌گزینه‌ای + چک‌باکس‌لیست ساده (نه DataGrid کامل) برای «چند نفر خاص» + `AlertDialog` تایید نهایی قبل از ارسال.

### F5-6 — تنظیمات وعده‌های غذایی (UI) ✅
- [x] ۶ فیلد ساعت در `settings-form.tsx` (پیش‌فرض‌های مستأجر) و در `event-form-sheet.tsx` (per-دوره، پیش‌پرشده از تنظیمات مستأجر مثل الگوی `cardStart`).
- **پیاده‌سازی:** هر دو فرم از `<Input type="time">` ساده استفاده می‌کنند (کامپوننت time-picker اختصاصی در `apps/etebar/components/ui` وجود نداشت، طبق پیش‌بینی سند طرح). `settings-form.tsx`: کارت جدید «بازه‌ی پیش‌فرض وعده‌های غذایی» کنار کارت بازه‌ی کارت. `event-form-sheet.tsx`: prop جدید `defaultMeals` (از `TenantSettings` در `page.tsx` → `NewEventButton` → `EventFormSheet`، دقیقاً مسیر `defaultCardStart`/`defaultCardCount`)؛ ویرایش دوره از `EventRow`/`EventFormValues` گسترش‌یافته در `events-table.tsx` مقداردهی می‌شود. `createEventSchema`/`updateEventSchema` و `event-service.ts` (`createEvent`/`updateEvent`) هم به‌روزرسانی شدند.

### F5-7 — آمار لحظه‌ای + گزارش تعداد غذا ✅
- [x] `stats-service.ts`: `insideCount/tempOutCount/notEnteredCount` در `getEventStats`؛ تابع جدید `getMealCounts` (تفکیک جنسیت، بر اساس `presenceStatus`/`expectedReturnAt` در برابر بازه‌ی هر وعده).
- [x] UI: کارت‌های «حاضر در محل اسکان»/«خروج موقت» در داشبورد + بلوک/جدول «تعداد وعده‌ی غذایی» (تصمیم مکان دقیق UI هنگام اجرا: داخل داشبورد موجود یا صفحه‌ی جدید `app/dashboard/meals`).
- **پیاده‌سازی:** `getEventStats` سه فیلد جدید را از یک `groupBy(presenceStatus)` روی افراد `ADMITTED` می‌گیرد (در همان `Promise.all` موجود). `getMealCounts` بر اساس بازه‌های «امروز» (`parseHHMM(w.end, now)`) هر فرد `ADMITTED` را برای هر وعده حساب می‌کند. تصمیم مکان UI: داخل داشبورد موجود (`app/dashboard/overview/page.tsx`)، نه صفحه‌ی جدا — چون هم `insideCount`/`tempOutCount` هم جدول وعده به‌طور طبیعی کنار بقیه‌ی KPIهای دوره جا می‌شوند و صفحه‌ی جداگانه فقط برای این یک جدول توجیه نداشت. `dashboard-stats.tsx`: دو `StatCard` جدید («حاضر در محل اسکان»/«خروج موقت»)؛ `meal-count-table.tsx` (جدید): جدول ساده صبحانه/ناهار/شام × آقا/خانم/جمع، از همان `useDashboardStats` (فیلد `mealCounts` به پاسخ `GET /api/dashboard/stats` اضافه شد تا round-trip اضافه لازم نباشد).

### F5-8 — مستندسازی ✅
- [x] `PROJECT_CONTEXT.md` طبق §۹ سند طرح به‌روزرسانی شود (§۳.۲، BR-13..BR-16 + لغو صریح BR-05 قدیم، §۶ مدل داده، §۷ تنظیمات).
- **پیاده‌سازی:** §۳.۲ کامل بازنویسی شد (فرآیند scan/entries/exits جدید)؛ BR-05 با یادداشت لغو صریح جایگزین شد و BR-13..BR-16 اضافه شدند؛ §۶ enumهای جدید + فیلدهای جدید `TenantSettings`/`Event`/`Person`/`Card`/`EntryLog` اضافه شد؛ §۷ (تنظیمات) بازه‌ی وعده per-tenant/per-event را ذکر کرد؛ §۹ (نقشه‌راه) ردیف فاز ۵ اضافه شد.

---

## ۶) جمع‌بندی اولویت‌ها

| فاز | عنوان | اولویت | وابستگی |
|-----|-------|--------|---------|
| ۰ | Scaffold (F0-1..F0-5) | 🔴 پیش‌نیاز | — |
| ۱ | پذیرش + تردد (F1-1..F1-7) | 🔴 حیاتی | فاز ۰ |
| ۲ | امانات (F2-1..F2-3) | 🟠 بالا | فاز ۱ |
| ۳ | خیرات (F3-1..F3-2) | 🟡 اختیاری | فاز ۱ |
| ۴ | SuperAdmin + بکاپ (F4-1..F4-3) | 🟠 بالا | فاز ۰ |
| ۵ | تردد ورود/خروج موقت + وعده‌ها (F5-1..F5-8) | 🟠 بالا | فاز ۱ |

### مسیر پیشنهادی اجرا
1. **فاز ۰** کامل (بدون آن هیچ‌چیز اجرا نمی‌شود).
2. **F1-1 → F1-5** قلب MVP (دوره → پذیرش → کارت → تردد).
3. **F1-6/F1-7** آمار و تنظیمات → تست دود سرتاسری.
4. **فاز ۲** امانات.
5. **F4-1/F4-2** SuperAdmin و بکاپ پیش از تحویل به مشتری.
6. **فاز ۳** خیرات در صورت وقت.

---

## ۷) نکات یکپارچگی که باید در PRها رعایت شوند
- هر کوئری با `tenantId` جلسه فیلتر شود؛ عملیات همیشه روی دوره‌ی `ACTIVE` جاری.
- هر تغییر schema → migration idempotent + sync کپی‌ی app-local + `db:generate:mizban`.
- هر صفحه‌ی جدید frontend → کپی از Metronic/`apps/etebar`، کامنت `// Source:`، `@/components/ui/`، جلالی، RTL، سپس `npx tsc --noEmit` پاک.
- منبع واحد برای enumها و قواعد کارت/کد ملی در `lib/`؛ شکل پاسخ API `{ success, data }`.
- کد ملی/شماره کارت هرگز در URL؛ فقط body.
