# کارت — نقش PERSONNEL به API ی مدیریتی پرسنل دسترسی دارد (امنیتی، اولویت ۱)

> کشف: ETB-M4، تست سرتاسری dev، ۱۴۰۵/۰۸/۰۴. **رفع نشده** — بزرگ‌تر از رفع درجا (نیاز به ممیزی همه‌ی routeها).

## مشاهده (dev، سنجیده)

با نشست یک عضو عادی (`role: PERSONNEL`، ورود با OTP):

| درخواست | انتظار | واقعی |
|---|---|---|
| `POST /api/personnel` (ساخت پرسنل) | 403 | **201** — رکورد ساخته شد |
| `GET /api/personnel` (فهرست) | 403 | **200** — فهرست پرسنل سازمان، با کد ملی و موبایل |

علت: `apps/etebar/app/api/personnel/route.ts` در `GET`/`POST` فقط `getServerSession` می‌خواند و نقش را نمی‌سنجد؛
`proxy.ts` فقط «وجود کوکی نشست» را چک می‌کند. بازتولید: `apps/etebar/scripts/e2e-phase-a/authz.mjs`.

## اثر روی production

ثبت‌نام عمومی اعضا باز است (حدود ۳۳۰۰ عضو فعال از فهرست bazaar وارد شده، ETB-M3) ⇒ هر عضو ثبت‌نام‌کرده
می‌تواند کد ملی/موبایل همه را بخواند. همین الگو احتمالاً در `[id]`، `bulk-import`، `roster-import`، `normalize`
و routeهای دیگر هست — و کنار یافته‌ی قبلی `app/api/files/[...path]` (ROADMAP، «اولویت ۱ امنیتی»).

## کار

1. فهرست همه‌ی `app/api/**/route.ts` که `requireRole`/چک نقش ندارند (`grep -L "requireRole\|FULL_ACCESS_ROLES\|ADMIN_ROLES"`) و جدا کردن routeهای self-service (`/me`، `shares/me`، `shares/purchase`، `upload`).
2. افزودن `requireRole([...])` به routeهای مدیریتی (الگو: `app/api/settings/route.ts`).
3. تست: `authz.mjs` باید 403 بدهد؛ پنل مدیر و پنل شخصی پرسنل با Playwright سالم بمانند.
4. deploy فقط با تأیید سعید.

## رفع (ETB-M5، ۱۴۰۵/۰۸/۰۵)

ممیزی هر ۱۲۸ `app/api/**/route.ts`. نقش‌های مشترک در `apps/etebar/lib/authz/roles.ts` (`FULL_ACCESS_ROLES` =
همان الگوی تکرارشده‌ی ۱۵+ فایل قدیمی‌تر، `FINANCE_ADMIN_ROLES`، `FINANCIAL_REPORT_ROLES`،
`SUPER_ADMIN_ONLY_ROLES`، `IMPORT_LOG_ROLES`، `SUPPLIER_LIST_ROLES`).

**شمارش:** ۳۳ route از قبل چک نقش داشتند (پیش‌زمینه بود) · ۳۶ route خودِ کاربر را scope می‌کردند
(self-service — بدون تغییر، فقط راستی‌آزمایی) · **۵۰ route تغییر کرد** (نقش اضافه شد؛ ۲ مورد از آن‌ها
scoping سازمانی هم نداشتند و اضافه شد) · ۳ route زیرساختی بدون چک نقش ماندند (`health`، `auth/*`،
`shares/payment-callback`) — طبق تعریف کارت «public».

| کلاس | نمونه route | قبل | بعد |
|---|---|---|---|
| کشف اصلی کارت | `personnel` GET/POST | بدون چک نقش، org-scope سست (POST اگر session بی‌سازمان بود، اولین سازمان دیتابیس را برمی‌داشت) | `FULL_ACCESS_ROLES`؛ fallback حذف شد |
| پرسنل/جزئیات دیگران | `personnel/[id]` (GET/PUT/PATCH/DELETE)، `[id]/credits`، `[id]/installments`، `[id]/introductions`، `[id]/credit-info` | بدون چک نقش (credit-info حتی بدون فیلتر سازمان و با `params` بدون await) | `FULL_ACCESS_ROLES` + فیلتر سازمان |
| اعتبار/اقساط/معرفی‌نامه | `credits` (GET)، `credits/[id]`، `credits/bulk-status`, `credits/stats`, `installments*`, `introductions*`, `introduction-requests/stats` | بدون چک نقش (POST `credits` دوحالتی ماند) | `FULL_ACCESS_ROLES` |
| مالی محدودتر (بدون OPERATOR) | `contracts*`, `promotions*`, `revenues`, `expenses*` | بدون چک نقش؛ `expenses/[id]`، `expenses/stats` حتی بدون فیلتر سازمان (جمع کل همه‌ی سازمان‌ها) | `FINANCE_ADMIN_ROLES` (+فیلتر سازمان برای expenses) |
| گزارش مالی | `profit-loss`, `profit-loss/monthly` | بدون چک نقش | `FINANCIAL_REPORT_ROLES` (شامل OPERATOR) |
| چندتناتی | `organizations`, `organizations/[id]` | بدون چک نقش (GET همه‌ی سازمان‌های پلتفرم به هر کاربر) | `SUPER_ADMIN_ONLY_ROLES` |
| گزارش ورود/دیباگ | `import-logs*`, `debug/import-log` | بدون چک نقش (`debug/import-log` هم بدون فیلتر سازمان) | `IMPORT_LOG_ROLES` (+فیلتر سازمان) |
| فروشگاه‌ها | `suppliers` GET/POST، `suppliers/[id]` | بدون چک نقش | GET=`SUPPLIER_LIST_ROLES` (+ SUPPLIER فقط رکورد خودش در `[id]`)، POST/PUT/DELETE=`FULL_ACCESS_ROLES` |
| ورود دسته‌ای/تسویه | `supplier-import`, `supplier-settlement*`, `organizational-units` | بدون چک نقش | `FULL_ACCESS_ROLES` |
| داشبورد | `dashboard`, `dashboard/stats` | بدون چک نقش (KPI سازمانی کامل به PERSONNEL) — خود صفحه‌ی `/dashboard/overview` از قبل درست scope می‌کرد، این API مستقل و بلااستفاده در فرانت بود | `FULL_ACCESS_ROLES` |
| آمار خرید اعتباری | `purchase-requests/stats` | فقط org-scope (نه role-scope؛ SUPPLIER/PERSONNEL آمار کل سازمان را می‌دیدند) | هم‌راستا با `GET /api/purchase-requests`: PERSONNEL→خودش، SUPPLIER→فروشگاه خودش، بقیه→`FULL_ACCESS_ROLES` |
| فایل‌ها | `files/[...path]` | **بدون هیچ چک نشستی در خود route** (فقط `proxy.ts`، یک نقطه‌ی شکست)؛ بدون چک مالکیت روی هیچ باکتی | چک نشست مستقل در route + چک مالکیت دیتابیسی برای باکت `personnel` (fail-closed). باکت‌های دیگر (`contracts`/`invoices`/`documents`/`suppliers`/`payroll-assets`) دست‌نخورده ماند |

## تصمیم‌هایی که بدیهی نبود

- **`FULL_ACCESS_ROLES` به‌جای ماتریس `config/menu.ts`:** کد واقعی (۱۵+ فایل محافظت‌شده‌ی قبلی) همه‌جا
  `['SUPER_ADMIN','ADMIN','OPERATOR','ORGANIZATION_ADMIN']` است، نه دقیقاً نمایش سایدبار منو (که
  `ORGANIZATION_ADMIN` را برای «کارکنان» نشان نمی‌دهد). از الگوی کد پیروی شد تا دسترسی مشروع
  `ORGANIZATION_ADMIN` که از قبل جاهای دیگر داشت نشکند.
- **`suppliers/[id]` GET:** SUPPLIER باید پروفایل خودش را ببیند (صفحه‌ی جزئیات فروشگاه با
  `requireRole(['SUPER_ADMIN','ADMIN','SUPPLIER'])` از قبل همین را فرض می‌کرد) — چک مالکیت با
  `mobile`/`phone` == `user.phone` اضافه شد؛ PUT/DELETE فقط مدیریت (فرم ویرایش فروشگاه چک نقش
  صفحه‌ای نداشت، یعنی این API تنها خط دفاعی بود).
- **`purchase-requests/stats`:** باید هم‌راستا با `GET /api/purchase-requests` (که از قبل
  self-scoping per-role داشت) می‌شد، نه یک `requireRole` تخت — وگرنه صفحه‌ی مشترک مدیر/SUPPLIER
  می‌شکست یا SUPPLIER آمار کل سازمان را می‌دید.
- **`dashboard`/`dashboard/stats`:** هیچ fetch فرانتی به این دو API پیدا نشد (صفحه‌ی overview مستقیم
  از `getDashboardData` سرور-ساید استفاده می‌کند) — محدود به `FULL_ACCESS_ROLES` چون نه self-service
  واقعی دارند نه مصرف‌کننده‌ای که بشکند.
- **`files/[...path]`:** رفع کامل (نگاشت مدل/باکت + migration کلید فایل به `randomUUID`) بزرگ‌تر از این
  کارت است و طبق خودِ ROADMAP «تصمیم با کاربر» — فقط باکت `personnel` (موضوع این کارت) چک مالکیت گرفت؛
  بقیه باز ماند، پایین یادداشت شده.
- **`users` (`/api/users`, `/api/users/[id]`):** از قبل فقط `SUPER_ADMIN` (نه `ADMIN` که منو نشانش
  می‌دهد) — ناهماهنگی UX موجود، نه حفره‌ی تازه؛ دست نخورد (محدودتر از لازم امن‌تر از ریسک گسترش دامنه است).

## باز ماند

- **`files/[...path]` باکت‌های `contracts`/`invoices`/`documents`/`suppliers`/`payroll-assets`** —
  هنوز فقط «واردشده بودن» کافی است، چک مالکیت ندارند؛ طبق ROADMAP نیاز به کارت جدا (نگاشت
  مدل/باکت + migration کلید فایل).
- **۴ صفحه‌ی `app/dashboard/**/page.tsx` که مستقیم از DB می‌خوانند، نه از API:** `revenues/page.tsx`،
  `contracts/report/page.tsx`، `credits/report/page.tsx`، `reports/financial/page.tsx` — همه فقط
  `requireAuth()` (ورود، نه نقش) دارند و aggregate مالی سازمان را به هر کاربر واردشده می‌دهند؛ چون
  مسیر API را دور می‌زنند، رفع این کارت (محدود به `app/api/**/route.ts`) آن‌ها را نمی‌بندد. خارج از
  مسیرهای این کارت — کارت جدا لازم است.
- **`users` API محدودتر از منو** (بالا) — یادداشت شد، رفع نشد (خارج از دامنه‌ی امنیتی این کارت).
