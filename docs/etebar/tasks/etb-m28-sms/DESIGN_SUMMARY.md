# ETB-M28 — طراحی پیامک اعتبار (خلاصه برای ۰۴)

مرجع میزبان: `docs/mizban/features/EVENT_REPORT_SURVEY_SMS.md` · کارت‌ها: [`PACK.md`](./PACK.md)
اعتبار یک شرکت است و مدل مستأجر ندارد ⇒ هرچه در میزبان per-tenant بود، این‌جا **یک ردیف سراسری** است.

## ۱. مدل داده (اسکیمای کانونیک `prisma/etebar/schema.prisma`)

| مدل | کار | نکته |
|---|---|---|
| `SmsSetting` | یک ردیف سراسری: `provider`، `apiKeyEnc`، `lineNumber`، `templates Json` (نگاشت موضوع→شناسهٔ قالب)، `devMode Boolean?` | یکتایی با `scope String @unique @default("global")` (همان عادت `SystemSetting`)؛ همهٔ خواندن/نوشتن `upsert` روی همین `scope` |
| `SmsCampaign` | کمپین: `title`، `purpose`، `templateId` (snapshot)، `audience Json` (توصیف انتخاب، برای سابقه)، `status`، شمارنده‌های `total/sent/failed/skipped`، `dryRun` | `SmsCampaignStatus { DRAFT RUNNING PAUSED DONE CANCELLED }` |
| `SmsCampaignRecipient` | یک ردیف به ازای هر گیرنده: `mobile`، `personnelId?`، `status`، `providerMessageId`، `error`، `sentAt` | `@@unique([campaignId, mobile])` ⇒ تکرار ناممکن؛ رابطهٔ واقعی به کمپین با `onDelete: Cascade` |
| `Personnel.smsOptOut` | ستون تازه، `default(false)` | ⏳ سؤال ۱ |

`personnelId` **کلید خارجی ندارد** — دقیقاً مثل `Share.personnelId` و `IdentityBatch` در همین اسکیما. دلیلش
این است که افزودن رابطه به `Personnel` یعنی دست‌زدن به مدلی که پنج فیچر دیگر می‌خوانند.
migration دست‌نویس و idempotent است (`CREATE TABLE IF NOT EXISTS`، `ADD COLUMN IF NOT EXISTS`، گارد
`DO $$ … duplicate_object …` برای enum) — الگو از `20260913120100_add_identity_verification`.

## ۲. کلید API — نگهداری امن

- در DB فقط به شکل رمزشده: `SmsSetting.apiKeyEnc` با AES-256-GCM، قالب `encv1:<iv>:<tag>:<ciphertext>`.
- کلید رمزنگاری از `ETEBAR_SMS_ENC_KEY` (≥۳۲ کاراکتر). در production نبودنش **خطا** می‌دهد؛ در dev هشدار و
  کلید توسعه‌ای. ⚠️ **چرخاندن این کلید، کلید پیامک ذخیره‌شده را ناخوانا می‌کند** ⇒ بعد از چرخش باید در پنل
  دوباره وارد شود. به هر چهار جا اضافه می‌شود: سه `.env*.example` و دو compose ی production.
- helper در `apps/etebar/lib/sms/crypto.ts` نوشته می‌شود، نه import از `@atlas/crypto` — آن پکیج در
  `apps/etebar/package.json` نیست و افزودنش `pnpm install` می‌خواهد؛ قالب سیمی عیناً همان است تا اگر بعداً
  یکی شدند، متن رمزشده از هر دو طرف خوانده شود. سابقهٔ همین تصمیم: `apps/smart-org/lib/ai/crypto.ts`.
- در UI فیلد **فقط‌نوشتنی** است: `type=password`، پاسخ API فقط `apiKeySet: boolean` و `apiKeyMasked`
  (`first4 + ******** + last4`). ارسال خالی = «کلید قبلی را دست نزن». نه در لاگ، نه در خطا، نه در prop.
- جدول جدا از `SystemSetting` ماند **به همین دلیل**: `GET /api/settings` عمومی همهٔ مقدارهای
  `SystemSetting` را به کلاینت می‌دهد؛ کلید پیامک هرگز نباید در آن پاسخ باشد.

## ۳. ترتیب حل پیکربندی (سازگاری به عقب — دروازهٔ انتشار)

1. **پروایدر:** ردیف DB با کلید ناخالی ⇒ از DB. وگرنه `createAppSMSProvider('etebar')`، یعنی **همان رفتار
   امروز با `ETEBAR_SMS_*`**.
2. **شناسهٔ قالب هر موضوع:** `templates[purpose]` اگر عدد مثبت باشد ⇒ وگرنه متغیر محیطی همان موضوع
   (نگاشت در `lib/constants/sms.ts`) ⇒ وگرنه `null` و همان «یک خط لاگ و خروج» امروز.
3. **devMode:** `settings.devMode ?? (ETEBAR_SMS_DEV_MODE !== 'false')` — پیش‌فرض روشن، مثل امروز.

⇒ با ردیف خالی، OTP و پیامک تأیید/رد ثبت‌نام و خرید سهم و یادآوری **بدون تغییر** کار می‌کنند.

🔴 **یافتهٔ مهم بازبینی:** `sendVerify` در `@atlas/sms` به `devMode` اعتنا نمی‌کند (فقط `sendOTP` و
`sendBulk` کوتاه می‌شوند). همهٔ پیامک‌های فعلی اعتبار `sendVerify`اند ⇒ **امروز در dev هم واقعاً ارسال
می‌شود** اگر کلید ست باشد. کارت ۰۲ این را پیش از نوشتن هر کد کمپین درست می‌کند.

## ۴. انتخاب گیرنده — «کاملاً انعطاف‌پذیر»

سه حالت در یک ساختار: `FILTER` · `MANUAL` (انتخاب دستی با چک‌باکس) · `UNION` (اجتماع این دو).
همیشه و بی‌قید: `deletedAt: null`، `mobile != null`، دامنهٔ سازمان، و `smsOptOut: false`.
حذف تکراری بر مبنای **شماره**، نه شناسهٔ پرسنل.

| فیلتر | فیلد پشتیبان در اسکیما |
|---|---|
| جستجوی متنی (نام، کد پرسنلی، کد ملی، موبایل) | `buildPersonFieldsOr` در `lib/search/prisma-search.ts` |
| وضعیت | `Personnel.status` (`PersonnelStatus`) |
| نوع استخدام | `Personnel.employmentType` (`EmploymentType`) |
| نوع رسمی (قدیم/بند واو/بند دال) | `Personnel.permanentType` (`PermanentType`) |
| شاغل / بازنشسته | `Personnel.employmentStatus` (`EmploymentStatus`) |
| واحد سازمانی | `Personnel.organizationalUnitId` |
| شهر محل خدمت | `Personnel.workCity` |
| جنسیت | `Personnel.gender` |
| لیست حضور (رسمی/مستقیم/پیمانکاری/حذف‌شده) | `rosterFilterWhere` → `rosterStatus` + `rosterListType` |
| حضور و غیاب | `attendanceFilterWhere` → `attendanceStatus` |
| احراز هویت | `identityFilterWhere` → `identityVerifiedAt`/`mobileVerifiedAt`/`identityReviewStatus` |
| تأیید ثبت‌نام خارج از فهرست | `Personnel.registrationApprovalStatus` |
| نام پیمانکار | `Personnel.contractorName` |
| **گروه:** سهامداران تأییدشده | `Share.membershipNumber != null` ⇒ فهرست `personnelId` |
| **گروه:** سهامدار در انتظار تأیید | `Share.membershipNumber == null` |
| **گروه:** پروفایل تأییدنشده | `Personnel.profileConfirmedAt: null` |
| انتخاب دستی | فهرست `personnelIds[]` از چک‌باکس‌های جدول |

⚠️ گروه‌های سهامداری **دو پرس‌وجو**اند، چون `Share` رابطهٔ Prisma به `Personnel` ندارد (فقط `personnelId`
به‌صورت اسکالر — کامنت موجود در `app/api/shares/route.ts`). هیچ فیلدی ساخته نشده؛ هر سطر این جدول در
اسکیمای امروز هست.

## ۵. موتور ارسال

صف نداریم (`bullmq` در اعتبار نصب نیست) و لازم هم نیست: الگوی موجود **استعلام دسته‌ای** عیناً تکرار
می‌شود (`lib/shares/identity-batch.ts` + `api/shares/identity-batch/[id]/next`). هر `POST .../next` ده
گیرنده را می‌فرستد، ردیف هرکدام را `SENT`/`FAILED` می‌کند، شمارنده‌ها را جلو می‌برد و `done` برمی‌گرداند؛
صفحه تا پایان حلقه می‌زند. بستن صفحه = توقف، و از صفحهٔ جزئیات «ادامه». گارد compare-and-set جلوی
پردازش هم‌زمانِ دو صفحه را می‌گیرد. خطای پروایدر فقط همان گیرنده را می‌سوزاند.
دو مسیر «ارسال نمی‌شود»: `dryRun` کمپین (هیچ فراخوانی پروایدر، `providerMessageId='dry-run'`) و
`devMode` خودِ پروایدر (کارت ۰۲).

## ۶. دسترسی

تنظیمات و کمپین (ساخت، مشاهده، ارسال) فقط `SUPER_ADMIN` و `ADMIN` — همان `allowedRoles` ی صفحهٔ
تنظیمات امروز و همان قاعدهٔ ADMIN-only میزبان. دلیلش این است که فهرست گیرندگان **شمارهٔ شخصی همهٔ
کارکنان** است؛ در UI هم شماره پیش‌فرض ماسک است. ⏳ سؤال ۲ می‌تواند `OPERATOR` را اضافه کند.

## ۷. چهار سؤالی که باید شما تصمیم بگیرید (در کارت‌ها به‌صورت `TODO(ETB-M28-Qn)` علامت خورده)

| # | سؤال | پیشنهاد من (پیش‌فرض پیاده‌شده) |
|---|---|---|
| ۱ | انصراف از پیامک انبوه: ستون `smsOptOut` روی پرسنل باشد و کمپین‌ها همیشه ردش کنند؟ | **بله** — ستون باشد، کمپین رد کند، پیامک تراکنشی (OTP، تأیید خرید) بی‌اثر از آن |
| ۲ | چه کسی اجازهٔ ارسال دارد؟ | فقط `SUPER_ADMIN` + `ADMIN` |
| ۳ | سقف گیرنده و تأیید اعتبار | سقف سخت ۲۰۰۰ در هر کمپین؛ بالای ۱۰۰ گیرنده تأیید دوم با تایپ تعداد |
| ۴ | ساعات سکوت | ارسال ۰۸:۰۰–۲۱:۰۰ تهران؛ خارج از آن با تیک صریح مدیر قابل عبور |

## ۸. موج‌ها

| موج | کارت‌ها |
|---|---|
| ۱ | ۰۱ اسکیما+migration ∥ ۰۲ گارد devMode + کلید رمزنگاری |
| ۲ | ۰۳ رمزنگاری + ثابت‌ها + zod + ترتیب حل |
| ۳ | ۰۴ API تنظیمات + انتقال پنج فرستندهٔ فعلی روی resolver |
| ۴ | ۰۵ تب تنظیمات ∥ ۰۶ گیرنده‌ها + موتور + API کمپین |
| ۵ | ۰۷ صفحات کمپین ∥ ۰۸ منو + فهرست مستندات |
| ۶ | ۰۹ تنها تست مرورگری فاز |

## ۹. دو نکتهٔ محیطی که روی کارت‌ها اثر گذاشت

- **`vendor/metronic/` در این کلون وجود ندارد** (در `.gitignore`). پس هیچ کارتی مسیر vendor را به‌عنوان
  مبدأ کپی نام نمی‌برد و هیچ کارتی `impl-metronic` نیست؛ هر کارت UI از یک صفحهٔ **موجودِ** اعتبار که خودش
  از Metronic آمده کپی می‌کند (تبلیغات برای لیست/جدول/فرم، `credits-table` برای جدول انتخابی،
  `identity-batch-panel` برای نوار پیشرفت).
- **سوئیت تست اعتبار امروز سبز نیست:** `npx vitest run` روی همین شاخه `17 failed (30)` می‌دهد — ۱۷ فایل
  اصلاً import نمی‌شوند (`@atlas/excel-import`، `@atlas/kyc/utils` در vitest حل نمی‌شوند)، ۱۶۲ تست پاس
  می‌شود. بی‌ربط به این فاز است، ولی یعنی شرط پذیرش هیچ کارتی «کل سوئیت سبز» نیست؛ هر کارت فایل spec
  خودش را نام می‌برد.
