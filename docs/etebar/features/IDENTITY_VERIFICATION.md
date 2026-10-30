# احراز هویت پرسنل با زحل (ثبت احوال + شاهکار) + لیست کارکنان و غیبت

**تاریخ ایجاد:** ۱۴۰۵/۰۶/۲۲
**وضعیت:** **پیاده‌سازی شد (dev)** — فازهای ۱ تا ۶ (پکیج‌های هسته، دیتابیس، ورود لیست کارکنان و
غیبت، سرور احراز هویت، UI، تست/ممیزی مستقل) پیاده‌سازی و تأیید شدند — چک‌لیست بخش ۹. فاز ۷
(استقرار روی سرور on-prem با زحل واقعی) باز است — نیاز به توکن/شارژ/IP نهایی زحل دارد، چک‌لیست
آماده در §۹. فاز ۸ (این به‌روزرسانی مستندات) همین‌جاست.
**اولویت:** بالا (الزام اتاق تعاون)
**مصرف‌کنندهٔ اول:** `apps/etebar` · **مصرف‌کنندهٔ دوم (نامزد):** `apps/mizban` (پذیرش مهمان با کد ملی)

---

## ۰. خلاصه

اتاق تعاون می‌خواهد مطمئن باشد اطلاعات هر خریدار سهم با ثبت احوال یکی است، شماره موبایلش
**به نام خودش** است، و فقط کارکنانِ حاضرِ آخرین لیست رسمی شرکت سهم می‌خرند. اگر امروز درست
نشود، بعداً باید فرم‌ها دستی دوباره جمع شوند.

| نیاز | راه‌حل |
|---|---|
| موبایل به نام خود فرد باشد | سرویس **شاهکار** زحل — `POST /services/inquiry/shahkar` (`national_code`, `mobile` → `matched`) |
| اطلاعات هویتی از ثبت احوال | **استعلام اطلاعات هویتی** زحل — `POST /services/inquiry/national_identity_inquiry` (`national_code`, `birth_date` جلالی → `matched`, نام، نام خانوادگی، نام پدر، `alive`) |
| فقط کارکنان آخرین لیست | **ورود لیست کارکنان** (رسمی · قرارداد مستقیم · پیمانکاری) با منطق snapshot — هر لیست جدید جایگزین قبلی |
| فرد غایب نه وارد شود نه سهم بخرد | **ورود برگهٔ غیبت** — «غیبت» ورود و خرید را می‌بندد، «مامور» آزاد است |
| تغییر امن شماره موبایل | مسیر self-service: شاهکار + OTP شمارهٔ جدید |

کار در دو لایه:

1. **پکیج هستهٔ `@atlas/kyc`** (`packages/core/kyc`) — کلاینت زحل، provider آزمایشی، ابزارهای
   مشترک (کد ملی، موبایل، تاریخ تولد جلالی، تطبیق نام). بدون دیتابیس و UI، بی‌خبر از اعتبار.
   به‌علاوهٔ یک تغییر کوچک عمومی در **`@atlas/auth`**: hook اختیاری `canSignIn`.
2. **اعتبار** — مدل داده، ورود لیست کارکنان/غیبت، سیاست‌ها، API، UI، تست.

### ۰.۱ تصمیم‌های طراحی

| # | تصمیم | دلیل |
|---|---|---|
| ۱ | نام پکیج `@atlas/kyc`، نه `identity` | با `@atlas/auth` اشتباه گرفته نشود |
| ۲ | پکیج provider-محور (الگوی `@atlas/sms`)؛ زحل اولین provider | تعویض سرویس‌دهنده بدون تغییر اپ |
| ۳ | پکیج برای نتیجهٔ کسب‌وکاری throw نمی‌کند؛ union تایپ‌شده برمی‌گرداند | هم‌خوان با `SMSResponse`؛ route مجبور به دیدن همهٔ حالت‌هاست |
| ۴ | ترتیب: **اول شاهکار، بعد ثبت احوال**؛ توقف با اولین شکست | مالکیت موبایل پایهٔ حساب است؛ هزینهٔ استعلام دوم خرج نمی‌شود |
| ۵ | **احراز هویت یک‌باره و دائمی است**؛ استعلام دوباره فقط وقتی تلاش قبلی خطا خورده یا خود کد ملی/موبایل/تاریخ تولد عوض شده | تصمیم کاربر |
| ۶ | وضعیت روی `Personnel` به شکل **snapshot مقدارهای تأییدشده**؛ «معتبر بودن» محاسبه می‌شود، flag نیست | هر مسیر تغییر داده (مدیر، ورود دسته‌ای، پروفایل) بدون کد اضافه احراز را باطل می‌کند |
| ۷ | همهٔ استعلام‌ها در `IdentityCheck` لاگ و **دائمی** نگه داشته می‌شوند | ممیزی برای اتاق تعاون؛ تصمیم کاربر |
| ۸ | اطلاعات ثبت احوال هرگز به کاربرِ واردنشده برنمی‌گردد؛ فقط «تطابق دارد/ندارد» | endpoint ثبت‌نام عمومی است |
| ۹ | ناهم‌خوانی نام ثبت احوال با رکورد → بازنویسی خودکار **نه**؛ «نیازمند بررسی» و تصمیم مدیر | جلوی ادعای رکورد دیگران + پنهان‌نشدن غلط ایمپورت |
| ۱۰ | در ثبت‌نام، اگر زحل در دسترس نبود → **fail closed** | تلاش دوباره ارزان است؛ ثبت دادهٔ تأییدنشده خطرناک‌تر |
| ۱۱ | حالت اجرا برای هر نقطه: `off` · `shadow` · `enforce` در `SystemSetting` | یک هفته `shadow`، بعد `enforce` بدون deploy |
| ۱۲ | مسدودکردن ورود فرد غایب از راه hook عمومی `canSignIn` در `@atlas/auth`، نه کپی منطق ورود در اعتبار | قاعدهٔ DRY پلتفرم؛ اپ‌های دیگر هم می‌توانند سیاست ورود داشته باشند |
| ۱۳ | ورود لیست کارکنان یک wizard اختصاصی است، نه گسترش ورود دسته‌ای عمومی پرسنل | سه قاعدهٔ خاص دارد (چند برگه، نام «خانوادگی / نام»، snapshot و حذف‌شده‌ها) که ورود عمومی را پیچیده می‌کند؛ پارس و نرمال‌سازی از همان `@atlas/excel-import` |

### ۰.۲ تصمیم‌های کاربر (۱۴۰۵/۰۶/۲۲)

| سؤال | پاسخ |
|---|---|
| سقف هزینهٔ استعلام | **بدون سقف کلی.** هر کس یک بار تأیید شد، دیگر استعلام نمی‌شود مگر هنگام خطا |
| احراز هویت دسته‌ای پرسنل فعلی | **لازم نیست.** لیست کارکنان وارد می‌شود؛ لیست‌ها موبایل و تاریخ تولد ندارند، پس استعلام فقط موقع ثبت‌نام/پروفایل ممکن است |
| چه کسی سهم می‌خرد | **فقط افراد آخرین لیست‌ها** (رسمی، قرارداد مستقیم، پیمانکاری) که «غیبت» ندارند |
| «مامور» | **مجاز** — فقط «غیبت» منع می‌شود |
| فرد «غیبت» | **ثبت‌نام می‌تواند** (برای تکمیل اطلاعات)، **ولی ورود و خرید سهم نه** — تا وقتی در لیست بعدی حاضر شود |
| سیم‌کارت به نام شخص دیگر | **بدون استثنا** |
| نگهداری دادهٔ ثبت احوال در لاگ | **دائمی** |
| تغییر شمارهٔ موبایل توسط خود پرسنل | **در همین فاز** |
| محدودیت تلاش برای هر IP (۱۴۰۵/۰۶/۲۴) | **حذف** — کارکنان از شبکهٔ اداری با یک IP بیرون می‌روند و `X-Forwarded-For` قابل جعل است |
| ثبت احوال یا نام لیست کارکنان؟ (۱۴۰۵/۰۶/۲۴) | **ثبت احوال مرجع است.** بعد از تطبیق، نام رکورد نسخهٔ نرمال‌شدهٔ ثبت احوال می‌شود و نسخهٔ خام (مثلاً «سيدعباس») هم در `Personnel.registry*` می‌ماند تا هنگام ارسال به اتاق تعاون هر کدام پذیرفته شد استفاده شود |

**پیامدهایی که از این تصمیم‌ها می‌آید (برای اطلاع):**

- بازنشسته‌ها (که در هیچ لیستی نیستند) می‌توانند ثبت‌نام و ورود کنند، ولی **سهم جدید نمی‌خرند**؛ سهام فعلی‌شان سر جایش است.
- کسی که از لیست بعدی حذف شود، دیگر سهم نمی‌خرد؛ سهام و سابقه‌اش حذف نمی‌شود.
- بدون سقف کلی، تنها سپر هزینه در برابر سوءاستفاده، **محدودیت تلاش برای هر کد ملی/موبایل/IP** در مسیرهای بدون ورود است (بخش ۷.۲) — این سقف هزینه نیست و کاربر واقعی به آن نمی‌خورد.

---

## ۱. وضع موجود کد (بررسی‌شده روی `main` در ۱۴۰۵/۰۶/۲۲)

| موضوع | کجا | نکته |
|---|---|---|
| ثبت‌نام شاغل، مرحلهٔ ۱ | `apps/etebar/app/api/auth/personnel/verify/route.ts` · `app/(auth)/register/personnel/step-1/page.tsx` | حالت `CODE` (کد پرسنلی) / `NATIONAL` (کد ملی) + تطبیق نام. **تاریخ تولد گرفته نمی‌شود**؛ در `CODE` کد ملی هم نه |
| OTP / ثبت‌نام نهایی | `.../personnel/send-otp/route.ts` · `.../personnel/register/route.ts` | داده بین مراحل در `sessionStorage`؛ موبایل در `register` روی `Personnel.mobile` نوشته می‌شود؛ بعد از ثبت‌نام **ورود خودکار** |
| ثبت‌نام بازنشسته | `.../personnel/retired/create/route.ts` · `.../retired/register/route.ts` | رکورد `Personnel` **قبل از OTP** ساخته می‌شود؛ نام را هیچ مرجعی تأیید نمی‌کند |
| ورود | `packages/core/auth/lib/auth.ts` (`createAuthOptions`) · `app/api/auth/identify/route.ts` · `app/api/auth/login-otp/send/route.ts` (در ۱۴۰۵/۰۸/۰۹ حذف شد — ورود با OTP بسته است، §۷.۳) | فقط `user.isActive` چک می‌شود؛ **hookی برای سیاست ورود اپ وجود ندارد**؛ session از نوع JWT با عمر ۳۰ روز |
| layout داشبورد | `app/dashboard/layout.tsx` | server component؛ فقط وجود session را چک می‌کند |
| پیدا کردن «پرسنلِ خودم» | `app/api/personnel/me/route.ts` و `app/api/shares/*` | با `Personnel.mobile === session.user.phone` → **تغییر موبایل، session را کهنه می‌کند** (بخش ۷.۶) |
| تکمیل پروفایل (پیش‌نیاز خرید سهم) | `app/api/personnel/me/route.ts` · `app/dashboard/my-shares/complete-profile/page.tsx` · `lib/utils/personnel-profile.ts` | `birthDate` را خود پرسنل وارد/ویرایش می‌کند |
| گیت خرید سهم | `app/api/shares/purchase/route.ts` | فقط `isProfileComplete()` |
| ویرایش پرسنل توسط مدیر | `app/api/personnel/[id]/route.ts` (PATCH) | `nationalCode`, `mobile`, `birthDate` آزادانه عوض می‌شوند |
| ورود دسته‌ای پرسنل | `app/api/personnel/bulk-import/route.ts` | `CREATE`/`UPDATE`/`UPSERT`؛ تطبیق با کد ملی و fallback نام؛ **snapshot و علامت حذف‌شده ندارد** |
| enumهای مرتبط | `schema.prisma` | `EmploymentType { PERMANENT CONTRACT THIRD_PARTY }` · `EmploymentStatus { ACTIVE RETIRED }` · `PersonnelStatus { ACTIVE INACTIVE }` — **مفهوم لیست/غیبت وجود ندارد** |
| اعتبارسنجی کد ملی | `apps/etebar/lib/validations/auth.ts` · `apps/etebar/lib/validations/personnel.ts` · `apps/mizban/lib/national-code.ts` | **سه نسخهٔ تکراری** → پکیج |
| تطبیق نام | `apps/etebar/lib/utils/personnel-name-match.ts` | منطق عمومی → پکیج |
| نرمال‌سازی متن | `@atlas/persian-text` → `normalizePersianText` | پکیج از همین استفاده می‌کند |
| تنظیمات / لاگ فعالیت / اعلان | `SystemSetting` + `lib/settings/get-settings.ts` + `lib/constants/settings.ts` · `ActivityLog` · `Notification` | استفادهٔ مستقیم |
| env پروداکشن | `docker-compose.etebar-onprem.yml` (`environment`) + `.env.production` **فقط روی سرور** | متغیرهای جدید در هر دو |
| تست | اعتبار test runner ندارد؛ الگو: `apps/bazaar/vitest.config.ts` | همان الگو |

### ۱.۱ فایل‌های لیست کارکنان (نمونه‌های فعلی)

محل فعلی: `docs/bazaar/file-samples/` (با `*.xlsx` در `.gitignore` نادیده گرفته می‌شوند — **حاوی
اطلاعات شخصی‌اند و نباید کامیت شوند**؛ جای منطقی‌شان `docs/etebar/file-samples/` است).

| فایل | برگه | ستون‌ها | ردیف | نکته |
|---|---|---|---|---|
| `گزارش كاركنان مورخ 14050611.xlsx` | `کارکنان رسمی 14050611` | ردیف · شماره پرسنلی · «نام و نام خانوادگی» · کد ملی | ۹۵۱ | نام به شکل **«خانوادگی / نام»**؛ حروف عربی (ي/ك) و فاصلهٔ اضافه؛ **۵ ردیف بدون کد ملی**؛ ستون پنجم بی‌نام در ۲ ردیف پر است |
| همان | `کارکنان قرارداد مستقیم کارگری ` | همان ۴ ستون | ۱۷۸ | نام برگه فاصلهٔ انتهایی دارد |
| همان | `غیبت ` | ردیف · شماره پرسنلی · نام · **ستون بی‌نام** | ۹۵۶ | ستون چهارم: خالی (۹۵۱) · `غیبت` (۳) · `مامور` (۲). ۹۴۶ شماره پرسنلی با برگهٔ رسمی می‌خواند، **۱۰ تا با هیچ برگه‌ای** |
| `ليست شاغلين تا مورخ 14050609.xlsx` | `جاری` | شماره ملی · نام · نام خانوادگی · عنوان شغلی · عنوان پیمان · شماره پیمان | ۲۱۹۲ | نیروی پیمانکاری؛ **شماره پرسنلی ندارد**؛ ۳۲ پیمان؛ ۱ کد ملی نامعتبر؛ **۱۲ کد ملی در فایل اول هم هست** |

هیچ‌کدام **موبایل و تاریخ تولد ندارند** → استعلام زحل فقط وقتی خود فرد این دو را وارد کند ممکن است.
تاریخ لیست از نام فایل/برگه می‌آید (`14050611`، `14050609`) ولی در wizard دستی تأیید می‌شود.

---

## ۲. سرویس‌های زحل — آنچه از مستندات درمی‌آید

منبع: `docs/core/integrations/zohal/api-1.json` (OpenAPI، آخرین به‌روزرسانی ۳۰ مرداد ۱۴۰۴) و
[zohal.io/documents](https://zohal.io/documents).

- **Base URL:** `https://service.zohal.io/api/v0` · **احراز:** `Authorization: Bearer <token>` · JSON · همه `POST`
- **فقط از IPهای ثبت‌شده در پنل پاسخ می‌دهد** (فاز ۰)
- هر درخواست در پنل «توسعه‌دهندگان ← فراخوانی‌ها» دیده می‌شود؛ هدر پاسخ `X-Request-ID` ذخیره می‌شود

### شکل پاسخ

```json
{ "result": 1, "response_body": { "data": { "matched": true }, "error_code": null, "message": "موفق" } }
```

| `result` | HTTP | معنی | نگاشت در `@atlas/kyc` |
|---|---|---|---|
| 1 | 200 | موفق — `data.matched` | `MATCHED` / `NOT_MATCHED` |
| 6 | 400 | ورودی نادرست؛ `error_code: "invalid"`، `message` مثل `national_code: National code is wrong` / `birth_date: Invalid Jalali date.` | `INVALID_INPUT` + `field` |
| 6 | 404 | `SERVICE_NOT_FOUND` | `PROVIDER_ERROR / SERVICE_NOT_FOUND` |
| 5 | 500 | `INTERNAL_ERROR` | `PROVIDER_ERROR / PROVIDER_INTERNAL` |
| 6 | 503 | `SERVICE_UNAVAILABLE` | `PROVIDER_ERROR / SERVICE_UNAVAILABLE` |
| 4 | ? | درخواست نامعتبر (بدون نمونه) | `PROVIDER_ERROR / BAD_REQUEST` |

> ⚠️ **مستند نشده — در smoke test فاز ۰ ثبت شود:** پاسخ توکن غلط (احتمالاً 401)، IP ثبت‌نشده
> (احتمالاً 403)، **شارژ ناکافی**. تا نمونهٔ واقعی نیامده، با HTTP status نگاشت (`UNAUTHORIZED` /
> `FORBIDDEN` / `BAD_RESPONSE`) و بدنهٔ خام لاگ می‌شود.

### نکته‌های ورودی

- `birth_date` **جلالی با ارقام لاتین**: `1370/01/05`. `toJalali()` فعلی `@atlas/persian-date` ارقام فارسی می‌دهد و **مناسب نیست**.
- پاسخ «عدم تطابق» ثبت احوال همهٔ فیلدهای هویتی را `null` می‌دهد. `alive`/`is_dead` → فرد فوت‌شده رد می‌شود.
- زمان پاسخ نمونه‌ها: شاهکار ~۰٫۶ث، ثبت احوال ~۱٫۷ث → timeout پیش‌فرض ۲۰ ثانیه.
- **هر فراخوانی هزینه دارد** و idempotency مستند نیست → پکیج **خودکار retry نمی‌کند**.

سرویس‌های مفید بعدی (خارج از این فاز): `check_iban_with_national_code` (شبای واریز سود سهام)،
`postal_code_inquiry` (کد پستی فرم عضویت). اضافه‌کردنشان فقط یک متد جدید در provider است.

---

## ۳. فاز ۰ — پیش‌نیازهای غیرکدی

- [ ] **حساب زحل + توکن** — از `dashboard.zohal.io`؛ توکن فقط در `.env.production` روی سرور (هرگز `rsync --delete` روی ریشهٔ پروداکشن).
- [ ] **شارژ کیف پول** و دانستن تعرفهٔ هر فراخوانی (برای شمارندهٔ مصرف در تنظیمات).
- [ ] **ثبت IP خروجی سرور on-prem در پنل زحل.** IP ثابت عمومی `188.210.79.208` است
      ([`ETEBAR_ONPREM.md`](../../core/ops/ETEBAR_ONPREM.md))، **ولی** تونل `wg0` به سرور کلود هم روی سرور
      بالاست؛ اگر ترافیک پیش‌فرض از تونل برود، IP خروجی چیز دیگری است. روی سرور و **داخل کانتینر** چک شود:
      ```bash
      curl -s https://ifconfig.me
      ```
      ```bash
      docker exec etebar wget -qO- https://ifconfig.me
      ```
      (نام کانتینر با `docker ps` تأیید شود.)
- [ ] **smoke test دستی از خود سرور** با اطلاعات خود توسعه‌دهنده (با رضایت):
      ```bash
      curl -i -X POST https://service.zohal.io/api/v0/services/inquiry/shahkar -H "Authorization: Bearer $ZOHAL_TOKEN" -H "Content-Type: application/json" -d '{"mobile":"09XXXXXXXXX","national_code":"XXXXXXXXXX"}'
      ```
      یک بار با توکن عمداً غلط و یک بار از لپ‌تاپ (IP ثبت‌نشده). خروجی‌ها **بدون اطلاعات شخصی** در
      `packages/core/kyc/src/providers/zohal/__fixtures__/` ذخیره شوند.
- [ ] **dev:** لپ‌تاپ IP ثابت ندارد → در dev همیشه provider `mock`؛ تست واقعی فقط روی سرور.
- [ ] **متن رضایت** — «با استعلام اطلاعات هویتی و مالکیت شماره موبایل من از مراجع رسمی موافقم» — نهایی با واحد تعاون.
- [ ] **نسخهٔ نهایی دو فایل لیست** به `docs/etebar/file-samples/` منتقل شود (نادیده‌گرفته در git).

---

## ۴. پکیج هسته — `@atlas/kyc`

### ۴.۱ جایگاه

`packages/core/kyc` — لایهٔ **core** ([`FEATURE_PACKAGES.md`](../../core/architecture/FEATURE_PACKAGES.md) §۱):
**فقط سمت سرور**، بدون React/Prisma/`@/*`. وابستگی‌ها: `zod`، `@atlas/persian-text`.

> ⚠️ توکن فقط در route handler خوانده می‌شود. کامپوننت `'use client'` فقط از `@atlas/kyc/utils`
> (helperهای خالص) import می‌کند.

### ۴.۲ ساختار

```
packages/core/kyc/
├── package.json              name: @atlas/kyc · main: ./src/index.ts
│                             exports: { ".": "./src/index.ts", "./utils": "./src/utils/index.ts" }
│                             scripts: typecheck · test (vitest run) · smoke (tsx scripts/smoke.ts)
├── README.md                 بعد از فاز ۱ منبع اصلی API پکیج
├── tsconfig.json · vitest.config.ts
├── scripts/smoke.ts          فراخوانی واقعی با آرگومان CLI (فقط روی سرور؛ هر اجرا = ۲ فراخوانی پولی)
└── src/
    ├── index.ts · types.ts · factory.ts
    ├── utils/
    │   ├── national-code.ts  isValidNationalCode · normalizeNationalCode
    │   ├── mobile.ts         normalizeIranMobile · isValidIranMobile
    │   ├── birth-date.ts     toJalaliBirthDate(Date|string) · isValidJalaliDate
    │   └── name-match.ts     personNameMatches · splitCombinedName
    ├── providers/
    │   ├── zohal/  client.ts · map-response.ts · zohal-provider.ts · __fixtures__/*.json
    │   └── mock/   mock-provider.ts · scenarios.ts
    └── **/*.spec.ts
```

### ۴.۳ API عمومی

```ts
export type KycProviderName = 'zohal' | 'mock'

export interface KycMeta {
  provider: KycProviderName
  requestId?: string        // X-Request-ID زحل
  httpStatus?: number
  durationMs: number
}

export type KycErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'INSUFFICIENT_CREDIT' | 'BAD_REQUEST'
  | 'SERVICE_NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'PROVIDER_INTERNAL'
  | 'TIMEOUT' | 'NETWORK' | 'BAD_RESPONSE'

export type KycFailure =
  | { outcome: 'INVALID_INPUT'; field: 'nationalCode' | 'mobile' | 'birthDate' | null; message: string; meta: KycMeta }
  | { outcome: 'PROVIDER_ERROR'; code: KycErrorCode; message: string; meta: KycMeta; raw?: unknown }

export type MobileOwnershipResult =
  | { outcome: 'MATCHED' | 'NOT_MATCHED'; meta: KycMeta }
  | KycFailure

export interface RegistryPerson {
  nationalCode: string
  firstName: string
  lastName: string
  fatherName: string | null
  isAlive: boolean | null
}

export type NationalIdentityResult =
  | { outcome: 'MATCHED'; person: RegistryPerson; meta: KycMeta }
  | { outcome: 'NOT_MATCHED'; meta: KycMeta }
  | KycFailure

export interface KycProvider {
  readonly name: KycProviderName
  /** شاهکار — موبایل به نام این کد ملی است؟ */
  checkMobileOwnership(input: { nationalCode: string; mobile: string }): Promise<MobileOwnershipResult>
  /** ثبت احوال — birthDate: جلالی `YYYY/MM/DD` (ارقام لاتین) یا Date */
  inquireNationalIdentity(input: { nationalCode: string; birthDate: string | Date }): Promise<NationalIdentityResult>
}

export type KycConfig =
  | { provider: 'zohal'; token: string; baseUrl?: string; timeoutMs?: number; fetch?: typeof fetch }
  | { provider: 'mock'; resolvePerson?: (nationalCode: string) => Promise<Omit<RegistryPerson, 'isAlive'> | null>; allowInProduction?: boolean }

export function createKycProvider(config: KycConfig): KycProvider
```

قواعد:

- **اعتبارسنجی محلی قبل از شبکه** — کد ملی/موبایل/تاریخ نامعتبر → `INVALID_INPUT` بدون فراخوانی پولی.
- نرمال‌سازی ورودی: ارقام فارسی/عربی → لاتین؛ موبایل `+98…`/`0098…`/`9…` → `09…`؛ کد ملی ۸/۹ رقمی → صفر از چپ.
- `Date` → جلالی با `Intl.DateTimeFormat('fa-IR-u-nu-latn', { timeZone: 'Asia/Tehran' })` — نیمه‌شب UTC
  (خروجی `parse-jalali-date.ts`) و نیمه‌شب تهران هر دو به همان روز می‌رسند (تست دارد).
- throw فقط برای خطای برنامه‌نویس: توکن خالی، یا `mock` در `NODE_ENV=production` بدون `allowInProduction`.
- `personNameMatches(a, b)`: `normalizePersianText` + حذف فاصله و نیم‌فاصله + ی/ک عربی؛ ترتیب نام/خانوادگی
  بی‌اهمیت؛ **substring و fuzzy نیست** (رفتار فعلی `personnel-name-match.ts`).
- `splitCombinedName('فربد / علي اصغر') → { lastName: 'فربد', firstName: 'علی اصغر' }` — برای فرمت فایل
  لیست رسمی؛ بدون `/` → `null` (wizard ردیف را خطا نشان می‌دهد).

### ۴.۴ نگاشت پاسخ زحل (`map-response.ts`)

```
خطای شبکه قبل از پاسخ           → PROVIDER_ERROR / NETWORK
AbortSignal.timeout               → PROVIDER_ERROR / TIMEOUT
بدنه JSON نیست                    → PROVIDER_ERROR / BAD_RESPONSE (raw تا ۲KB)
200 و result=1 و matched بولی     → MATCHED | NOT_MATCHED
  (ثبت احوال MATCHED با نام خالی  → BAD_RESPONSE)
result=6 و error_code="invalid"   → INVALID_INPUT؛ field از پیشوند message:
                                     national_code→nationalCode · birth_date→birthDate · mobile→mobile
401 → UNAUTHORIZED · 403 → FORBIDDEN · 404 → SERVICE_NOT_FOUND
500 یا result=5 → PROVIDER_INTERNAL · 503 → SERVICE_UNAVAILABLE · result=4 → BAD_REQUEST
هر چیز دیگر                      → BAD_RESPONSE (httpStatus + raw)
```

### ۴.۵ کارهای DRY همراه پکیج

- `apps/etebar/lib/validations/auth.ts` و `personnel.ts` → `isValidNationalCode` از `@atlas/kyc/utils`
  (اگر نام `validateNationalCode` جاهای زیادی استفاده شده، re-export یک‌خطی، نه کپی منطق).
- `apps/mizban/lib/national-code.ts` → re-export از پکیج. نسخهٔ میزبان «ده رقم یکسان» را رد می‌کند و
  نسخهٔ اعتبار نه — **رفتار میزبان مبناست** (تست دارد). کامیت جدا روی `main`.
- `apps/etebar/lib/utils/personnel-name-match.ts` → `personNameMatches` از پکیج.

### ۴.۶ provider آزمایشی (mock)

در dev/تست هیچ فراخوانی واقعی نیست. پیش‌فرض: هر کد ملی معتبر `MATCHED`، نام از `resolvePerson` (در
اعتبار به `Personnel` dev وصل می‌شود تا مسیر موفق با نام رکورد بخواند). سناریوهای ثابت (checksum معتبر):

| کد ملی | شاهکار | ثبت احوال | برای تست |
|---|---|---|---|
| `0010000011` | `NOT_MATCHED` | — | موبایل به نام فرد نیست |
| `0010000021` | `MATCHED` | `NOT_MATCHED` | تاریخ تولد اشتباه |
| `0010000038` | `MATCHED` | `MATCHED`، `isAlive: false` | فوت‌شده |
| `0010000046` | `MATCHED` | `MATCHED` با نام «آزمون آزمایشی‌زاده» | ناهم‌خوانی نام → نیازمند بررسی |
| `0010000054` | `SERVICE_UNAVAILABLE` | `SERVICE_UNAVAILABLE` | زحل در دسترس نیست |
| `0010000062` | `TIMEOUT` | `TIMEOUT` | timeout |
| `0010000070` | `MATCHED` | `INVALID_INPUT` (`birthDate`) | تاریخ نامعتبر از دید زحل |

mock تأخیر مصنوعی ۳۰۰ms دارد تا حالت loading دیده شود. **شمارهٔ موبایل** سناریو ندارد؛ شاهکار mock فقط
به کد ملی نگاه می‌کند.

### ۴.۷ اتصال به اپ (سه جا — `FEATURE_PACKAGES.md` §۲)

1. `apps/etebar/package.json` → `"@atlas/kyc": "workspace:*"` (بدون آن `turbo prune` حذفش می‌کند)
2. `apps/etebar/next.config.ts` → `transpilePackages` + `'@atlas/kyc'`
3. `apps/etebar/tsconfig.json` → `paths` برای `@atlas/kyc` و `@atlas/kyc/utils`

بعد `pnpm install` **روی هاست** (تلهٔ ۲ `NEW_APP.md`). `main` روی سورس است چون مصرف‌کننده‌ها Next هستند؛
اگر سرویس Nest/worker خواست، **اول** build اضافه شود (تلهٔ ۳).

---

## ۵. تغییر عمومی `@atlas/auth` — hook `canSignIn`

**مشکل:** فرد «غیبت» نباید وارد شود، ولی `createAuthOptions` هیچ نقطهٔ سیاست ورود برای اپ ندارد و
پنج اپ (`etebar`, `bazaar`, `payroll`, `kalapix`, `ai-print`) از آن استفاده می‌کنند.

**تغییر** (`packages/core/auth/lib/types.ts` و `lib/auth.ts`):

```ts
export type SignInDecision = { ok: true } | { ok: false; code: 403 | 423; message: string }

export type AtlasAuthConfig = {
  db: AuthDb
  loginPage?: string
  /** سیاست ورود مخصوص اپ — بعد از چک isActive در هر دو provider (otp و password) صدا زده می‌شود */
  canSignIn?: (user: AuthDbUser) => Promise<SignInDecision>
}
```

- در هر دو `authorize`، بلافاصله بعد از `if (!user.isActive)`: `const d = await canSignIn?.(user); if (d && !d.ok) err(d.code, d.message)`.
- **در provider «otp»، قبل از `isUsed: true`** — تا کد برای فردی که رد می‌شود مصرف نشود.
- اختیاری است؛ چهار اپ دیگر بدون تغییر رفتار. تست typecheck همهٔ اپ‌های مصرف‌کننده.

**اعتبار** (`apps/etebar/lib/auth.ts`): `canSignIn` فقط وقتی `user.role === 'PERSONNEL'`:
`Personnel` متصل (`userId`) با `attendanceStatus === 'ABSENT'` → `423` با پیام بخش ۷.۲.
مدیری که خودش پرسنل غایب است **مسدود نمی‌شود** (نقشش `PERSONNEL` نیست) — ولی در «پنل شخصی» خرید سهم
برایش بسته است (گیت سرور، بخش ۷.۵).

**sessionهای باز:** JWT سی‌روزه است؛ فردی که در لیست جدید غایب شده ممکن است session باز داشته باشد:

- `app/dashboard/layout.tsx`: اگر `session.user.actualRole === 'PERSONNEL'` و پرسنل متصل `ABSENT` است →
  `redirect('/login?reason=absent')` (صفحهٔ لاگین با این query، `signOut` سمت کلاینت و پیام را نشان می‌دهد).
- `app/api/auth/identify/route.ts` (و `login-otp/send` تا پیش از حذفش در ۱۴۰۵/۰۸/۰۹): همان چک **قبل از ارسال پیامک**
  تا OTP برای ورودی که رد می‌شود هزینه نشود.
- منطق مشترک در `apps/etebar/lib/personnel/attendance.ts` → `getSignInBlock(userId)` (یک منبع برای هر سه جا).

---

## ۶. اعتبار — مدل داده

فقط در `packages/core/database/prisma/etebar/schema.prisma` و با اسکریپت‌های `@atlas/database`
([`DATABASE_MIGRATIONS.md`](../../core/DATABASE_MIGRATIONS.md)). دو migration جدا:
`add_personnel_roster_attendance` و `add_identity_verification`.

### ۶.۱ لیست کارکنان و غیبت

```prisma
enum RosterListType {
  PERMANENT        // کارکنان رسمی
  DIRECT_CONTRACT  // قرارداد مستقیم کارگری
  CONTRACTOR       // شاغلین پیمانکاری
  ATTENDANCE       // برگهٔ غیبت
}

enum RosterStatus {
  NOT_LISTED       // هرگز در لیستی نبوده (بازنشسته، ثبت دستی)
  LISTED           // در آخرین لیست نوع خودش هست
  REMOVED          // در لیست قبلی بوده، در آخرین لیست نیست
}

enum AttendanceStatus {
  PRESENT
  ABSENT           // «غیبت» — ورود و خرید سهم بسته
  ON_MISSION       // «مامور» — آزاد
}

model RosterImport {
  id             String         @id @default(uuid())
  organizationId String
  listType       RosterListType
  listDate       String         // جلالی YYYY/MM/DD — تاریخ خودِ لیست، نه تاریخ ورود
  fileName       String
  sheetName      String
  totalRows      Int
  createdCount   Int
  updatedCount   Int
  removedCount   Int            // LISTED → REMOVED
  unmatchedCount Int            // فقط ATTENDANCE: شماره پرسنلی بدون رکورد
  errorCount     Int
  report         Json           // ردیف‌های خطا/ناهم‌خوان/هم‌پوشان برای دانلود
  importedById   String
  createdAt      DateTime       @default(now())

  @@index([organizationId, listType, createdAt])
}
```

فیلدهای جدید `Personnel`:

```prisma
  rosterStatus          RosterStatus      @default(NOT_LISTED)
  rosterListType        RosterListType?   // آخرین نوع لیستی که فرد در آن بوده (PERMANENT/DIRECT_CONTRACT/CONTRACTOR)
  rosterListDate        String?           // جلالی
  rosterImportId        String?
  attendanceStatus      AttendanceStatus  @default(PRESENT)
  attendanceListDate    String?
  contractorName        String?           // «عنوان پیمان» — فقط پیمانکاری
  contractorContractNo  String?           // «شماره پیمان»

  @@index([rosterStatus])
  @@index([attendanceStatus])
```

`rosterListType` → `employmentType`: `PERMANENT`→`PERMANENT`، `DIRECT_CONTRACT`→`CONTRACT`، `CONTRACTOR`→`THIRD_PARTY`.

### ۶.۲ احراز هویت

فیلدهای جدید `Personnel`:

```prisma
  // snapshot مقدارهای تأییدشده — «معتبر بودن» در lib/identity/status.ts محاسبه می‌شود
  identityVerifiedAt           DateTime?
  identityVerifiedNationalCode String?
  identityVerifiedBirthDate    String?               // جلالی، همان که به زحل رفت
  mobileVerifiedAt             DateTime?
  mobileVerifiedNumber         String?
  mobileVerifiedNationalCode   String?
  identityReviewStatus         IdentityReviewStatus  @default(NONE)
  identityReviewNote           String?

  identityChecks               IdentityCheck[]
```

```prisma
enum IdentityCheckType    { MOBILE_OWNERSHIP NATIONAL_IDENTITY }
enum IdentityCheckOutcome { MATCHED NOT_MATCHED INVALID_INPUT PROVIDER_ERROR SKIPPED_RATE_LIMIT }
enum IdentityCheckContext { REGISTER REGISTER_RETIRED PROFILE MOBILE_CHANGE SHARE_PURCHASE ADMIN }
enum IdentityReviewStatus { NONE NEEDS_REVIEW RESOLVED }

model IdentityCheck {
  id                 String               @id @default(uuid())
  organizationId     String?
  personnelId        String?
  type               IdentityCheckType
  context            IdentityCheckContext
  outcome            IdentityCheckOutcome
  mode               String               // shadow | enforce
  provider           String               // zohal | mock
  nationalCode       String
  mobile             String?
  birthDate          String?              // جلالی
  registryFirstName  String?
  registryLastName   String?
  registryFatherName String?
  registryAlive      Boolean?
  errorCode          String?
  errorMessage       String?
  providerRequestId  String?
  durationMs         Int?
  consent            Boolean              @default(false)
  actorUserId        String?
  ipAddress          String?
  createdAt          DateTime             @default(now())

  personnel          Personnel?           @relation(fields: [personnelId], references: [id], onDelete: SetNull)

  @@index([personnelId, createdAt])
  @@index([nationalCode, createdAt])
  @@index([mobile, createdAt])
  @@index([ipAddress, createdAt])
  @@index([createdAt])
}
```

> **نگهداری دائمی** (تصمیم کاربر). **حریم خصوصی:** فقط نقش‌های مدیریتی می‌بینند؛ در `console.log` کد ملی
> فقط با ۴ رقم آخر؛ بک‌آپ روزانهٔ on-prem همین جدول را هم دارد.

### ۶.۳ محاسبهٔ وضعیت (توابع خالص)

`apps/etebar/lib/identity/status.ts`:

```ts
isIdentityCurrent(p) =
  p.identityVerifiedAt != null
  && p.identityVerifiedNationalCode === normalizeNationalCode(p.nationalCode)
  && p.identityVerifiedBirthDate === toJalaliBirthDate(p.birthDate)

isMobileCurrent(p) =
  p.mobileVerifiedAt != null
  && p.mobileVerifiedNumber === p.mobile
  && p.mobileVerifiedNationalCode === normalizeNationalCode(p.nationalCode)

getIdentityStatus(p): 'VERIFIED' | 'UNVERIFIED' | 'NEEDS_REVIEW'
```

بدون تاریخ انقضا (تصمیم کاربر). ویرایش مدیر، ورود دسته‌ای یا تغییر پروفایل **بدون کد اضافه** → `UNVERIFIED`.

`apps/etebar/lib/personnel/share-eligibility.ts`:

```ts
getShareEligibility(p): { ok: true } | { ok: false; reason:
  'NOT_IN_LATEST_ROSTER' | 'ABSENT' | 'PROFILE_INCOMPLETE' | 'IDENTITY_UNVERIFIED' | 'IDENTITY_NEEDS_REVIEW' }
// ترتیب: rosterStatus === LISTED → attendanceStatus !== ABSENT → isProfileComplete
//        → identityReviewStatus !== NEEDS_REVIEW → isIdentityCurrent && isMobileCurrent
```

یک منبع برای `POST /api/shares/purchase`، `GET /api/shares/me` و UI.

---

## ۷. اعتبار — رفتار، API و UI

### ۷.۱ ورود لیست کارکنان و غیبت

**صفحه:** `/dashboard/personnel/roster-import` (دکمه در لیست پرسنل؛ نقش‌ها: `SUPER_ADMIN`, `ADMIN`, `ORGANIZATION_ADMIN`).
**API:** `POST /api/personnel/roster-import/preview` (بدون نوشتن) · `POST /api/personnel/roster-import/commit`.

**مراحل wizard:**

1. آپلود فایل → فهرست برگه‌ها. برای هر برگه: **نوع لیست** (پیش‌فرض از نام برگه: «رسمی»→`PERMANENT`،
   «قرارداد»→`DIRECT_CONTRACT`، «غیبت»→`ATTENDANCE`، «جاری»/«شاغلین»→`CONTRACTOR`) + **تاریخ لیست**
   (پیش‌فرض از عدد ۸ رقمی نام برگه/فایل) + «نادیده بگیر».
2. نگاشت ستون (پیش‌فرض از سرستون‌ها با `@atlas/excel-import`؛ ستون بی‌نامِ برگهٔ غیبت → «وضعیت»).
3. **پیش‌نمایش** — تعداد جدید/به‌روزرسانی/حذف‌شده‌ها/خطا + جدول ردیف‌های مشکل‌دار (قابل دانلود).
4. تأیید → commit در **یک تراکنش برای هر برگه** + ردیف `RosterImport` + `ActivityLog`.

**قواعد برگه‌های PERMANENT / DIRECT_CONTRACT / CONTRACTOR:**

| موضوع | قاعده |
|---|---|
| نرمال‌سازی | `normalizePersianText` روی نام‌ها (ي→ی، ك→ک، فاصلهٔ اضافه)؛ ارقام کد ملی/پرسنلی لاتین؛ کد ملی ۸/۹ رقمی → padding |
| نام | رسمی/قرارداد: `splitCombinedName` («خانوادگی / نام»)؛ پیمانکاری: دو ستون جدا |
| تطبیق با رکورد موجود | ۱. کد ملی ۲. شماره پرسنلی ۳. نام + نام خانوادگی (فقط اگر دقیقاً یک رکورد، همان fallback ورود دسته‌ای فعلی) |
| رکورد پیدا شد | به‌روزرسانی: نام (فقط اگر رکورد **احراز هویت نشده**)، کد پرسنلی/ملی خالی، `employmentType`، `position`، `contractorName`/`contractorContractNo`، `rosterStatus=LISTED`، `rosterListType`، `rosterListDate`، `rosterImportId`. **هرگز** `mobile`، `birthDate`، `userId`، snapshot احراز هویت دست نمی‌خورد |
| رکورد پیدا نشد | ساخت `Personnel` با `status: ACTIVE`, `employmentStatus: ACTIVE` |
| کد ملی نامعتبر | ردیف ساخته می‌شود ولی کد ملی `null` و در گزارش خطا (فرد موقع ثبت‌نام کد ملی را خودش وارد می‌کند و ثبت احوال تأییدش می‌کند) |
| ردیف بدون کد ملی (۵ ردیف رسمی) | با شماره پرسنلی تطبیق/ساخت؛ در گزارش «بدون کد ملی» |
| **snapshot** | بعد از commit برگه: هر `Personnel` با `rosterListType` همین نوع و `rosterStatus=LISTED` که در این برگه نبود → `REMOVED`. **حذف نمی‌شود**، سهام/سابقه/حساب کاربری سر جایش |
| هم‌پوشانی بین نوع‌ها (۱۲ کد ملی) | اولویت: `PERMANENT` > `DIRECT_CONTRACT` > `CONTRACTOR`. ورود لیست با اولویت پایین‌تر، رکوردی را که در لیست بالاتر `LISTED` است تغییر نوع نمی‌دهد و در گزارش «هم‌پوشان» می‌آید؛ snapshot لیست پایین‌تر آن رکورد را `REMOVED` نمی‌کند |
| هم‌روندی | `pg_advisory_xact_lock` روی `organizationId + listType` (تلهٔ ۵ `NEW_APP.md`) |

**قواعد برگهٔ ATTENDANCE:**

- **snapshot کامل:** همهٔ `Personnel` سازمان با `attendanceStatus != PRESENT` → `PRESENT`؛ سپس ردیف‌های
  `غیبت` → `ABSENT` و `مامور` → `ON_MISSION` (تطبیق فقط با شماره پرسنلی)؛ `attendanceListDate` برای همه.
- مقدار ناشناخته در ستون وضعیت → خطای ردیف، بدون تغییر.
- شماره پرسنلی بدون رکورد (۱۰ ردیف فعلی) → `unmatchedCount` + گزارش.
- اگر در همان فایل برگه‌های لیست هم هست، **ATTENDANCE آخر** اجرا می‌شود (تا رکوردهای تازه‌ساخته هم علامت بخورند).
- اثر فوری: sessionهای باز فرد غایب در اولین درخواست داشبورد بسته می‌شوند (بخش ۵).

**نمایش:** در لیست پرسنل ستون/فیلتر «لیست» (رسمی/قرارداد/پیمانکاری/حذف‌شده/خارج از لیست) و «حضور»
(حاضر/غیبت/مامور)؛ در جزئیات پرسنل badge همین دو؛ صفحهٔ تاریخچهٔ `RosterImport`ها.

### ۷.۲ پیکربندی و ماژول سرور

**env (رازها — `.env.production` روی سرور + `docker-compose.etebar-onprem.yml` + `.env*.example`):**

```
ETEBAR_KYC_PROVIDER=zohal            # dev: mock
ETEBAR_ZOHAL_TOKEN=
ETEBAR_ZOHAL_BASE_URL=https://service.zohal.io/api/v0
ETEBAR_ZOHAL_TIMEOUT_MS=20000
```

**`SystemSetting` (گروه `identity`):**

| key | پیش‌فرض | معنی |
|---|---|---|
| `identity_mode_registration` | `off` | `off` / `shadow` / `enforce` — **از ۱۴۰۵/۰۸/۰۹ (2026-10-31) برای ثبت‌نام بی‌اثر است — ثبت‌نام همیشه `enforce`**؛ فقط تغییر موبایل را کنترل می‌کند |
| `identity_mode_share_purchase` | `off` | همان، برای خرید سهم |
| `roster_enforce_share_purchase` | `false` | گیت «فقط افراد آخرین لیست و غیرغایب» — تا اولین ورود لیست روشن نشود، وگرنه هیچ‌کس نمی‌تواند بخرد |

**`SystemSetting` (گروه `registration`، ۱۴۰۵/۰۸/۰۹):**

| key | پیش‌فرض | معنی |
|---|---|---|
| `registration.allowOffRoster` | `false` | ثبت‌نام افراد خارج از فهرست پرسنل |
| `registration.offRosterApproval` | `ADMIN` | `NONE` (بی‌تأیید) / `ADMIN` (با تأیید مدیر) |

(گیت غیبت در ورود به تنظیمات وابسته نیست — تا لیست غیبت وارد نشده، همه `PRESENT` هستند.)

`shadow` = استعلام زده و لاگ می‌شود ولی جلوی کاربر را نمی‌گیرد؛ snapshot فقط در `MATCHED` نوشته می‌شود.

**`apps/etebar/lib/identity/`:**

```
provider.ts         singleton از env (الگوی lib/sms.ts)؛ در mock، resolvePerson → db.personnel
settings.ts         خواندن کلیدهای بالا
status.ts           بخش ۶.۳ (خالص)
decide.ts           (خالص) شاهکار + ثبت احوال + نام رکورد → IdentityOutcome
rate-limit.ts       شمارش IdentityCheck در ۲۴ ساعت
verify-personnel.ts orchestrator: rate limit → «قبلاً تأیید شده؟» → شاهکار → ثبت احوال → decide → لاگ
messages.ts         IdentityOutcome → پیام فارسی
```

**«قبلاً تأیید شده؟» (تصمیم ۵):** اگر `isMobileCurrent` برای همین کد ملی/موبایل برقرار است، شاهکار زده
**نمی‌شود**؛ اگر `isIdentityCurrent` برای همین کد ملی/تاریخ تولد برقرار است، ثبت احوال زده **نمی‌شود**. پس
هر نفر در عمرش (تا وقتی داده‌اش عوض نشده) حداکثر یک شاهکار و یک ثبت احوال موفق دارد.

**`IdentityOutcome`:**

| کد | HTTP | پیام کاربر |
|---|---|---|
| `VERIFIED` | — | — |
| `MOBILE_NOT_OWNED` | 422 | «این شماره موبایل به نام کد ملی واردشده ثبت نشده است. لطفاً سیم‌کارتی که به نام خودتان است وارد کنید.» |
| `IDENTITY_NOT_MATCHED` | 422 | «کد ملی و تاریخ تولد با اطلاعات ثبت احوال مطابقت ندارد.» |
| `IDENTITY_DECEASED` | 422 | «امکان احراز هویت برای این کد ملی وجود ندارد.» (عمداً کلی) |
| `NAME_MISMATCH` | 409 | «نام ثبت‌شده در سامانه با ثبت احوال یکسان نیست؛ درخواست شما برای واحد تعاون ارسال شد.» |
| `INVALID_INPUT` | 422 | بر اساس `field` |
| `RATE_LIMITED` | 429 | «تعداد تلاش‌ها بیش از حد مجاز است؛ فردا دوباره تلاش کنید.» |
| `SERVICE_UNAVAILABLE` | 503 | «سامانهٔ استعلام موقتاً در دسترس نیست؛ چند دقیقه بعد دوباره تلاش کنید.» |

`UNAUTHORIZED`/`FORBIDDEN`/`INSUFFICIENT_CREDIT`/`BAD_RESPONSE` به کاربر `SERVICE_UNAVAILABLE` نشان داده
می‌شوند، ولی **برای مدیران `Notification`** ساخته می‌شود (حداکثر یکی در ساعت برای هر کد) — مشکل پیکربندی/شارژند.

**محدودیت تلاش (ضدسوءاستفاده، نه سقف هزینه):** فقط مسیرهای بدون ورود و تغییر موبایل: ۱۰ **فراخوانی واقعی
provider** در ۲۴ ساعت برای هر کد ملی و ۱۰ برای هر موبایل (≈ ۵ تلاش کامل). ردیف‌های `SKIPPED_RATE_LIMIT` و
استفادهٔ دوباره (`reusedFromId`) شمرده نمی‌شوند. **محدودیت IP ندارد** (تصمیم کاربر ۱۴۰۵/۰۶/۲۴ — بخش «اصلاحات
بعد از بازبینی فاز ۴»). شمارش زیر `pg_advisory_xact_lock` روی هش کد ملی.

**پیام غیبت (ورود):** «طبق آخرین لیست کارکنان (تاریخ {attendanceListDate}) وضعیت شما «غیبت» ثبت شده است.
پس از رفع وضعیت در لیست بعدی، امکان ورود فراهم می‌شود.»

### ۷.۳ ثبت‌نام پرسنل (یک فرم برای همه)

> بازطراحی `registration-v2` — تصمیم‌های سعید ۱۴۰۵/۰۸/۰۹ (2026-10-31)؛ جزئیات: `tasks/registration-v2/PACK.md`.

**فرم:** سه فیلد — **کد ملی + تاریخ تولد (`JalaliDatePicker`) + موبایل** — و تیک رضایت؛ رمز عبور در مرحلهٔ ۳.
نام و نام‌خانوادگی از ثبت احوال می‌آید و پرسیده **نمی‌شود**؛ انتخاب نوع استخدام و کد پرسنلی از مسیر عضو حذف شد
(ابزار مدیر برای ثبت نوع استخدام سر جایش است). شاغل و بازنشستهٔ **در فهرست** هر دو از همین فرم ثبت‌نام می‌کنند.

**`POST /api/auth/personnel/verify`:**

1. گیت مهلت ثبت‌نام (`isRegistrationClosed`) و zod + checksum (`birthDate`، `consent: z.literal(true)`)
2. جستجو **فقط با کد ملی** در `Personnel` (`deletedAt: null`)
3. نبود رکورد: اگر `registration.allowOffRoster` خاموش باشد ⇒ `NOT_IN_ROSTER` (404) «شما در فهرست پرسنل سامانه نیستید — با مدیریت تماس بگیرید.»؛ روشن باشد ⇒ مسیر خارج از فهرست (§۷.۴)
4. چک‌های `PERSONNEL_INACTIVE`، `ALREADY_REGISTERED`، `MOBILE_MISMATCH`
5. `verifyPersonnel({ context: 'REGISTER', ... })` — در ثبت‌نام **همیشه `enforce`** (شاهکار + ثبت احوال، هر دو لازم)
6. پاسخ موفق فیلد `attendanceStatus` هم دارد تا UI در مرحلهٔ ۳ بداند

**نام:** `registryFirstName/LastName/FatherName` = پاسخ خام زحل بی نرمال‌سازی؛ `firstName/lastName/fatherName` =
`normalizePersianText` همان. `NAME_MISMATCH` دیگر مانع ثبت‌نام نیست (نام پرسیده نمی‌شود).

**غیبت در ثبت‌نام:** مراحل کامل انجام می‌شوند. در `register`، اگر `attendanceStatus === 'ABSENT'` ورود خودکار
انجام نمی‌شود؛ پاسخ `{ success: true, signInBlocked: 'ABSENT' }` و صفحهٔ `success` پیام «ثبت‌نام و احراز هویت شما
انجام شد؛ ولی طبق آخرین لیست…» را نشان می‌دهد.

**چرا جلوی جعل را می‌گیرد:** چون نام دیگر پرسیده نمی‌شود، تنها سد **مالکیت موبایل به نام همان کد ملی** (شاهکار) است،
به‌علاوهٔ تطبیق کد ملی + تاریخ تولد با ثبت احوال. کسی که کد ملی و تاریخ تولد همکار را بداند ولی سیم‌کارت به نام او
نداشته باشد در شاهکار رد می‌شود (`MOBILE_NOT_OWNED`).

**`POST /api/auth/personnel/register`** (بعد از OTP) — نوشتن نتیجه **فقط این‌جا**: آخرین `IdentityCheck`های
`MATCHED` همین `personnelId` با همان کد ملی/موبایل/تاریخ تولد در ۳۰ دقیقهٔ اخیر از دیتابیس خوانده می‌شوند
(به کلاینت اعتماد نمی‌شود). داخل تراکنش: `nationalCode`، `birthDate`، `fatherName`، `registry*` و snapshot بخش ۶.۲؛
اگر `MATCHED` پیدا نشد → `400` «احراز هویت منقضی شده، از ابتدا شروع کنید».

**ورود:** رمز عبور اول؛ اگر کاربر رمز دارد هیچ پیامکی نمی‌رود. رمز ندارد یا فراموش کرده ⇒ `password/forgot/*` با OTP.
ورود با OTP در اعتبار بسته است: route های `api/auth/login-otp/*` حذف شدند و provider ی `otp` در
`apps/etebar/lib/auth.ts` فیلتر می‌شود. provider ی `otp` در `packages/core/auth` **باقی** است چون `vakil-yar`
مصرفش می‌کند. OTP فقط در `password/forgot/*` و ثبت‌نام می‌ماند.

### ۷.۴ ثبت‌نام خارج از فهرست

کسی که کد ملی‌اش در `Personnel` نیست فقط وقتی ثبت‌نام می‌کند که `registration.allowOffRoster` روشن باشد (پیش‌فرض
خاموش). `registration.offRosterApproval` دو حالت دارد:

- `NONE` — بی‌تأیید: رکورد ساخته و ورود آزاد است.
- `ADMIN` (پیش‌فرض) — با تأیید مدیر: رکورد با `registrationApprovalStatus = PENDING` و `selfRegisteredOffRoster = true`
  ساخته می‌شود و ورود با `PENDING_APPROVAL` (HTTP 423، از `lib/personnel/attendance.ts`) بسته است تا مدیر تأیید کند.

اگر مسیر صدا زده شود ولی تنظیم خاموش باشد ⇒ `OFF_ROSTER_DISABLED` (403). منطق تنظیم در
`apps/etebar/lib/settings/off-roster-registration.ts`. **صف تأیید مدیر:** `dashboard/personnel/registration-approvals`
با API `api/personnel/registration-approvals` (وضعیت‌ها `NONE`/`PENDING`/`APPROVED`/`REJECTED`، با
`registrationReviewedAt/ById/Note`).

**حذف‌شده:** مسیر خودثبت‌نامی بازنشسته — صفحه‌های `register/personnel/retired/*` و `api/auth/personnel/retired/*`
(همراه `api/auth/register` و `register/actions.ts` که مرده بودند). بازنشستهٔ در فهرست از فرم واحد §۷.۳ ثبت‌نام می‌کند
و `rosterStatus = NOT_LISTED` می‌ماند → ورود آزاد، خرید سهم بسته.

### ۷.۵ پروفایل و خرید سهم

- **`GET /api/personnel/me`** → + `identityStatus`, `identityVerifiedAt`, `mobileVerifiedAt`, `rosterStatus`, `attendanceStatus`, `shareEligibility`
- **`POST /api/personnel/me/identity/verify`** (با ورود) — برای کسانی که قبل از این فیچر ثبت‌نام کرده‌اند: با
  `nationalCode`/`birthDate`/`mobile` خود رکورد + `consent`. سقف ۳ بار در ۲۴ ساعت برای هر پرسنل. موفق → snapshot + `fatherName` خالی پر
- **`PATCH /api/personnel/me`** → اگر `isIdentityCurrent`، تغییر `birthDate` با `409` («پس از احراز هویت فقط مدیر می‌تواند تغییر دهد»)
- **UI `complete-profile`:** کارت «احراز هویت» بالای فرم (وضعیت + دکمهٔ «استعلام از ثبت احوال و شاهکار» + رضایت؛ فعال فقط وقتی کد ملی/تاریخ تولد/موبایل پر است)؛ بعد از تأیید، تاریخ تولد read-only
- **`POST /api/shares/purchase`:** بعد از پیدا کردن پرسنل، `getShareEligibility` (بخش ۶.۳) با در نظر گرفتن
  `roster_enforce_share_purchase` و `identity_mode_share_purchase`. هیچ استعلام خودکاری زده نمی‌شود (تصمیم ۵)،
  جز وقتی تلاش قبلی همین فرد `PROVIDER_ERROR` بوده — آن‌وقت یک بار دوباره سمت سرور
- **`GET /api/shares/me`** → `shareEligibility`؛ در `my-shares/page.tsx` دکمهٔ خرید با پیام دلیل:

| reason | پیام |
|---|---|
| `NOT_IN_LATEST_ROSTER` | «خرید سهم فقط برای کارکنان حاضر در آخرین لیست شرکت امکان‌پذیر است.» |
| `ABSENT` | پیام غیبت (بخش ۷.۲) |
| `PROFILE_INCOMPLETE` | پیام فعلی + لینک تکمیل پروفایل |
| `IDENTITY_UNVERIFIED` | «برای خرید سهم ابتدا احراز هویت کنید.» + لینک |
| `IDENTITY_NEEDS_REVIEW` | «اطلاعات شما در حال بررسی توسط واحد تعاون است.» |

### ۷.۶ تغییر شماره موبایل توسط خود پرسنل

**پیش‌شرط:** `isIdentityCurrent` (کد ملی از قبل با ثبت احوال تأیید شده، وگرنه شاهکار روی کد ملی تأییدنشده معنا ندارد).

**UI:** در `complete-profile` کنار موبایل، دکمهٔ «تغییر شماره» → dialog دو مرحله‌ای.

**API:**

1. **`POST /api/personnel/me/mobile-change/start`** `{ newMobile, consent }`
   - zod + نرمال‌سازی؛ برابر شمارهٔ فعلی نباشد
   - یکتا: هیچ `User.phone` و هیچ `Personnel.mobile` دیگری این شماره را نداشته باشد → `409`
   - محدودیت: ۳ بار در ۲۴ ساعت برای هر پرسنل + محدودیت‌های ۷.۲ روی موبایل جدید
   - `verifyPersonnel({ context: 'MOBILE_CHANGE', checks: ['MOBILE_OWNERSHIP'] })` با کد ملی رکورد و `newMobile`
     (در `enforce` → `NOT_MATCHED` = `MOBILE_NOT_OWNED`)
   - `sendOTP(newMobile)` (همان `lib/otp.ts`)
2. **`POST /api/personnel/me/mobile-change/confirm`** `{ newMobile, otpCode }`
   - `verifyOTP(newMobile, otpCode)`
   - در `enforce`: آخرین `IdentityCheck` `MATCHED` با context `MOBILE_CHANGE` برای همین پرسنل و `newMobile` در ۳۰ دقیقهٔ اخیر
   - تراکنش: `User.phone` + `Personnel.mobile` + snapshot موبایل (`mobileVerified*`) + `ActivityLog` (شمارهٔ قبلی ماسک‌شده)
   - پاسخ `{ success: true, requireReLogin: true }`

**چرا خروج اجباری:** JWT فعلی `phone` قدیم را دارد و همهٔ endpointهای «پرسنلِ خودم» با
`Personnel.mobile === session.user.phone` پیدا می‌شوند — بدون ورود دوباره همه `404` می‌دهند. UI بعد از موفقیت
`signOut({ callbackUrl: '/login?reason=mobile-changed' })` و صفحهٔ لاگین پیام «شماره تغییر کرد؛ با شمارهٔ جدید وارد شوید».

**اعلان:** پیامک به شمارهٔ **قبلی** («شمارهٔ موبایل حساب اعتبار شما تغییر کرد؛ اگر شما نبودید با واحد تعاون تماس
بگیرید») — نیاز به قالب جدید در SMS.ir؛ اگر قالب آماده نبود، به‌جایش `Notification` مدیر. (تصمیم در فاز ۳ با موجودی قالب.)

**مسیر مدیر:** ویرایش موبایل در `PATCH /api/personnel/[id]` مثل امروز می‌ماند؛ فقط `User.phone` متصل هم هم‌زمان
عوض شود (امروز نمی‌شود — باگ پنهان: کاربر با شمارهٔ جدید نمی‌تواند وارد شود) و احراز موبایل خودبه‌خود باطل می‌شود.

### ۷.۷ پنل مدیر

- **جزئیات پرسنل:** کارت «احراز هویت» — badge وضعیت، تاریخ‌ها، جدول `IdentityCheck`ها (نوع، نتیجه، زمینه، زمان،
  `providerRequestId`)، دکمهٔ **«استعلام مجدد»** (`POST /api/personnel/[id]/identity/verify`، context `ADMIN` —
  فقط وقتی تأییدنشده یا خطا خورده؛ روی تأییدشده غیرفعال با tooltip «قبلاً تأیید شده»)؛ در `NEEDS_REVIEW` مقایسهٔ
  کنار‌به‌کنار نام رکورد و ثبت احوال + **«اعمال نام ثبت احوال»** (`POST /api/personnel/[id]/identity/accept-registry`:
  first/last/father از آخرین چک `MATCHED`، snapshot، `RESOLVED`، `ActivityLog`) + «رد و یادداشت». + badge «لیست» و «حضور».
- **فرم ویرایش پرسنل:** هشدار «احراز هویت این فرد باطل می‌شود» قبل از ذخیرهٔ تغییر کد ملی/موبایل/تاریخ تولد پرسنل تأییدشده.
- **لیست پرسنل و سهامداران:** ستون/فیلتر احراز هویت، لیست، حضور (گزارش برای اتاق تعاون).
- **تنظیمات سامانه:** گروه `identity` + شمارندهٔ «استعلام‌های امروز / این ماه» (بدون `SKIPPED_RATE_LIMIT`).

---

## ۸. تست

### ۸.۱ پکیج — `pnpm --filter @atlas/kyc test` (vitest، بدون شبکه)

| فایل | چه چیزی |
|---|---|
| `map-response.spec.ts` | همهٔ نمونه‌های OpenAPI (شاهکار و ثبت احوال: matched/not matched/400)؛ 404/500/503؛ غیر JSON؛ 401/403 (بعد از فاز ۰ با نمونهٔ واقعی)؛ MATCHED با نام خالی |
| `zohal-provider.spec.ts` | `fetch` تزریقی: URL، `POST`، `Bearer`، بدنهٔ snake_case، `Date`→`birth_date`، `requestId`، timeout، خطای شبکه، ورودی نامعتبر → **هیچ fetchی** |
| `national-code.spec.ts` | معتبر/نامعتبر، ده رقم یکسان، ارقام فارسی، padding |
| `mobile.spec.ts` | `+98`، `0098`، `9…`، ارقام فارسی/عربی، فاصله و خط تیره |
| `birth-date.spec.ts` | `1370/01/01`↔`1991-03-21`؛ نیمه‌شب UTC و تهران → یک روز؛ `1403/12/30` معتبر؛ `1404/12/30` نامعتبر |
| `name-match.spec.ts` | ي/ی، ك/ک، نیم‌فاصله، «آخوند صنوبری»=«آخوندصنوبری»، ترتیب معکوس، substring **نه**؛ `splitCombinedName` با فاصله‌های اضافه و بدون `/` |
| `mock-provider.spec.ts` | سناریوهای ۴.۶؛ throw در production |

### ۸.۲ `@atlas/auth`

`pnpm typecheck` برای هر پنج اپ مصرف‌کننده؛ در اعتبار تست واحد `canSignIn` با `db` ساختگی (غایب/حاضر/مامور/مدیر غایب).

### ۸.۳ اعتبار — تست واحد

اولین test runner اعتبار: `vitest` + `"test": "vitest run"` + `apps/etebar/vitest.config.ts` (کپی الگوی bazaar با alias `@`).

| فایل | چه چیزی |
|---|---|
| `lib/identity/status.spec.ts` | snapshot برابر → `VERIFIED`؛ تغییر هر فیلد → `UNVERIFIED`؛ `NEEDS_REVIEW` مقدم |
| `lib/identity/decide.spec.ts` | ماتریس شاهکار × ثبت احوال × نام × فوت؛ short-circuit؛ «قبلاً تأیید شده» → صفر فراخوانی |
| `lib/personnel/share-eligibility.spec.ts` | ترتیب دلایل؛ `ON_MISSION` مجاز؛ `REMOVED`/`NOT_LISTED` رد؛ کلیدهای تنظیمات خاموش |
| `lib/personnel/roster-import/*.spec.ts` | منطق خالص wizard: تشخیص نوع برگه و تاریخ از نام، تطبیق سه‌مرحله‌ای، snapshot و `REMOVED`، اولویت هم‌پوشانی، برگهٔ غیبت (reset + اعمال + ناشناخته + unmatched)، عدم تغییر `mobile`/`birthDate`/`userId`/snapshot احراز |
| `lib/identity/messages.spec.ts` | هر outcome و reason پیام فارسی دارد |

### ۸.۴ سناریوهای end-to-end در dev (provider `mock`)

کانتینر dev، حالت‌ها `enforce`، `roster_enforce_share_purchase=true`. مرورگر داخل نشست؛ بعد از هر سناریو ردیف‌های
`IdentityCheck`/`RosterImport` در دیتابیس چک شود. `data-testid` برای عناصر فرم (`NEW_APP.md` §۷).
**دادهٔ تست:** نسخهٔ ساختگی دو فایل با همان ساختار (۲۰ ردیف، کدهای ملی سناریوی ۴.۶) در
`apps/etebar/scripts/fixtures/roster/` — فایل واقعی پرسنل در تست خودکار استفاده نمی‌شود.

| # | سناریو | انتظار |
|---|---|---|
| 1 | ورود فایل ساختگی «گزارش کارکنان» (سه برگه) | پیش‌نمایش درست؛ commit؛ نام‌ها جدا و نرمال؛ ۲ غیبت و ۱ مامور علامت خورده؛ ردیف‌های unmatched در گزارش |
| 2 | ورود دوبارهٔ همان فایل بدون یک نفر | آن نفر `REMOVED`؛ سهامش دست‌نخورده |
| 3 | ورود «لیست شاغلین» با یک کد ملی هم‌پوشان با رسمی | نوع رسمی حفظ؛ ردیف در گزارش «هم‌پوشان» |
| 4 | ثبت‌نام شاغل (رکورد لیست) مسیر موفق | snapshot و `fatherName` **فقط بعد از OTP** نوشته شده؛ ورود خودکار |
| 5 | کد ملی `0010000011` | `MOBILE_NOT_OWNED`؛ فقط یک ردیف `MOBILE_OWNERSHIP` |
| 6 | `0010000021` / `0010000038` | `IDENTITY_NOT_MATCHED` / پیام کلی با `registryAlive=false` در لاگ |
| 7 | `0010000046` | `NAME_MISMATCH` → `NEEDS_REVIEW`؛ مدیر «اعمال نام» → `RESOLVED`؛ تلاش دوبارهٔ کاربر موفق |
| 8 | `0010000054` / `0010000062` | «موقتاً در دسترس نیست»؛ هیچ تغییری روی رکورد؛ notification مدیر ساخته **نشده** |
| 9 | ۶ تلاش با یک کد ملی | ششمی `RATE_LIMITED` بدون فراخوانی provider |
| 10 | ثبت‌نام فرد «غیبت» | ثبت‌نام و احراز انجام؛ **ورود خودکار نه**؛ پیام غیبت؛ `/login` با OTP → پیام غیبت **و پیامکی ارسال نشده** |
| 11 | فرد حاضر با session باز → ورود لیست غیبت که او را غایب می‌کند → رفرش داشبورد | خروج و پیام غیبت |
| 12 | فرد «مامور» | ورود و خرید سهم آزاد |
| 13 | بازنشسته ثبت‌نام (موفق و `0010000046`) | موفق + ورود آزاد + دکمهٔ خرید با `NOT_IN_LATEST_ROSTER` / رکورد ساخته **نشده** |
| 14 | پرسنل قدیمی ثبت‌نام‌کرده → `my-shares` | خرید بسته با `IDENTITY_UNVERIFIED`؛ «استعلام» در پروفایل → خرید باز |
| 15 | همان فرد دوباره «استعلام» / مدیر «استعلام مجدد» | دکمه غیرفعال؛ API بدون فراخوانی provider برمی‌گردد |
| 16 | تغییر تاریخ تولد پرسنل تأییدشده در پروفایل | `409` |
| 17 | مدیر کد ملی پرسنل تأییدشده را عوض کند | هشدار؛ بعد از ذخیره `UNVERIFIED`؛ خرید بسته |
| 18 | تغییر موبایل مسیر موفق | شاهکار + OTP شمارهٔ جدید → `User.phone` و `Personnel.mobile` عوض؛ خروج اجباری؛ ورود با شمارهٔ جدید؛ خرید سهم همچنان باز (snapshot موبایل جدید) |
| 19 | تغییر موبایل به شمارهٔ کاربر دیگر / با پرسنل تأییدنشده / شاهکار رد | `409` / دکمه غیرفعال + `403` / `MOBILE_NOT_OWNED` و **OTP ارسال نشده** |
| 20 | مدیر موبایل پرسنل را عوض کند | `User.phone` متصل هم عوض؛ ورود با شمارهٔ جدید کار می‌کند |
| 21 | حالت `shadow` + سناریو ۵ | ثبت‌نام موفق؛ لاگ با `mode=shadow`؛ snapshot نوشته **نشده** |
| 22 | همهٔ حالت‌ها `off` | هیچ `IdentityCheck`ی؛ فرم‌ها کار می‌کنند؛ ورود فرد غایب همچنان بسته (گیت غیبت به حالت وابسته نیست) |

### ۸.۵ روی سرور on-prem با زحل واقعی

1. فاز ۰ کامل (IP ثبت‌شده، `curl` از سرور موفق).
2. env روی سرور + compose → `./deploy.sh etebar up` (حالت‌ها `off`).
3. **ورود لیست‌های واقعی** (دو فایل) → بررسی گزارش با واحد تعاون (بدون کد ملی، unmatched غیبت، هم‌پوشان‌ها) → `roster_enforce_share_purchase=true`.
4. «استعلام مجدد» روی رکورد **خود توسعه‌دهنده/مدیر** → دو فراخوانی در پنل زحل؛ `X-Request-ID` = `providerRequestId`.
5. یک ثبت‌نام واقعی با رضایت یک همکار داوطلب در `shadow`؛ یک تغییر موبایل واقعی روی حساب خود توسعه‌دهنده.
6. **یک هفته `shadow`**؛ گزارش نرخ `NOT_MATCHED`/`NAME_MISMATCH` از دادهٔ لیست.
7. بعد از رسیدگی واحد تعاون به `NEEDS_REVIEW`ها → `enforce`.

---

## ۹. فازبندی و چک‌لیست اجرا

کار روی `main`، بدون شاخه؛ هر فاز کامیت(های) جدا.

### فاز ۰ — پیش‌نیاز (بخش ۳)
- [x] توکن، شارژ، تعرفه — توکن نهایی روی `.env.production` سرور on-prem تنظیم شد (۱۴۰۵/۰۶/۲۵، توسط کاربر)؛ شارژ/تعرفهٔ دقیق هنوز جدا رصد نشده
- [x] IP خروجی سرور و کانتینر بررسی و ثبت شد (۱۴۰۵/۰۶/۲۵) — هر دو `188.210.79.208` (سرور با `curl`، کانتینر `etebar` با `fetch` واقعی node)؛ تونل `wg0` روی ترافیک خروجی این کانتینر اثر ندارد
- [x] smoke واقعی از داخل کانتینر production (۱۴۰۵/۰۶/۲۵): `POST /services/inquiry/shahkar` با کد ملی ساختگی `0010000011` و موبایل `09120000000` → `HTTP 200`, `{"data":{"matched":false}}` (`result:1`، `NOT_MATCHED` واقعی — نه FORBIDDEN/UNAUTHORIZED)؛ همچنین با توکن عمداً نامعتبر → `HTTP 401`, `{"error_code":"not_authenticated"}` (نمونهٔ مستندنشدهٔ قبلی، الان ثبت شد). **۴۰۳ (IP ثبت‌نشده) هنوز دیده نشده** چون تستی از IP ثبت‌نشده انجام نشد
- [ ] متن رضایت نهایی شد
- [ ] فایل‌های لیست به `docs/etebar/file-samples/` منتقل شدند

### فاز ۱ — پکیج‌های هسته
- [x] `@atlas/kyc`: اسکلت + `README.md` (API کامل + مثال ۱۵ خطی)
- [x] `utils/*` + تست · provider زحل + fixture + تست · mock + تست · `scripts/smoke.ts`
- [x] DRY: کد ملی و تطبیق نام در اعتبار → پکیج؛ میزبان در کامیت جدا
- [x] `@atlas/auth`: `canSignIn` + typecheck پنج اپ
- [x] `test` و `typecheck` سبز

**انحراف از طرح (۱۴۰۵/۰۶/۲۲، فاز ۱):**

- `packages/core/kyc/src/providers/zohal/__fixtures__/generic-error-{404,500,503}.json` نمونهٔ
  واقعی OpenAPI ندارند (فقط ۲۰۰ و ۴۰۰ per-path مستند است؛ ۴۰۱/۴۰۳/۴۰۴/۵۰۰/۵۰۳ فقط در جدول کلی
  توضیحات API‌اند، بدون بدنهٔ JSON). بدنهٔ این سه فایل از همان جدول ساخته شد؛ باید در smoke test
  فاز ۰ با نمونهٔ واقعی سرور جای این‌ها بنشیند (توضیح کامل در `__fixtures__/README.md`).
- `isValidJalaliDate`/`toJalaliBirthDate` سال کبیسهٔ جلالی را با تقریب چرخهٔ ۳۳ساله محاسبه
  می‌کنند (نه الگوریتم دقیق `jalCal`)، تا وابستگی جدید اضافه نشود؛ با سال‌های کبیسهٔ معاصر
  (`…۱۳۹۹، ۱۴۰۳…`) یکی است و برای بازهٔ تاریخ تولد پرسنل کافی است.
- typecheck پنج اپ مصرف‌کننده `@atlas/auth`: چهار اپ (اعتبار، بازار، حقوق‌دستمزد، کالاپیکس) سبزند.
  `ai-print` دو خطای از پیش‌موجود دارد (بدون `types/next-auth.d.ts`، پس `Session['user']`
  augment نشده) — با `git stash` تأیید شد که همین دو خطا روی نسخهٔ قبل از این فاز هم بوده؛ افزودن
  `canSignIn` خطای جدیدی اضافه نکرد. رفع این گپ جدا پیگیری می‌شود (خارج از دامنهٔ این فاز).

### فاز ۲ — دیتابیس اعتبار
- [x] migration `add_personnel_roster_attendance` (بخش ۶.۱)
- [x] migration `add_identity_verification` (بخش ۶.۲)
- [x] `db:generate:etebar` روی هاست
- [x] کلیدهای تنظیمات در `lib/constants/settings.ts` (پیش‌فرض خاموش)

**انحراف از طرح (۱۴۰۵/۰۶/۲۲، فاز ۲):**

- هر دو migration دستی نوشته شدند (روش ۲ سند `DATABASE_MIGRATIONS.md`)، نه با `prisma migrate dev`؛
  دیتابیس dev از قبل drift نامرتبط با این فاز داشت (جدول `SupplierSettlement` و چند تغییر دیگر که با
  `db push` وارد شده بودند، بدون migration ثبت‌شده) و `migrate dev` برای رفع آن `migrate reset`
  (پاک‌شدن کامل دادهٔ dev) پیشنهاد می‌داد. برای جلوگیری از این پاک‌سازی نامرتبط، SQL هر دو migration
  دستی نوشته شد (الگوی idempotent با `IF NOT EXISTS`/`DO $$ ... EXCEPTION`، مطابق نمونه‌های سند)،
  با `prisma db execute --file` روی دیتابیس dev اجرا و با `prisma migrate resolve --applied` در
  تاریخچهٔ migration ثبت شد. بعد از هر دو migration، `prisma migrate status` → «Database schema is
  up to date!» و ری‌استارت کامل کانتینر → «No pending migrations to apply.» تأیید شد. این drift
  قبلی (که ربطی به فاز ۲ ندارد) هنوز حل‌نشده باقی مانده و باید جدا پیگیری شود.
- `ensureSystemSettings` (`apps/etebar/lib/settings/get-settings.ts`) از حالت «فقط وقتی جدول خالی
  است seed کن» به «کلیدهای گمشده را idempotent درج کن» تغییر کرد (طبق درخواست این فاز)، تا سه کلید
  جدید گروه `identity` روی دیتابیس‌های موجود (از جمله پروداکشن) هم بدون seed دوباره ظاهر شوند.
- کلیدهای تنظیمات (`identity_mode_registration` و بقیه) با نام‌گذاری زیرخط (`snake_case`) اضافه
  شدند، نه با الگوی نقطه‌ای بقیهٔ `DEFAULT_SYSTEM_SETTINGS` (مثل `credit.maxAmount`) — دقیقاً طبق نام
  کلیدهای مشخص‌شده در بخش ۷.۲ سند، که با کلید از‌پیش‌موجود `service_fee_rate` (استفاده‌شده در همین
  فایل ولی خارج از لیست `DEFAULT_SYSTEM_SETTINGS`) هم‌خوان است.
- در `RosterImport` و `IdentityCheck`، فیلدهای `organizationId`/`importedById`/`actorUserId` عمداً
  بدون `@relation` (FK) نگه داشته شدند — دقیقاً طبق مدل بخش ۶.۱/۶.۲ سند که برخلاف مدل‌های مشابه دیگر
  (مثل `ImportLog`) این فیلدها را relation نکرده؛ سازگار با «نگهداری دائمی» تصمیم کاربر (حذف کاربر/
  سازمان رکورد ممیزی را قفل یا حذف نمی‌کند). فقط `IdentityCheck.personnel` طبق سند relation دارد
  (`onDelete: SetNull`).

### فاز ۳ — ورود لیست کارکنان و غیبت
- [x] منطق خالص `lib/personnel/roster-import/*` + تست
- [x] `preview` / `commit` API + wizard `/dashboard/personnel/roster-import` + تاریخچه
- [x] ستون/فیلتر/badge لیست و حضور
- [x] `lib/personnel/attendance.ts` + `canSignIn` اعتبار + `dashboard/layout.tsx` + `identify` و `login-otp/send` (حذف‌شده ۱۴۰۵/۰۸/۰۹)

**ساختار واقعی (۱۴۰۵/۰۶/۲۳، فاز ۳):**

```
apps/etebar/lib/personnel/
├── attendance.ts             getSignInBlock · personnelCanSignIn · absentSignInMessage (+ attendance.spec.ts)
├── roster-display.ts         کلید badge/فیلتر «لیست» و «حضور» + شرط Prisma فیلترها
└── roster-import/
    ├── types.ts              union‌های هم‌ارز enumها (بدون Prisma) · ROSTER_WRITABLE_KEYS
    ├── detect.ts             نوع برگه · تاریخ از نام · ردیف سرستون · نگاشت پیش‌فرض · ستون‌های لازم
    ├── parse-rows.ts         نرمال‌سازی ردیف (normalizePersianText، splitCombinedName، کد ملی)
    ├── plan-list.ts          تطبیق سه‌مرحله‌ای · هم‌پوشانی · snapshot/REMOVED
    ├── plan-attendance.ts    reset → غیبت/مامور · ناشناخته · unmatched
    ├── plan-workbook.ts      schema پیکربندی · ترتیب اجرا (غیبت آخر) · پیش‌نمایش زنجیره‌ای · هشدار ۱۰٪
    ├── report.ts             شدت هر نوع ردیف گزارش · CSV
    ├── read-workbook.ts      سلول‌های خام همهٔ برگه‌ها با @atlas/excel-import (مرورگر و سرور)
    ├── server.ts             (Prisma) تصویر رکوردها · commit تراکنشی · ROSTER_IMPORT_ROLES
    ├── request.ts            (Next) احراز نقش · پارس multipart · خلاصهٔ پاسخ
    └── *.spec.ts · test-helpers.ts
apps/etebar/app/api/personnel/roster-import/   route.ts (GET تاریخچه) · preview · commit · [id]/report (CSV)
apps/etebar/app/dashboard/personnel/roster-import/   page.tsx (wizard) · history/page.tsx · _components/*
apps/etebar/scripts/fixtures/roster/          generate.ts + ۴ فایل xlsx ساختگی (سناریوهای ۱، ۲، ۳، ۱۱)
```

تست: `pnpm --filter @atlas/etebar test` (vitest، ۵۰ تست) · فایل‌های ساختگی: `pnpm exec tsx scripts/fixtures/roster/generate.ts`
(از `apps/etebar`؛ استثنای `.gitignore` برای همین پوشه اضافه شد).

**تأیید زنده در dev (۱۴۰۵/۰۶/۲۳):** در یک سازمان آزمایشی مجزا («سازمان آزمایشی ورود لیست»، کاربر ADMIN و سه کاربر
PERSONNEL دستی متصل به رکوردهای فایل ساختگی) — دادهٔ سازمان dev اصلی دست نخورد (۳۵۸۸ رکورد، همه `NOT_LISTED`/`PRESENT`).

| # | نتیجه |
|---|---|
| 1 | wizard: نوع/تاریخ سه برگه از نام (با فاصلهٔ انتهایی) و ستون بی‌نام غیبت درست تشخیص داده شد؛ پیش‌نمایش ۱۰+۳ جدید، ۲ غیبت، ۱ مامور، ۲ unmatched، ۱ «بدون کد ملی» — بعد از پیش‌نمایش صفر ردیف در DB؛ commit → ۱۳ `Personnel` با نام جدا و نرمال (ي/ك→ی/ک)، `employmentType` نگاشت‌شده، ۳ `RosterImport` + ۳ `ActivityLog` |
| 2 | فایل بدون 900010 (تاریخ 14050612): ۰ جدید، ۹+۳ به‌روز، ۱ `REMOVED` (رکورد حذف نشد؛ `Share.quantity=7`، `mobile`، `birthDate` و `userId` کاربران متصل دست‌نخورده)؛ ۱ از ۱۰ = ۱۰٪ → هشدار قرمز نه (قاعده «بیش از ۱۰٪») |
| 3 | پیمانکاری: ۴ جدید، گزارش `OVERLAP`/`INVALID_NATIONAL_CODE`/`NAME_INVALID`؛ 900009 همچنان `PERMANENT` بدون فیلد پیمان؛ کد ملی نامعتبر با `nationalCode=null` ساخته شد. هشدار قرمز: همان فایل با نوع اشتباه «رسمی» در پیش‌نمایش → «۸ از ۹» (commit نشد) |
| 10 (ورود) | فرد غایب (900002): `identify` → 423 با پیام غیبت و تاریخ لیست، UI به مرحلهٔ OTP نرفت؛ `login-otp/send` مستقیم → 423؛ تعداد ردیف `OTP` قبل/بعد برابر (پیامکی ارسال نشد)؛ provider «otp» با کد معتبر دستی → خطای 423 و کد `isUsed=false`، `lastLoginAt=null` |
| 11 | PERSONNEL حاضر (900003) با session باز در داشبورد → مدیر برگهٔ غیبت 14050615 را commit کرد → رفرش داشبورد → `/login?reason=absent&date=1405%2F06%2F15` با پیام غیبت و session خالی؛ `/dashboard` بعدی → `/login` (بدون حلقه) |
| 12 | فرد مامور (900005): ورود OTP موفق، داشبورد و `my-shares` باز؛ `GET /api/shares/me` 200 (گیت خرید با لیست/حضور مال فاز ۴ است) |

همچنین: فیلتر «حضور=غیبت» دقیقاً سه نفر غایب با badge درست؛ `roster=REMOVED` فقط 900010؛ کارت «لیست کارکنان و حضور»
در جزئیات؛ تاریخچه ۸ ردیف و دانلود CSV (`text/csv`، سرستون فارسی)؛ نقش PERSONNEL → API 403 و صفحه redirect به داشبورد.

**انحراف از طرح (۱۴۰۵/۰۶/۲۳، فاز ۳):**

- **قفل هم‌روندی روی کل ورود لیستِ سازمان** (`hashtext('roster-import:' || organizationId)`)، نه `organizationId + listType`
  (§۷.۱): قاعدهٔ هم‌پوشانی وضعیت نوع‌های دیگر را می‌خواند؛ دو ورود هم‌زمان PERMANENT و CONTRACTOR با قفل جدا
  می‌توانستند `rosterListType` یک فرد مشترک را روی هم بازنویسی کنند. ورود لیست عملیات نادر مدیر است، پس سریال‌کردن
  همهٔ نوع‌ها هزینه‌ای ندارد.
- **برنامه داخل تراکنش دوباره ساخته می‌شود**، نه از نتیجهٔ پیش‌نمایش: کلاینت فایل و پیکربندی را در `commit` دوباره
  می‌فرستد (API بی‌حالت) تا تغییر بین پیش‌نمایش و تأیید یا ورود هم‌زمان نادیده نماند. اگر برگه‌ای شکست بخورد، برگه‌های
  قبلی (هر کدام تراکنش خودش) ثبت‌شده می‌مانند و پاسخ خطا `committedSheets` را برمی‌گرداند.
- **تشخیص سرستون** با `detect.ts → findHeaderRow` (اولین ردیف با دست‌کم دو سرستون شناخته‌شده)، نه `analyzeExcelFile`:
  الگوریتم «ردیف با بیشترین سلول پر» روی برگهٔ غیبت واقعی غلط است (ردیف‌های «غیبت/مامور» یک سلول بیشتر از سرستون
  دارند) و ستون‌های بی‌نام را هم کلاً کنار می‌گذارد. خواندن سلول‌ها همچنان با `@atlas/excel-import`
  (`analyzeExcelFile` برای نام برگه‌ها + `readExcelData`) است.
- **نقش‌ها با فهرست صریح `ROSTER_IMPORT_ROLES`** (`lib/personnel/roster-import/server.ts`)، چون در ماتریس
  `@atlas/auth/rbac` مجوزی دقیقاً برای SUPER_ADMIN/ADMIN/ORGANIZATION_ADMIN نیست (`personnel:edit` اپراتور را هم
  دارد). صفحهٔ لیست پرسنل از قبل ORGANIZATION_ADMIN را راه نمی‌دهد؛ دکمه‌ها برای ADMIN/SUPER_ADMIN دیده می‌شوند و
  ORGANIZATION_ADMIN مستقیم با آدرس wizard کار می‌کند.
- **قواعد تکمیلی تطبیق** (سند تصریح نکرده بود): کد ملی و شماره پرسنلی که به دو رکورد متفاوت اشاره کنند →
  `CODE_CONFLICT` و ردیف اعمال نمی‌شود؛ fallback نام فقط با رکوردی «سازگار» (کد ملی/پرسنلیِ متفاوت با ردیف ندارد)؛
  کد متعلق به پرسنل soft-delete‌شده → `DELETED_RECORD` (unique constraint اجازهٔ ساخت نمی‌دهد و بازگرداندن خودکار
  نادرست است)؛ کد خالی رکورد فقط اگر مال رکورد دیگری نباشد پر می‌شود (`CODE_NOT_FILLED`)؛ ردیف تکراری در فایل →
  `DUPLICATE_IN_FILE`؛ نام بدون «/» → ردیف اعمال نمی‌شود ولی رکورد پیدا‌شده‌اش `REMOVED` هم نمی‌شود (دادهٔ ناقص، نه
  غیبت از لیست). هر نوع لیست در یک فایل حداکثر یک برگه (وگرنه snapshot برگهٔ دوم افراد برگهٔ اول را REMOVED می‌کند).
- **`RosterImport` برگهٔ غیبت:** `updatedCount` = رکوردهایی که وضعیت حضورشان واقعاً عوض شد (از جمله برگشت به PRESENT)؛
  تعداد غیبت/مامور/reset در `report` ذخیره می‌شود. `errorCount` شامل `INVALID_NATIONAL_CODE` هم هست (ردیف با کد ملی
  `null` اعمال شده، ولی طبق §۷.۱ «در گزارش خطا» است). `report = { counts, listedBefore | absentCount…, entries }`.
- **redirect غیبت با تاریخ:** `dashboard/layout.tsx` به `/login?reason=absent&date=…` می‌رود تا پیام §۷.۲ تاریخ لیست را
  داشته باشد؛ `proxy.ts` اجازه می‌دهد `/login?reason=…` با session باز هم باز شود (وگرنه حلقهٔ redirect به داشبورد) و
  صفحهٔ لاگین `signOut` سمت کلاینت می‌کند. امضای `getSignInBlock` به‌جای `userId` شیء `{ id, role }` می‌گیرد تا قاعدهٔ
  «فقط PERSONNEL» هم در همان یک منبع باشد.
- **متن پیام غیبت در `fa.json`** (`auth.login.absent.*`) و سرور همان را می‌خواند؛ پیام‌های خطای API مثل بقیهٔ اعتبار
  فارسی ثابت‌اند. `toLatinDigits` از `@atlas/kyc/utils` export شد (به‌جای کپی در اپ).
- **`test-helpers.ts`** کنار specها و `typecheck` در `package.json` اعتبار اضافه شد. vitest هشدار «ESM syntax in a file
  loaded as CommonJS» برای `vitest.config.ts` می‌دهد (همان وضع bazaar؛ اثری ندارد).
- **لیست پرسنل** در UI کارتی است؛ badge «لیست» و «حضور» روی کارت‌ها و ستون در `personnel-table.tsx` (که فعلاً جایی
  رندر نمی‌شود) اضافه شد.

### فاز ۴ — سرور احراز هویت
- [x] اتصال پکیج (سه جا، از فاز ۱ برقرار بود) + env در `.env*.example` و compose
- [x] `lib/identity/*` + `lib/personnel/share-eligibility.ts`
- [x] `verify`، `send-otp`، `register` (شاغل) + `retired/create`، `retired/register`
- [x] `GET/PATCH /api/personnel/me` + `me/identity/verify` + `me/mobile-change/{start,confirm}`
- [x] `POST /api/shares/purchase` + `GET /api/shares/me`
- [x] `personnel/[id]/identity/{verify,accept-registry}` + هم‌گام‌سازی `User.phone` در PATCH مدیر
- [x] notification مدیر برای خطاهای پیکربندی

**ساختار واقعی (۱۴۰۵/۰۶/۲۳، فاز ۴):**

```
apps/etebar/lib/identity/
├── provider.ts             getKycProvider() — singleton، الگوی lib/sms.ts؛ ETEBAR_KYC_PROVIDER=mock صریح، وگرنه zohal
├── settings.ts              getIdentityModeRegistration/SharePurchase · getRosterEnforceSharePurchase · IDENTITY_ADMIN_ROLES
├── status.ts                isIdentityCurrent · isMobileCurrent · getIdentityStatus (+ status.spec.ts)
├── decide.ts                decideIdentity (خالص) → IdentityOutcome (+ decide.spec.ts)
├── messages.ts               identityOutcomeMessage → پیام فارسی + httpStatus (+ messages.spec.ts)
├── mask.ts                   maskNationalCode — فقط ۴ رقم آخر در console/لاگ
├── notify-admin.ts           notifyAdminsOfConfigError — CONFIG_ERROR_CODES، حداکثر یکی در ساعت برای هر کد
├── rate-limit.ts             isWithinRateLimit — pg_advisory_xact_lock روی هش کد ملی
├── verify-personnel.ts       verifyPersonnel (orchestrator) + wasRecentlyVerified
└── jalali-birth-date.ts      jalaliBirthDateToGregorian (+ jalali-birth-date.spec.ts)
apps/etebar/lib/personnel/
├── share-eligibility.ts          getShareEligibility (+ share-eligibility.spec.ts)
└── share-eligibility-messages.ts  SHARE_ELIGIBILITY_MESSAGES
apps/etebar/app/api/
├── auth/personnel/{verify,register,retired/create,retired/register}/route.ts   (به‌روزشده)
├── personnel/me/route.ts                          (GET/PATCH به‌روزشده)
├── personnel/me/identity/verify/route.ts          (جدید)
├── personnel/me/mobile-change/{start,confirm}/route.ts   (جدید)
├── personnel/[id]/route.ts                        (PATCH: هم‌گام‌سازی User.phone)
├── personnel/[id]/identity/{verify,accept-registry}/route.ts   (جدید)
└── shares/{purchase,me}/route.ts                  (به‌روزشده — getShareEligibility)
```

تست: `pnpm --filter @atlas/etebar test` (vitest، ۹۳ تست، همه سبز) · `pnpm --filter @atlas/etebar typecheck` و `lint` سبز (۰ خطا؛ ۳۷ هشدار از پیش‌موجود بی‌ربط).

**تأیید زنده در dev (۱۴۰۵/۰۶/۲۳، provider mock، `identity_mode_registration`/`identity_mode_share_purchase=enforce`، `roster_enforce_share_purchase=true`)** — روی همان «سازمان آزمایشی ورود لیست» فاز ۳:

| # | نتیجه |
|---|---|
| 4 | ثبت‌نام شاغل (910001) مسیر موفق: `verify` دو ردیف `MATCHED` لاگ کرد؛ `register` بعد از OTP `identityVerifiedAt`/`mobileVerifiedAt` نوشت؛ `signInBlocked: null` |
| 5 | کد ملی `0010000011`: `verify` → `MOBILE_NOT_OWNED`؛ فقط یک ردیف `MOBILE_OWNERSHIP` (ثبت احوال هرگز فراخوانی نشد) |
| 6 | `0010000021`/`0010000038` روی رکوردهای فاز ۳ (900002/900003) با «استعلام مجدد» مدیر: `IDENTITY_NOT_MATCHED` و `IDENTITY_DECEASED`؛ `identityVerifiedAt` دست‌نخورده ماند |
| 7 | `0010000046` (900004): `verify` → `NAME_MISMATCH` → `identityReviewStatus=NEEDS_REVIEW`؛ «اعمال نام ثبت احوال» مدیر → نام «آزمون آزمایشی‌زاده» + `RESOLVED`؛ تلاش دوبارهٔ `verify` با نام تازه → موفق **بدون ردیف `IdentityCheck` جدید** (قبلاً تأیید شده) |
| 8 | `0010000054` (900005، مدیر) و `0010000062` (900006، ثبت‌نام): هر دو پیام «موقتاً در دسترس نیست»؛ رکورد دست‌نخورده؛ **هیچ Notification مدیری ساخته نشد** (این دو کد جزء `CONFIG_ERROR_CODES` نیستند) |
| 9 | ۶ تلاش `verify` با یک کد ملی تازه: بعد از رسیدن مجموع ردیف‌های `IdentityCheck` آن کد ملی به ۵، تلاش‌های بعدی `RATE_LIMITED` با `SKIPPED_RATE_LIMIT` و صفر فراخوانی provider — به دلیل شمارش بر مبنای ردیف نه تلاش (انحراف زیر) این‌جا زودتر از تلاش ششم رخ داد |
| 13 | ثبت‌نام بازنشسته: کد ملی تازه با نام مطابق fallback provider آزمایشی → موفق (`rosterStatus=NOT_LISTED`)؛ کد ملی تازهٔ دیگر با نام نامطابق → `NAME_MISMATCH`، **هیچ `Personnel`ای ساخته نشد** (چک قبل از ساخت رکورد)؛ `shares/me` رکورد موفق → `NOT_IN_LATEST_ROSTER` |
| 14 | پرسنل «قدیمی» (910002، ثبت‌نام‌شده با `identity_mode=off`) بعد از تکمیل پروفایل: `shares/me` → `IDENTITY_UNVERIFIED`؛ `POST me/identity/verify` → موفق؛ `shares/me` → `ok:true` |
| 15 | تلاش دوبارهٔ `me/identity/verify` با همان مقادیر: موفق، **صفر ردیف جدید** `IdentityCheck`؛ «استعلام مجدد» مدیر روی همین رکورد → ۴۰۹ «قبلاً تأیید شده» |
| 16 | تغییر `birthDate` در `PATCH /api/personnel/me` روی پرسنل تأییدشده → ۴۰۹ |
| 17 | تغییر `nationalCode` توسط مدیر (`PATCH /api/personnel/[id]`) روی پرسنل تأییدشده → `identityStatus` خودکار `UNVERIFIED` شد (بدون کد اضافه، فقط با محاسبهٔ `isIdentityCurrent`)؛ `shares/me` → `IDENTITY_UNVERIFIED` |
| 18 | تغییر موبایل مسیر موفق: `start` → شاهکار موفق + OTP؛ `confirm` → `User.phone` و `Personnel.mobile` هر دو عوض شدند؛ ورود با شمارهٔ جدید کار کرد؛ `shares/me` همچنان `ok:true` |
| 19 | `start` با شمارهٔ متعلق به کاربر دیگر → ۴۰۹؛ `start` روی پرسنل تأییدنشده → ۴۰۰ («ابتدا کد ملی باید تأیید شده باشد») |
| 20 | مدیر موبایل پرسنل (900003) را عوض کرد → `User.phone` متصل هم هم‌زمان عوض شد؛ `identify` با شمارهٔ جدید کاربر را پیدا کرد (سپس با گیت غیبت — بی‌ربط به این تغییر — رد شد) |
| 21 | حالت `shadow` + کد `0010000011`: `verify`/`register` موفق شدند؛ لاگ با `mode=shadow`؛ **snapshot نوشته نشد** (`identityVerifiedAt`/`mobileVerifiedAt` خالی ماندند) |
| 22 | همهٔ حالت‌ها `off`: ثبت‌نام موفق با **صفر ردیف `IdentityCheck` جدید**؛ گیت غیبت همچنان کار کرد (به تنظیمات وابسته نیست) |

**انحراف از طرح (۱۴۰۵/۰۶/۲۳، فاز ۴):**

- **باگ واقعی پیدا و رفع شد در حین تست زنده:** فیلدهای `birthDate` ورودی کاربر در فرم‌های احراز هویت رشتهٔ جلالی‌اند (`YYYY/MM/DD`)، ولی `Personnel.birthDate` ستون میلادی است. کد اولیهٔ `register`، `retired/register` و `me/identity/verify` مستقیماً `new Date(birthDate)` می‌زد که `"1370/01/01"` را به‌غلط سال میلادی ۱۳۷۰ پارس می‌کرد — نتیجه: `identityVerifiedBirthDate` (رشتهٔ جلالی درست) با `toJalaliBirthDate(personnel.birthDate)` (از رقم میلادی خراب) هرگز یکی نمی‌شد و `isIdentityCurrent` همیشه `false` می‌ماند، یعنی «قبلاً تأیید شده» و گیت خرید سهم برای همه خراب بود. رفع: `lib/identity/jalali-birth-date.ts` (`jalaliBirthDateToGregorian`، با `toGregorian` از `@atlas/persian-date`) و هر سه محل اصلاح شد؛ در تست زنده (سناریوی ۱۴) با یک رکورد واقعی پیش و بعد از رفع تأیید شد.
- **`IdentityOutcome` نوع `VERIFIED` یک فیلد اختیاری `registryPerson` هم دارد** (فراتر از جدول تایپ سند ۷.۲) — چون بدونش هیچ‌راهی برای پرکردن `fatherName اگر خالی` (بند صریح ۷.۳) در `register`/`retired/register`/`me/identity/verify` نبود؛ `decide.ts` این را روی مسیر موفق ثبت احوال هم برمی‌گرداند، نه فقط `NAME_MISMATCH`.
- **`verifyPersonnel` خودش snapshot را روی `Personnel` نمی‌نویسد** — هر context جدا تصمیم می‌گیرد: `PROFILE`/`ADMIN`/تلاش دوبارهٔ `SHARE_PURCHASE` بلافاصله می‌نویسند (چک و اثر همان یک درخواست سرورند)؛ `REGISTER`/`REGISTER_RETIRED`/`MOBILE_CHANGE` که بین چک و اثر یک OTP فاصله می‌اندازد، endpoint بعدی با `wasRecentlyVerified` دوباره از دیتابیس می‌خواند (به کلاینت اعتماد نمی‌شود) — دقیقاً طبق تصریح سند برای `REGISTER`، به `REGISTER_RETIRED` و `MOBILE_CHANGE` هم تعمیم داده شد چون همان مشکل را دارند.
- **`REGISTER_RETIRED`: چک `verifyPersonnel` با `personnelId: null` لاگ می‌شود** (رکورد بعد از چک ساخته می‌شود، طبق §۷.۴)، پس `wasRecentlyVerified` برای این context عمداً روی `personnelId` فیلتر نمی‌کند — فقط کد ملی/موبایل/تاریخ تولد/زمان.
- **`PROFILE` و `ADMIN` همیشه `mode: 'enforce'`اند**، بدون توجه به `identity_mode_registration`/`identity_mode_share_purchase` — این دو اقدام صریح و مستقل کاربر/مدیرند («استعلام» در پروفایل، «استعلام مجدد» در پنل)، نه بخشی از جریان پیش‌فرض ثبت‌نام/خرید که تنظیمات rollout رویش اثر دارد.
- **محدودیت تلاش بر مبنای شمارش ردیف `IdentityCheck` است، نه شمارش «تلاش»** (دقیقاً طبق توضیح فایل در §۷.۲: «rate-limit.ts شمارش IdentityCheck در ۲۴ ساعت») — چون هر تلاش موفق تا دو ردیف (شاهکار + ثبت احوال) می‌سازد، سقف عملی «۵ ردیف» زودتر از «۵ تلاش» کامل می‌رسد (در تست زنده بعد از ۳ تلاش تمام‌عیار). سناریوی ۹ سند («تلاش ششم مسدود») با این شمارش رقم دقیق را عوض می‌کند ولی رفتار ضدسوءاستفادهٔ خواسته‌شده (رد بدون فراخوانی provider بعد از سقف) را برآورده می‌کند.
- **قفل هم‌روندی محدودیت تلاش فقط دور شمارش است، نه دور کل چک** — تراکنش با `pg_advisory_xact_lock` فقط شمارش+تصمیم رد/قبول را می‌پوشاند (سریع)؛ فراخوانی provider (تا ۲۰ ثانیه) و درج ردیف نهایی لاگ **بیرون** از تراکنش انجام می‌شود تا کانکشن دیتابیس برای یک استعلام کند قفل نماند. این برخلاف عبارت تحت‌اللفظی «شمارش و درج در یک تراکنش» در §۷.۲ است؛ پنجرهٔ رقابتی باقی‌مانده (چند تلاش هم‌زمان دقیقاً روی مرز سقف) با تصمیم کاربر («این سقف هزینه نیست») همخوان است.
- **endpoint «رد و یادداشت» (§۷.۷) ساخته نشد** — چک‌لیست فاز ۴ فقط `verify` و `accept-registry` را مشخص کرده بود؛ رد با یادداشت را می‌توان با `PATCH /api/personnel/[id]` عمومی (`identityReviewNote`/`identityReviewStatus`) پوشاند یا در UI فاز ۵ اضافه کرد.
- **بیلد داکر اعتبار در این نشست تأیید نشد** — مرحلهٔ `npm install -g turbo` در `docker/prod/Dockerfile` به یک رجیستری npm داخلی (`host.docker.internal:8081`) نیاز دارد که از این نشست در دسترس نبود (محدودیت شبکهٔ محیط، نه مشکل کد). `typecheck`، `lint` (۰ خطا) و `vitest` (۹۳ تست) همه سبزند؛ بیلد باید جدا روی هاست واقعی تأیید شود.

**اصلاحات بعد از بازبینی فاز ۴ (۱۴۰۵/۰۶/۲۴):**

آزمون با **زحل واقعی** (توکن تست، پکیج `@atlas/kyc` از طریق `pnpm --filter @atlas/kyc smoke`): توکن غلط → `UNAUTHORIZED`؛
کد ملی ساختگی → شاهکار `NOT_MATCHED`، ثبت احوال `NOT_MATCHED`؛ تاریخ نامعتبر → `INVALID_INPUT/birthDate`؛ و یک
احراز کامل موفق با اطلاعات خود کاربر (با رضایت، بدون ذخیره در لاگ/fixture) → هر دو `MATCHED`، شاهکار ~۱٫۲ث و
ثبت احوال ~۲٫۷ث. **یافتهٔ مهم:** ثبت احوال نام را با «ي»/«ك» عربی و بدون فاصله بعد از «سيد» برمی‌گرداند.

| # | مشکل | اثر | رفع |
|---|---|---|---|
| 1 | `register` شاغل تاریخ تولد ایمپورت‌شده را نگه می‌داشت (`personnel.birthDate ?? …`) ولی snapshot تاریخ ورودی را | اگر تاریخ لیست با تاریخ واقعی فرق داشت، فرد بلافاصله بعد از ثبت‌نام «تأییدنشده» می‌شد و برای خرید دوباره استعلام پولی می‌خورد (۳۴۶ رکورد dev تاریخ ایمپورتی دارند) | `lib/identity/apply-verification.ts → verifiedPersonnelData`: بعد از احراز، کد ملی/تاریخ تولد/نام همان مقدار تأییدشده؛ **تنها منبع** برای هر شش مسیر نوشتن |
| 2 | `toJalaliBirthDate('1370/1/5')` صفر نمی‌گذاشت، ولی فرم `1370/1/5` را قبول می‌کند | snapshot `1370/1/5` هرگز با `1370/01/05` (از `Date`) برابر نمی‌شد | صفرگذاری در پکیج + تست |
| 3 | `verify` هر بار دو فراخوانی پولی می‌زد (snapshot فقط بعد از OTP نوشته می‌شود) | رهاکردن ثبت‌نام و شروع دوباره = هزینهٔ تکراری؛ خلاف تصمیم ۵ | `verifyPersonnel` نتیجهٔ `MATCHED` قبلی با همان ورودی (در هر context، همان provider) را دوباره استفاده می‌کند: ردیف جدید با `IdentityCheck.reusedFromId`، `durationMs=0`، بدون فراخوانی |
| 4 | محدودیت تلاش ردیف‌های `SKIPPED_RATE_LIMIT` را هم می‌شمرد؛ ۲۰ برای هر IP | هر تلاش ردشده قفل را تمدید می‌کرد؛ روز ثبت‌نام جمعی از شبکهٔ اداری بعد از ~۱۰ نفر همه رد می‌شدند | فقط فراخوانی واقعی شمرده می‌شود (۱۰ برای هر کد ملی/موبایل ≈ ۵ تلاش)؛ IP حذف؛ محدودیت فقط وقتی فراخوانی پولی در راه است |
| 5 | تلاش دوبارهٔ خرید سهم با «هر `PROVIDER_ERROR` در تاریخچه» فعال می‌شد | کسی که بعد از یک خطای قدیمی `NOT_MATCHED` گرفته، با هر کلیک خرید دوباره استعلام پولی می‌خورد؛ بدون محدودیت | فقط وقتی **آخرین** چک `PROVIDER_ERROR` است + `rateLimit` |
| 6 | اختلاف «سید»/غلط تایپی لیست با ثبت احوال → `NAME_MISMATCH` برای همه | صف دستی بزرگ واحد تعاون | تصمیم کاربر: ثبت احوال مرجع است. تطبیق نام فقط وقتی رکوردِ موجود **کد ملی ندارد** و کد ملی از ورودی آمده (تنها حالت claim رکورد همکار)؛ در بقیه، نام رکورد با ثبت احوال اصلاح می‌شود |
| 7 | نام ثبت احوال خام (با «ي») روی `firstName` نوشته می‌شد (`accept-registry`) | جست‌وجو پیدا نمی‌کرد | `firstName`/`lastName`/`fatherName` = `normalizePersianText(ثبت احوال)`؛ خام در ستون‌های جدید `Personnel.registryFirstName/LastName/FatherName`؛ `User.name` هم‌گام؛ ActivityLog «اصلاح نام با ثبت احوال» وقتی نام واقعاً عوض شد |

migration: `20260915120000_add_personnel_registry_names` (دستی، روش ۲ — `Personnel.registry*` + `IdentityCheck.reusedFromId`).
تست: `@atlas/kyc` ۷۴ و اعتبار ۱۰۱ تست سبز؛ typecheck سبز.

**تأیید زنده (dev، mock، enforce)** — دو سازمان آزمایشی جدا (`…00a2`، `…00a3`) تا دادهٔ فاز ۳–۵ دست نخورد:

| سناریو | نتیجه |
|---|---|
| رکورد 920001 با کد ملی `0010000046` و نام لیست «آزمون آزمایشی» + تاریخ ایمپورتی 1990-01-01؛ ورود تاریخ `1370/1/5` | `verify` موفق (قبلاً `NAME_MISMATCH`)؛ لاگ `birthDate=1370/01/05` |
| همان `verify` دوباره | موفق؛ دو ردیف با `reusedFromId` و `durationMs=0` |
| رکورد 920002 **بدون** کد ملی، کاربر `0010000046` می‌دهد | `NAME_MISMATCH` → `NEEDS_REVIEW`؛ ثبت احوال از نتیجهٔ قبلی reuse، شاهکار (موبایل دیگر) فراخوانی شد |
| `send-otp` + `register` برای 920001 | نام رکورد و `User.name` = «آزمون آزمایشی‌زاده»، `registry*` پر، `birthDate` = 1991-03-25 (= `1370/01/05`، snapshot جاری)، ActivityLog «اصلاح نام با ثبت احوال» |
| `accept-registry` مدیر روی 920002 | نام نرمال + `registry*` + کد ملی + `RESOLVED` + snapshot موبایل + ActivityLog |

### فاز ۵ — UI احراز هویت
- [x] `register/personnel/step-1` و `success` (غیبت) · `retired/step-1`
- [x] کارت احراز + قفل تاریخ تولد + dialog تغییر موبایل در `complete-profile`
- [x] گیت دکمهٔ خرید در `my-shares` با پیام دلیل
- [x] کارت احراز + بررسی نام در جزئیات پرسنل؛ هشدار فرم ویرایش
- [x] پیام‌های `/login?reason=absent|mobile-changed`
- [x] گروه `identity` + شمارندهٔ مصرف در تنظیمات
- [x] i18n: `apps/etebar/i18n/messages/fa.json` و `en.json`

**ساختار واقعی (۱۴۰۵/۰۶/۲۴، فاز ۵):**

```
apps/etebar/lib/personnel/identity-display.ts          IDENTITY_FILTER_VALUES · IDENTITY_BADGE_VARIANT · identityFilterWhere
apps/etebar/app/dashboard/personnel/_components/
├── identity-badge.tsx                                 هم‌الگو با RosterBadge/AttendanceBadge
apps/etebar/app/dashboard/personnel/[id]/components/
├── identity-card.tsx                                  کارت احراز پنل مدیر: badge، تاریخ‌ها، نام خام ثبت احوال،
│                                                       جدول IdentityCheck (ردیف reuse با «از نتیجهٔ قبلی»)،
│                                                       «استعلام مجدد»، مقایسهٔ نام + «اعمال نام»/«رد و یادداشت»
apps/etebar/app/dashboard/my-shares/complete-profile/_components/
├── identity-verification-card.tsx                      کارت خودسرویس: وضعیت + رضایت + دکمهٔ استعلام
├── mobile-change-dialog.tsx                             dialog دو مرحله‌ای شاهکار + OTP (InputOTP از @atlas/ui)
apps/etebar/app/api/settings/identity-stats/route.ts     شمارندهٔ امروز/این ماه (سازمان‌محدود، بدون SKIPPED_RATE_LIMIT/reused)
apps/etebar/app/dashboard/settings/_components/identity-settings-form.tsx   تب «احراز هویت» + شمارنده‌ها
```

انحراف از طرح (۱۴۰۵/۰۶/۲۴، فاز ۵):

- **API کوچک اما ضروری برای UI** (خارج از محدودهٔ سخت‌گیرانهٔ «فقط اگر باگ»، ولی مستقیماً برای همین چک‌لیست لازم بود): `verify` مرحلهٔ ۱ ثبت‌نام حالا `attendanceStatus` هم برمی‌گرداند (برای پیام پیشاپیش غیبت در مرحلهٔ ۳)؛ `GET /api/personnel/[id]` حالا `identityChecks` (۳۰ ردیف آخر) را هم include می‌کند؛ `PATCH /api/personnel/[id]` حالا `identityReviewStatus`/`identityReviewNote` را می‌پذیرد (دقیقاً طبق یادداشت انحراف فاز ۴ برای «رد و یادداشت»)؛ `GET /api/personnel` و `GET /api/shares` فیلتر `identity` و فیلد محاسبه‌شدهٔ `identityStatus` دارند.
- **فیلتر لیست پرسنل/سهامداران عمداً از `OR` استفاده نمی‌کند** (`identityFilterWhere` در `lib/personnel/identity-display.ts`) — چون `where.OR` قبلاً برای جست‌وجوی متنی استفاده می‌شود؛ حالت UNVERIFIED با `NOT` نوشته شده تا با `OR` جست‌وجو تداخل نکند (هر دو در یک سطح spread می‌شوند).
- **UI واقعی فهرست پرسنل کارتی است، نه جدولی** — `personnel-table.tsx` (که ستون اضافه شد، طبق تصریح سند) جایی رندر نمی‌شود (یادداشت فاز ۳)؛ ستون/فیلتر احراز واقعاً در `personnel-cards.tsx` اضافه شد (کشف‌شده حین تأیید زنده در مرورگر).
- **همزمان با این فاز، نشست دیگری** روی همین `main` کامیت `847163f6` (اصلاحات بعد از بازبینی فاز ۴ با زحل واقعی: ثبت احوال مرجع نام، `Personnel.registry*`، `IdentityCheck.reusedFromId`، حذف محدودیت IP) را زد — بدون تداخل فایل با این فاز. کارت احراز مدیر و شمارندهٔ تنظیمات مطابق آن به‌روزرسانی شدند: نمایش نام خام ثبت احوال، برچسب «از نتیجهٔ قبلی» برای ردیف‌های `reusedFromId`، و حذف ردیف‌های reuse از شمارندهٔ استعلام.
- **قفل تاریخ تولد در `complete-profile`** با شرط سادهٔ `identityStatus === 'VERIFIED'` (نه محاسبهٔ مجزای `isIdentityCurrent`) — چون VERIFIED از قبل یعنی هر دو snapshot (هویت و موبایل) با رکورد فعلی هم‌خوان‌اند؛ ساده‌تر از افزودن فیلدهای snapshot خام به پاسخ `GET /api/personnel/me`.
- **هشدار فرم ویرایش مدیر** فقط برای سه فیلد حساس (`nationalCode`, `birthDate`, `mobile`) در `EditPersonalInfo` (تنها جایی که این سه فیلد ویرایش می‌شوند) با شرط سادهٔ «`identityVerifiedAt` یا `mobileVerifiedAt` پر است» — نه `isIdentityCurrent` دقیق، چون کامپوننت کلاینت است و نیازی به وارد کردن import محاسباتی سرور نبود.

**تأیید زنده در dev (۱۴۰۵/۰۶/۲۴، مرورگر داخل نشست، provider mock، `enforce`/`enforce`/`roster_enforce_share_purchase=true` — مقادیر از پیش همین‌طور بودند)** — سازمان «سازمان آزمایشی ورود لیست» (`…00a1`، همان فاز ۳/۴)؛ داده و شمارندهٔ تنظیمات فقط از این سازمان و نشست فعلی است:

| # | سناریو ۸.۴ | نتیجهٔ راه UI |
|---|---|---|
| 4 | ثبت‌نام پرسنل تازه (کد ملی معمولی، NATIONAL mode) کامل | فرم مرحلهٔ ۱ با کد ملی/تاریخ تولد/رضایت جدید؛ `verify`→`send-otp`→OTP (از DB خوانده شد)→`register` 201؛ دو `IdentityCheck` `MATCHED`؛ snapshot نوشته شد |
| 5 | کد ملی `0010000011` («استعلام مجدد» مدیر روی 900001) | ۴۲۲ `MOBILE_NOT_OWNED`؛ toast پیام دقیق سند؛ یک ردیف `IdentityCheck` جدید context=ADMIN |
| 9 | محدودیت تلاش | کد بررسی نشد جداگانه (سقف تازه طبق کامیت هم‌زمان ۱۰ فراخوانی واقعی/روز است، نه ۵) |
| 10 | ثبت‌نام فرد «غیبت» (رکورد آزمایشی attendanceStatus=ABSENT) | مرحلهٔ ۳ بنر هشدار غیبت پیش از ثبت؛ ثبت موفق با `signInBlocked:'ABSENT'`؛ صفحهٔ موفقیت پیام غیبت؛ **ورود خودکار نه** |
| 10 (ورود) | همان کاربر تازه‌ثبت‌شده وارد شود | `/login` → ۴۲۳ با پیام و تاریخ لیست غیبت؛ صفر ردیف `OTP` جدید |
| 14 | پرسنل تأییدنشده (900001) در `complete-profile` | کارت با badge «تأییدنشده»؛ رضایت + دکمه؛ کد ملی 900001 خودش سناریوی `0010000011` است → تلاش با ۴۲۲ و toast صحیح (اثبات مسیر خطا) |
| 18 | تغییر موبایل مسیر موفق (910002) | `start`→OTP→`confirm` 200؛ `Personnel.mobile`/`mobileVerifiedNumber`/`User.phone` هر سه هم‌زمان عوض شدند (کوئری DB)؛ `signOut`→`/login?reason=mobile-changed` با بنر؛ ورود با شمارهٔ جدید موفق؛ `my-shares` دکمهٔ خرید همچنان باز و dialog خرید باز شد |
| 19 (نیمه) | `start` با پرسنل تأییدنشده (900001) | ۴۰۰ «ابتدا باید کد ملی شما با ثبت احوال تأیید شده باشد»؛ دکمه به‌جای غیرفعال‌شدن، خطا را در dialog نشان می‌دهد (UX معادل) |
| 17 | مدیر کد ملی پرسنل تأییدشده (910002) را عوض کند | AlertDialog «احراز هویت این فرد باطل می‌شود» با متن دقیق ظاهر شد؛ «لغو» → رکورد دست‌نخورده ماند (تأیید DB) |
| — | لیست پرسنل | badge/فیلتر «احراز هویت» روی کارت‌ها (نه جدول) کار کرد؛ فیلتر VERIFIED دقیقاً همان‌های تأییدشده را نشان داد |
| — | لیست سهامداران | ستون/فیلتر احراز هویت کار کرد (فیلتر VERIFIED روی تنها سهامدار UNVERIFIED → صفر نتیجه) |
| — | تنظیمات | تب «احراز هویت» + شمارندهٔ امروز/این ماه دقیقاً با شمارش مستقیم دیتابیس (سازمان‌محدود، بدون rate-limit/reuse) برابر بود؛ ذخیرهٔ تنظیمات موفق |
| — | جزئیات پرسنل (مدیر) | نام خام ثبت احوال و برچسب «از نتیجهٔ قبلی» با دادهٔ نشست هم‌زمان (`…00a2`, فقط مشاهده، بدون تغییر) تأیید شد |

سناریوهای ۱، ۲، ۳، ۶، ۷، ۸، ۱۱، ۱۲، ۱۳، ۱۵، ۱۶، ۲۰، ۲۱، ۲۲ در فاز ۳/۴ از راه API/DB تأیید شده بودند (جدول‌های همان فازها)؛ رفتار UI معادلشان (badge، پیام‌ها، قفل فیلد) با بازبینی کد + موارد بالا هم‌خوان است ولی جداگانه از راه کلیک در این نشست تکرار نشد — چون یا به دادهٔ mock ویژه‌ای نیاز داشت که با رکورد ثبت‌نام‌شدهٔ موجود سازمان همخوانی نداشت (۶، ۷، ۸، ۱۳) یا آپلود فایل واقعی می‌خواست (تکمیل کامل پروفایل برای دیدن پیام `IDENTITY_UNVERIFIED`/`IDENTITY_NEEDS_REVIEW` مستقل از `PROFILE_INCOMPLETE`).

### فاز ۶ — تست (ممیزی مستقل، ۱۴۰۵/۰۶/۲۴)
- [x] vitest در اعتبار + تست‌های ۸.۲ و ۸.۳ — `pnpm --filter @atlas/kyc test` (۷۴ تست) و
      `typecheck`؛ `pnpm --filter @atlas/etebar test` (۱۰۱ تست)؛ `typecheck` هر پنج اپ مصرف‌کنندهٔ
      `@atlas/auth` (اعتبار، بازار، حقوق‌دستمزد، کالاپیکس، ai-print) — همه سبز، بدون خطا.
- [x] فایل‌های ساختگی لیست در `scripts/fixtures/roster/` — همان ۴ فایل فاز ۳ (کد ملی
      checksum-ساخته، نام خیالی)، دوباره import شدند.
- [x] ۲۲ سناریوی ۸.۴ با ردیف دیتابیس (+ اسکرین‌شات برای موارد UI) — سازمان آزمایشی **تازه و جدا**
      (`00000000-0000-4000-8000-0000000000f6`، «سازمان آزمایشی ممیزی فاز ۶») تا کاملاً مستقل از
      دادهٔ نشست‌های قبلی باشد. نتیجه در جدول زیر.
- [x] `pnpm --filter @atlas/etebar lint` سبز (۰ خطا؛ ۳۷ هشدار از پیش‌موجود بی‌ربط، همان فاز ۴).
      build داکر اعتبار: سیم‌کشی (`turbo prune @atlas/etebar --docker` → `@atlas/kyc` در خروجی؛
      `transpilePackages`/`tsconfig paths` درست) مستقیماً تأیید شد. بیلد کامل ایمیج ۴ بار تلاش شد
      (registry عمومی npmjs.org چون رجیستری داخلی از این نشست در دسترس نبود، دقیقاً مثل فاز ۴) —
      هر بار ۹۲۸ از ۹۲۹ پکیج نصب شد، فقط `@prisma/client@7.8.0` (۲۸ مگابایت) به دلیل پهنای‌باند
      کم sandbox timeout خورد (`curl` مستقیم هم با ۶۰ ثانیه فقط ۱۰ از ۲۸ مگابایت آورد، یعنی محیطی
      است نه کد). باید جدا روی سرور on-prem واقعی (رجیستری داخلی، `docs/core/ops/ONPREM_REMOTE_BUILD.md`)
      یا لپ‌تاپ (nexus محلی) تأیید شود.

**۲۲ سناریوی ۸.۴ — نتیجهٔ ممیزی مستقل (سازمان `…00f6`، provider `mock`):**

| # | سناریو | نتیجه |
|---|---|---|
| 1 | ورود فایل «گزارش کارکنان» (۳ برگه) | پیش‌نمایش و commit درست؛ ۱۰+۳ جدید، نام‌ها جدا و نرمال (ي/ك→ی/ک)، ۲ غیبت + ۱ مامور، ۲ unmatched، ۱ بدون کد ملی — دقیقاً طبق fixture |
| 2 | ورود دوبارهٔ فایل بدون یک نفر (900010) | `900010` → `REMOVED`؛ import تکراری همان فایل (اشتباهی، دو بار اجرا شد) idempotent بود — بار دوم صفر تغییر اضافه، اثبات جانبی امن‌بودن دوباره‌ورود |
| 3 | ورود «لیست شاغلین» (پیمانکاری) با هم‌پوشانی | ۴ جدید؛ `OVERLAP` برای کد ملی مشترک با رسمی (نوع رسمی حفظ شد)؛ `INVALID_NATIONAL_CODE` و `NAME_INVALID` در گزارش خطا |
| 4 | ثبت‌نام شاغل (کد پرسنلی+کد ملی معمولی) مسیر موفق | `verify`→OTP(از DB)→`register`؛ دو `IdentityCheck` `MATCHED`؛ snapshot و `userId` بعد از OTP نوشته شد؛ ورود خودکار |
| 5 | کد ملی `0010000011` | `MOBILE_NOT_OWNED` با پیام دقیق سند؛ فقط یک ردیف `MOBILE_OWNERSHIP` (ثبت احوال فراخوانی نشد) |
| 6 | `0010000021` (NOT_MATCHED) / `0010000038` (فوت‌شده) | «استعلام مجدد» مدیر: پیام «کد ملی و تاریخ تولد با ثبت احوال مطابقت ندارد» / پیام عمومی با `registryAlive=false` در لاگ (به کاربر افشا نشد) |
| 7 | `0010000046` (نام رکورد با ثبت احوال نمی‌خواند) | رکورد از قبل کد ملی داشت → طبق تصمیم «ثبت احوال مرجع است»، نام رکورد خودکار با نام ثبت احوال («آزمون آزمایشی‌زاده») جایگزین شد، **بدون** `NEEDS_REVIEW` — رفتار درست طبق اصلاح بعد از بازبینی فاز ۴؛ در همین سناریو **یک باگ واقعی پیدا و رفع شد** (زیر) |
| 8 | `0010000054` (SERVICE_UNAVAILABLE) / `0010000062` (TIMEOUT) | هر دو پیام «سامانهٔ استعلام موقتاً در دسترس نیست»؛ رکورد دست‌نخورده؛ صفر `Notification` مدیر (این دو کد جزء `CONFIG_ERROR_CODES` نیستند) |
| 9 | تلاش‌های مکرر با یک کد ملی | از طریق `verify` عمومی: ۵ فراخوانی واقعی موفق (`NOT_MATCHED`) بعد سقف رسید، تلاش‌های بعدی `SKIPPED_RATE_LIMIT` بدون فراخوانی provider — دقیقاً سقف `MAX_PROVIDER_CALLS_PER_NATIONAL_CODE=10` (۱۰ ردیف واقعی، سپس رد). **یافته:** «استعلام مجدد» مدیر عمداً محدودیت تلاش ندارد (`rateLimit` پاس داده نمی‌شود در `personnel/[id]/identity/verify/route.ts`) — طبق طراحی `rate-limit.ts` («فقط مسیرهای بدون ورود»)، نه باگ |
| 10 | ثبت‌نام پرسنل «غیبت» (رکورد تازه با کد ملی معتبر عادی) | `verify`→`attendanceStatus:'ABSENT'` برگشت؛ ثبت‌نام کامل با `signInBlocked:'ABSENT'`؛ `identify` بعدی → ۴۲۳ با پیام و تاریخ لیست، **صفر OTP جدید** ارسال شد |
| 11 | پرسنل حاضر با session باز → روی همان رکورد `attendanceStatus='ABSENT'` ست شد (شبیه‌سازی ورود برگهٔ غیبت) → رفرش `/dashboard` | ریدایرکت به `/login?reason=absent&date=…` با بنر قرمز دقیق؛ session خالی (فرم لاگین بدون مقدار) |
| 12 | پرسنل «مامور» (رکورد تازه) | ثبت‌نام و ورود خودکار آزاد؛ `shares/me` بدون دلیل مرتبط با حضور (فقط `PROFILE_INCOMPLETE` چون پروفایل کامل نشده بود) |
| 13 | ثبت‌نام بازنشسته (`retired/create`) | نام مطابق fallback provider آزمایشی («کاربر آزمایشی») → موفق. **یافتهٔ مهم:** با کد ملی تازهٔ *دیگر* و نام **نامطابق** هم موفق شد (نه `NAME_MISMATCH`) — چون `personnelId` برای بازنشستهٔ تازه از ابتدا `null` است و `recordNameMustMatch` بدون `personnelId` چک نمی‌کند؛ نام نهایی رکورد در پایان با نام واقعی ثبت احوال نوشته می‌شود (بی‌خطر)، ولی این با یادداشت قبلی فاز ۴ («نام نامطابق → `NAME_MISMATCH`») فرق دارد — آن مشاهده مال قبل از اصلاح «ثبت احوال مرجع است» (۸۴۷۱۶۳f۶) بوده. **این endpoint را در دیتابیس چندسازمانی استفاده نکنید** — یافتهٔ جدی‌تر در ادامه |
| 14 | پرسنل «قدیمی» (snapshot ریست‌شده، پروفایل تکمیل‌شده) | `shares/me` → `IDENTITY_UNVERIFIED`؛ `POST me/identity/verify` → موفق؛ `shares/me` → `ok:true` |
| 15 | تلاش دوبارهٔ `me/identity/verify` (همان مقادیر) / «استعلام مجدد» مدیر روی رکورد تأییدشده | صفر ردیف `IdentityCheck` جدید (موفق، بدون فراخوانی) / ۴۰۹ «این رکورد قبلاً تأیید شده است» |
| 16 | تغییر `birthDate` در `PATCH /api/personnel/me` روی رکورد تأییدشده | ۴۰۹ «پس از احراز هویت، تاریخ تولد را فقط مدیر می‌تواند تغییر دهد» |
| 17 | مدیر `nationalCode` رکورد تأییدشده را عوض کند | موفق (۲۰۰)؛ بلافاصله `shares/me` → `IDENTITY_UNVERIFIED` — بدون کد اضافه، فقط با محاسبهٔ `isIdentityCurrent` |
| 18 | تغییر موبایل self-service (شاهکار+OTP) | `start`→OTP→`confirm` → `Personnel.mobile`/`User.phone`/`mobileVerifiedNumber` هر سه هم‌زمان عوض شدند؛ session قبلی از کار افتاد (۴۰۴ روی `/api/shares/me`)؛ ورود با شمارهٔ جدید کار کرد؛ `shares/me` همچنان `ok:true` |
| 19 | `start` با شمارهٔ متعلق به کاربر دیگر / روی پرسنل تأییدنشده | ۴۰۹ «این شماره موبایل قبلاً برای حساب دیگری ثبت شده است» / ۴۰۰ «ابتدا باید کد ملی شما با ثبت احوال تأیید شده باشد» |
| 20 | مدیر موبایل پرسنل را عوض کند | `Personnel.mobile` و `User.phone` هم‌زمان عوض شدند؛ ورود با شمارهٔ جدید (۲۰۰) کار کرد |
| 21 | حالت `shadow` + سناریو ۵ (`0010000011`) | ثبت‌نام موفق؛ لاگ با `mode=shadow`، `outcome=NOT_MATCHED` (واقعی، فقط اجرا نشد)؛ `identityVerifiedAt` نوشته **نشد** |
| 22 | همهٔ حالت‌ها `off` | ثبت‌نام موفق با **صفر ردیف `IdentityCheck` جدید**؛ گیت غیبت همچنان کار کرد (۴۲۳، مستقل از تنظیمات) |

**باگ پیدا و رفع شده (سناریو ۷، حین ممیزی):** کارت احراز هویت پنل مدیر
(`apps/etebar/app/dashboard/personnel/[id]/components/identity-card.tsx`) بعد از «استعلام مجدد»
یا «اعمال نام» موفق، badge را همچنان «تأییدنشده» نشان می‌داد. علت: `getIdentityStatus(p)` سمت
**کلاینت** روی `personnel` گرفته‌شده از `fetch().json()` صدا زده می‌شد؛ بعد از JSON،
`Personnel.birthDate` (ستون `Date`) به رشتهٔ ISO میلادی تبدیل می‌شود، و `toJalaliBirthDate`
برای ورودی رشته‌ای فرض می‌کند از قبل جلالی است (فقط padding می‌کند) — پس رشتهٔ ISO دست‌نخورده
برمی‌گشت و هرگز با `identityVerifiedBirthDate` (جلالی واقعی) برابر نمی‌شد، یعنی `isIdentityCurrent`
همیشه `false`. همان الگویی که `/api/personnel` (لیست) و `/api/personnel/me` از قبل درست انجام
می‌دادند — `identityStatus` را **سرور** (با `birthDate` هنوز از نوع `Date`) حساب می‌کند و رشتهٔ
نتیجه را برمی‌گرداند — حالا به `GET /api/personnel/[id]/route.ts` هم اضافه شد؛ کارت دیگر خودش
`getIdentityStatus` صدا نمی‌زند، فقط `p.identityStatus` را می‌خواند. `typecheck` سبز؛ رفع با
بازبینی مرورگری (badge بعد از رفع فوراً «تأیید شده» شد) تأیید شد.

**ریسک معماری پیدا و مستندشده (سناریوهای ۴ و ۱۳، رفع نشده — خارج از scope «کمترین تغییر»):**
`POST /api/auth/personnel/verify` پرسنل را با `db.personnel.findFirst({ where: { personnelCode |
nationalCode } })` پیدا می‌کند — **بدون `organizationId`**. `POST /api/auth/personnel/retired/create`
سازمان را با `db.organization.findFirst()` **بدون هیچ فیلتری** تعیین می‌کند (این دومی از قبل در
`ROADMAP.md` به‌عنوان بدهی فنی شناخته‌شده بود). در دیتابیس dev این پلتفرم که چند سازمان همزمان
دارد (سازمان‌های آزمایشی فازهای قبل + سازمان واقعی «تعاونی مصرف کارکنان شرکت گاز استان خراسان
رضوی»)، این در حین ممیزی **واقعاً رخ داد دوبار**: یک تست ثبت‌نام (سناریو ۴، با کد پرسنلی یکسان با
یک رکورد فاز ۳) روی رکورد سازمان آزمایشیِ **قدیمی‌تر** نشست، نه سازمان تازهٔ این ممیزی؛ و یک تست
ثبت‌نام بازنشسته (سناریو ۱۳) روی سازمان **واقعی مشتری** نشست. هر دو فوراً شناسایی و پاک‌سازی شدند
(رکورد/User/IdentityCheck حذف، بدون اثر روی دادهٔ واقعی). امروز چون هر دیپلوی on-prem فقط یک
سازمان واقعی دارد بی‌خطر است؛ جزئیات، چرایی رفع‌نکردن در همین فاز، و پیشنهاد راه‌حل در
`docs/etebar/ROADMAP.md` (بخش «اولویت ۱»).

### فاز ۷ — استقرار
- [ ] مراحل ۸.۵ به ترتیب؛ `enforce` بعد از هفتهٔ `shadow` — **بخشی انجام شد (۱۴۰۵/۰۶/۲۵):**
      مرحلهٔ ۱ (فاز ۰) و ۲ (env + compose + deploy با حالت‌های `off`) انجام شد — `docker-compose.etebar-onprem.yml`
      (تگ ایمیج `image:` سرویس etebar که هنوز به رجیستری قدیمی/راکد `registry.aatilis.ir/atlas/etebar:latest` اشاره
      می‌کرد، هم‌زمان به `atlas/etebar:local` اصلاح شد — طبق الگوی bazaar/kalapix، وگرنه build جدید هیچ‌وقت واقعاً
      deploy نمی‌شد)؛ `deploy-onprem-remote.sh etebar --yes` سورس را sync و روی سرور build کرد، ۴ migration معلق
      (roster/attendance، identity، registry-names، shareholder-register) با `migrate deploy` داخل entrypoint اعمال
      شد، کانتینر `atlas-etebar-prod` سالم بالا آمد (health/login `200`)، بازار/کالاپیکس دست‌نخورده ماندند.
      مرحلهٔ ۳ (۱۴۰۵/۰۶/۲۵، تأیید کاربر): ورود لیست‌های واقعی (رسمی ۸۹۹ ردیف، قرارداد موقت ۱۶۶، ارکان
      ثالث/CONTRACTOR ۲۳۸۲؛ ستون «پرسنلی» فایل واقعی با نام هدر متفاوت از الگوهای شناخته‌شده بود، دستی
      نگاشت شد) با اسکریپت یک‌بارهٔ داخل کانتینر `atlas/etebar-builder:local` (نه wizard مرورگر — ورود با
      رمز عبور مدیر ممنوع است) انجام و commit شد: ۲۰ پرسنل جدید، ۳۴۱۴ به‌روزرسانی به `LISTED`، ۰ حذف
      (اولین ورود)؛ سپس `roster_enforce_share_purchase=true` شد. مرحلهٔ ۴ (استعلام مجدد دستی) و ۵ (ثبت‌نام/
      تغییر موبایل واقعی داوطلب) هنوز باز. `identity_mode_registration`/`identity_mode_share_purchase`
      به `shadow` تغییر کردند (۱۴۰۵/۰۶/۲۵) — هفتهٔ `shadow` (مرحلهٔ ۶) از همین تاریخ شروع می‌شود؛ `enforce`
      (مرحلهٔ ۷) فقط با تصمیم صریح کاربر بعد از یک هفته. استعلام دسته‌ای ۳۵۲ سهامدار عمداً انجام نشد —
      کاربر خودش بعد از شارژ کیف پول زحل از پنل مدیر انجام می‌دهد.

### فاز ۸ — مستندات (۱۴۰۵/۰۶/۲۴)
- [x] این سند → «پیاده‌سازی شد (dev)» + تغییرات واقعی (بالا)
- [x] `PERSONNEL_SIGNUP.md` (فیلدهای مرحلهٔ ۱، خطاها، غیبت، §۱۲ تغییر موبایل) · `SHAREHOLDER.md` (گیت خرید) · `BULK_IMPORT.md` (لینک به ورود لیست)
- [x] `docs/etebar/ROADMAP.md` · `docs/etebar/CHANGELOG.md`
- [x] `packages/core/auth` README (جدید) برای `canSignIn`
- [x] `docs/core/integrations/zohal/README.md` → لینک به `packages/core/kyc/README.md`

---

## ۱۰. ریسک‌ها

| ریسک | اثر | کاهش |
|---|---|---|
| IP خروجی از تونل `wg0` | همهٔ استعلام‌ها `FORBIDDEN` | چک فاز ۰ داخل کانتینر؛ notification مدیر |
| تمام‌شدن شارژ زحل | ثبت‌نام/خرید در `enforce` قفل | notification روی اولین خطا؛ شمارندهٔ مصرف؛ برگشت سریع به `shadow` از تنظیمات |
| نبودن سقف کلی هزینه | سوءاستفاده از endpoint عمومی | محدودیت تلاش هر کد ملی/موبایل/IP؛ اعتبارسنجی محلی قبل از شبکه؛ «قبلاً تأیید شده» → صفر فراخوانی |
| دادهٔ لیست: نام «خانوادگی / نام» ناهم‌شکل، حروف عربی، کد ملی گمشده/نامعتبر | ناهم‌خوانی و `NEEDS_REVIEW` | نرمال‌سازی؛ گزارش پیش‌نمایش؛ نام رکورد تأییدشده با لیست بازنویسی نمی‌شود؛ هفتهٔ `shadow` |
| ورود لیست ناقص (برگهٔ اشتباه) همه را `REMOVED` کند | خرید سهم برای همه بسته | پیش‌نمایش با تعداد حذف‌شده‌ها و هشدار قرمز اگر > ۱۰٪؛ ورود لیست بعدی درستش برمی‌گرداند (چیزی حذف نمی‌شود) |
| ورود برگهٔ غیبت اشتباه | ورود افراد بسته | همان پیش‌نمایش + ورود دوبارهٔ برگهٔ درست (snapshot) فوراً اصلاح می‌کند |
| نشت اطلاعات ثبت احوال | حریم خصوصی | هیچ فیلد ثبت احوال در پاسخ عمومی؛ لاگ فقط برای مدیر؛ ماسک در کنسول؛ فایل‌های لیست نادیده در git |
| سیم‌کارت به نام همسر/والدین | کاربر واقعی رد می‌شود | پیام روشن؛ الزام اتاق تعاون، بدون استثنا (تصمیم کاربر) |
| تغییر `@atlas/auth` روی پنج اپ | شکست ورود اپ‌های دیگر | hook اختیاری؛ typecheck همه؛ تست ورود یک اپ دیگر (bazaar) در dev |
| تغییر API زحل (`v0`) | شکست | نگاشت در یک فایل با fixture؛ `BAD_RESPONSE` + raw لاگ |
| `verify`/`retired/create` به سازمان محدود نیستند (یافتهٔ فاز ۶، ۱۴۰۵/۰۶/۲۴) | روی دیتابیسی با بیش از یک سازمان، ثبت‌نام می‌تواند روی رکورد سازمان دیگری بنشیند — در ممیزی واقعاً رخ داد | امروز بی‌خطر (هر دیپلوی on-prem یک سازمان واقعی دارد)؛ قبل از افزودن سازمان دوم واقعی باید حل شود — جزئیات و راه‌حل پیشنهادی در `docs/etebar/ROADMAP.md` |

---

## ۱۱. مراجع

- API زحل: [`docs/core/integrations/zohal/api-1.json`](../../core/integrations/zohal/api-1.json) · [zohal.io/documents](https://zohal.io/documents)
- لایه‌ها: [`FEATURE_PACKAGES.md`](../../core/architecture/FEATURE_PACKAGES.md) · الگوی provider: [`packages/core/sms`](../../../packages/core/sms) · ورود: [`packages/core/auth`](../../../packages/core/auth)
- ثبت‌نام پرسنل: [`PERSONNEL_SIGNUP.md`](./PERSONNEL_SIGNUP.md) · سهامداران: [`SHAREHOLDER.md`](./SHAREHOLDER.md) · ورود دسته‌ای: [`BULK_IMPORT.md`](./BULK_IMPORT.md)
- migration: [`DATABASE_MIGRATIONS.md`](../../core/DATABASE_MIGRATIONS.md) · سرور on-prem و IP: [`ETEBAR_ONPREM.md`](../../core/ops/ETEBAR_ONPREM.md)
- تله‌های مونوریپو: [`NEW_APP.md`](../../core/playbook/NEW_APP.md) §۶–۷

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۴ (فاز ۵)
