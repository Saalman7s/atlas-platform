# ممیزی ۰۰ — نتیجه: کجا «رسمی/قراردادی/ارکان ثالث» یا کد پرسنلی شرط تطبیق عضو است

مبنا: جدول پیش‌پر کارت ۰۰ + سه جست‌وجوی خواسته‌شده + یک جست‌وجوی اضافه که ردیف تازه‌ای پیدا کرد.
تک‌تک ردیف‌های جدول با `sed -n`/`grep -n` روی فایل واقعی بازبینی شد.

## جدول (تأییدشده/تصحیح‌شده)

| # | فایل:خط | چه چیزی | حکم |
|---|---|---|---|
| ۱ | `apps/etebar/lib/validations/personnel-auth.ts:30-50` | `personnelVerifySchema = discriminatedUnion('mode')`؛ `CODE` کد پرسنلی (خط ۳۳) + نام (۳۵-۳۶) اجباری می‌کند | حذف — تأیید، شماره خط درست |
| ۲ | `apps/etebar/app/api/auth/personnel/verify/route.ts:38-39` | `identifierWhere`: `CODE` ⇒ `{ personnelCode: parsed.data.personnelCode }`، `NATIONAL` ⇒ `{ nationalCode }` — بدون `organizationId`، مطابقت رشته‌ای خام | **حذف — علت محتمل گزارش production (تصحیح خط: ۳۸-۳۹ نه ۳۸-۴۱)** |
| ۳ | همان فایل، خط ۴۷ | `if (!personnel \|\| !personnelNameMatches(...))` — نبود تطابق نام هم باعث ۴۰۴ `PERSONNEL_NOT_FOUND` می‌شود | حذف — تأیید |
| ۴ | `apps/etebar/lib/utils/personnel-name-match.ts:3` | تابع `personnelNameMatches`؛ تنها importer‌اش همان خط ۵ و ۴۷ فایل بالا (تأیید با grep) | حذف (فایل بلااستفاده می‌شود) — تأیید |
| ۵ | `apps/etebar/app/(auth)/register/personnel/step-1/page.tsx:30-33` | `MODE_OPTIONS` = «پرسنل رسمی یا قراردادی» (`CODE`) / «پرسنل ارکان ثالث» (`NATIONAL`) | حذف — تأیید |
| ۶ | همان فایل، خط ۲۰۸-۲۳۲ (کارت نوشته بود ۲۰۶-۲۳۴؛ محدودهٔ واقعی فیلدها ۲۰۸ کد پرسنلی، ۲۲۷-۲۳۲ نام/نام‌خانوادگی) | فیلد کد پرسنلی + نام + نام‌خانوادگی در فرم ثبت‌نام عضو | حذف — تأیید (شماره خط تقریبی درست بود) |
| ۷ | `apps/etebar/app/(auth)/register/personnel/retired/step-1/page.tsx:38-44` | `firstName/lastName/nationalCode/personnelCode` state ورودی کاربر در فرم بازنشسته | حذف (کل مسیر، کارت ۰۴/۰۸) — تأیید |
| ۸ | `apps/etebar/lib/validations/personnel-auth.ts:79-87` | `retiredPersonnelCreateSchema`: `firstName/lastName` اجباری، `personnelCode` اختیاری | حذف — تأیید، شماره خط درست |
| ۹ | `apps/etebar/app/api/auth/personnel/retired/create/route.ts:57-62 (دوپلیکیت personnelCode)، ۹۶-۱۰۸ (نوشتن firstName/lastName/personnelCode)` | تطبیق/یکتایی با `personnelCode` + نوشتن نام ورودی کاربر روی رکورد | حذف (منطق ساختش به کارت ۰۶ منتقل می‌شود) — تأیید با تصحیح خط (کارت نوشته بود ۵۸-۶۳،۹۶-۱۱۲؛ واقعی ۵۷-۶۲ و ۹۶-۱۰۸) |
| ۱۰ | `apps/etebar/lib/validations/auth.ts:23-24,37-49` | `registerSchema`: `employmentType` اجباری (۲۴) + رفاین «کد پرسنلی برای رسمی/قراردادی الزامی» (۳۷-۴۸) | حذف — تأیید، شماره خط دقیقاً درست — مسیرش مرده است (ردیف ۱۱) |
| ۱۱ | `apps/etebar/app/api/auth/register/route.ts:1-42` | route **زنده و قابل‌فراخوانی مستقیم** است؛ `User` بی `role`/`organizationId` می‌سازد؛ `app/(auth)/register/page.tsx` کلاینت را به `/login` ری‌دایرکت می‌کند ولی خود API حذف نشده | حذف — تأیید؛ کامنت صفحهٔ `register/page.tsx` (خط ۳-۸) این را خودش تأیید می‌کند: «ثبت‌نام عمومی غیرفعال شد ... این صفحه یک باگ امنیتی داشت» |
| ۱۲ | `apps/etebar/app/api/auth/identify/route.ts:20` | `db.user.findFirst({ where: { phone } })` — بی ربط به نوع استخدام | بماند — تأیید |
| ۱۳ | `apps/etebar/app/api/auth/personnel-link/route.ts:22-25` | جستجو با `Personnel.mobile` برای سوییچر پنل مدیر/شخصی | بماند — تأیید |
| ۱۴ | `apps/etebar/app/api/personnel/me/identity/verify/route.ts` | احراز دوباره در پروفایل — با کد ملی/تاریخ تولد/موبایل خود رکورد، بی نوع استخدام یا کد پرسنلی | بماند — تأیید |
| ۱۵ | `apps/etebar/app/dashboard/my-shares/complete-profile/_components/identity-verification-card.tsx` | کارت احراز هویت عضو — بی نوع استخدام/کد پرسنلی | بماند — تأیید |
| ۱۶ | `edit-work-info.tsx:196-233` · `personnel-form.tsx:208-215` (کارت نوشته بود ۱۳۳,۲۱۵؛ خط ۱۳۳ واقعی توضیح کد ملی ارکان ثالث است، نه employmentType — نزدیک‌ترین خطوط واقعی `employmentType` در این فایل ۸۷,۲۰۸-۲۱۵) | انتخاب `employmentType` در فرم **مدیر** | بماند — داده‌ی مدیر — تأیید با تصحیح خط ۱۳۳→۸۷/۲۰۸ |
| ۱۷ | `apps/etebar/lib/personnel/roster-import/plan-list.ts:16-29` | `EMPLOYMENT_TYPE_FOR_LIST` نگاشت نوع لیست → `employmentType` در ورود لیست کارکنان | بماند — داده‌ی مدیر — تأیید، شماره خط درست |
| ۱۸ | `apps/etebar/app/api/shares/{route,bulk-import,needs-correction,purchases}` | `personnelCode` فقط برای نمایش/ستون ورود دسته‌ای (نه شرط جستجوی هویت عضو) | بماند — تأیید |
| ۱۹ | `apps/etebar/lib/shares/cooperative-export.ts:75-77,107-118` | خروجی اتاق تعاون از `registry*` استفاده می‌کند (تصمیم ۴) | بماند — تأیید، بدون کارت لازم |
| ۲۰ | `apps/etebar/lib/identity/apply-verification.ts:62-66` (کارت نوشته بود ۶۰-۶۷) | `registry*` خام نوشته می‌شود، `firstName/lastName` نرمال‌شده (`normalizedRegistryNames`) | بماند — تأیید با تصحیح خط |

## ردیف تازهٔ پیداشده (جا افتاده بود)

| # | فایل:خط | چه چیزی | حکم |
|---|---|---|---|
| ۲۱ | `apps/etebar/app/(auth)/register/actions.ts:1-96` | `registerAction` (`"use server"`) — همان `registerSchema` (ردیف ۱۰) را مصرف می‌کند، `Personnel` با `employmentType` و یکتایی `personnelCode` خام می‌سازد. `grep -rn "registerAction" apps/etebar` فقط تعریف را نشان می‌داد — **هیچ importer‌ای ندارد** (مسیر UI به `/login` ری‌دایرکت می‌شود، کارت ۰۸ هم این مسیر را لمس نمی‌کند چون فقط `register/route.ts` و `validations/auth.ts` را می‌گیرد) | حذف — مردهٔ دیگری در همان خانواده؛ **کارت ۰۸ باید `actions.ts` را هم به مسیرهای مالکیتی‌اش اضافه کند، چون فقط `route.ts` و `lib/validations/auth.ts` دارد** |

## جست‌وجوهای خواسته‌شده (خام)

```
$ grep -rn "employmentType" apps/etebar/app/api apps/etebar/app/(auth)
```
نتیجه: `installments/settlement`, `personnel/route.ts`, `personnel/[id]/route.ts`,
`personnel/bulk-import/route.ts`, `credits/bulk-import/route.ts`, `shares/stats/route.ts` —
همه دادهٔ مدیر/گزارش (ردیف‌های بماند، جدول بالا یا خارج از دامنهٔ کارت‌های ۰۲-۰۸). و
`register/page.tsx` (کامنت) + `register/actions.ts` (ردیف ۲۱ تازه).

```
$ grep -rn "personnelCode" apps/etebar/app/api/auth apps/etebar/app/api/personnel/me apps/etebar/app/dashboard/my-shares
```
نتیجه: فقط در `auth/personnel/verify/route.ts:39` و `auth/personnel/retired/create/route.ts:30,58,60,99,107` —
هیچ‌کدام در `personnel/me` یا `dashboard/my-shares` (مطابق ردیف‌های ۱۴/۱۵ بماند).

```
$ grep -rn "mode: 'CODE'|'NATIONAL'" apps/etebar
```
نتیجه: `register/personnel/step-1/page.tsx:28,32`، `lib/validations/personnel-auth.ts:42`،
و سه فایل فیکسچر `scripts/e2e-phase-a/{flow,deadline}.mjs` که از `mode: 'CODE'` با فیکسچر B استفاده
می‌کنند — این‌ها فیکسچر تست‌اند؛ کارت ۰۹ وقتی مسیر `CODE` حذف شد باید این فراخوانی‌ها را هم به‌روزرسانی
کند (یادداشت برای ۰۹، نه حکم حذف/بماند چون کد تست است نه مسیر تطبیق عضو).

## حکم سه‌حالته روی فرضیهٔ گزارش production

**REAL.**

مکانیزم، با فایل:خط:
- `apps/etebar/app/api/auth/personnel/verify/route.ts:38-39`:
  ```
  const identifierWhere = parsed.data.mode === 'CODE'
    ? { personnelCode: parsed.data.personnelCode }
    : { nationalCode: parsed.data.nationalCode }
  ```
  وقتی کاربر «رسمی/قراردادی» را انتخاب می‌کند (`mode=CODE`)، جستجوی `Personnel` **فقط** با
  `personnelCode` انجام می‌شود (`db.personnel.findFirst({ where: { ...identifierWhere, deletedAt: null } })`,
  خط ۴۳-۴۴) — نه با `nationalCode`، نه با `organizationId` scoped، و بدون نرمال‌سازی.
- در `apps/etebar/lib/validations/personnel-auth.ts:33`، فیلد `personnelCode` فقط
  `z.string().min(1).max(20)` است — بر خلاف `nationalCodeField` (خط ۸-۱۳) که نرمال‌سازی/اعتبارسنجی
  اختصاصی دارد، `personnelCode` هیچ `trim`/نرمال‌سازی رقمی ندارد.
- نتیجه: اگر کد پرسنلی واردشده توسط کاربر با مقدار ذخیره‌شده در ستون `Personnel.personnelCode`
  (که طبق `@@unique([organizationId, personnelCode])` در `schema.prisma:408` فقط در سطح سازمان
  یکتاست، نه کل جدول) از نظر فاصلهٔ خالی/صفر ابتدایی/قالب‌بندی دقیقاً یکسان نباشد — که وقتی کد از
  ایمپورت اکسل (`lib/personnel/roster-import/*`) آمده و کاربر آن را از روی کارت/فیش حقوقی دستی تایپ
  می‌کند رایج است — `findFirst` چیزی برنمی‌گرداند و مسیر به ۴۰۴ `PERSONNEL_NOT_FOUND` می‌رسد؛ دقیقاً
  همان رفتاری که گزارش production توصیف می‌کند («انتخاب رسمی + کد پرسنلی ⇒ جستجو با
  `personnelCode` ⇒ ردیف پیدا نشد»).
- این مسیر با تصمیم‌های سعید در `PACK.md` بند ۱ (فرم ثبت‌نام فقط سه فیلد، جستجو فقط با کد ملی)
  به‌طور کامل حذف می‌شود — کارت ۰۲ جایگزین `personnelVerifySchema`/`identifierWhere` را می‌سازد.

## یادداشت برای کارت‌های ۰۲/۰۴

- کارت ۰۲ باید مطمئن شود جستجوی تازه (فقط کد ملی) `organizationId` را هم در نظر بگیرد یا نه — جدول
  فعلی `personnelCode` را سازمان‌محور یکتا می‌کند (`@@unique([organizationId, personnelCode])`) اما
  `nationalCode` ظاهراً در هیچ `@@unique` چندسازمانی دیده نشد؛ اگر بیش از یک `organization` در دادهٔ
  production وجود دارد، جستجوی تک‌فیلدی با `nationalCode` بدون `organizationId` می‌تواند به ابهام/برخورد
  بین دو سازمان بیانجامد — بررسی مجزا لازم است (خارج از دامنهٔ ممیزی ۰۰).
- کارت ۰۴ (حذف صفحه‌های `retired/`) باید `apps/etebar/app/(auth)/register/personnel/retired/step-1/page.tsx`
  را حذف کند (ردیف ۷) — تأیید شد که این فایل دقیقاً همان مسیر خواستهٔ کارت است.
- **پیشنهاد به مدیر کارت ۰۸:** مسیرهای مالکیتی کارت ۰۸ را با `apps/etebar/app/(auth)/register/actions.ts`
  تکمیل کند (ردیف ۲۱ بالا) — در غیر این صورت یک سرور-اکشن مرده با همان الگوی امنیتی معیوب
  (`employmentType`/`personnelCode` خام، بی `role`) در مخزن باقی می‌ماند، درست کنار `route.ts` که
  همان کارت حذفش می‌کند.

## محدودیت‌ها

- فقط خواندن فایل انجام شد؛ هیچ مرورگر/دیتابیسی لمس نشد (طبق `must`).
- تعداد فراخوانی ابزار استفاده‌شده: ~۱۳ (زیر سقف ۲۵).
