# PROJECT_CONTEXT.md
# سامانه میزبان (Mizban — Accommodation & Hospitality Management)
# نسخه: 1.1.0 | تاریخ: 1405/04/26

---

## ⚠️ دستورالعمل استفاده
> **این فایل را در ابتدای هر تسک جدید بخوانید.**
> هر تصمیم معماری، مدل داده یا قاعده کسب‌وکار باید با این مستند سازگار باشد.
> در صورت تناقض بین این فایل و هر منبع دیگر، **این فایل مرجع نهایی است.**

---

## 1. خلاصه اجرایی

### 1.1 چشم‌انداز
**میزبان** یک سامانه‌ی چندمستأجره (Multi-Tenant) برای **مدیریت اسکان و میزبانی** است که برای
مسجد، حسینیه، هتل، مهمانسرا، موکب اربعین و مراکز مشابه استفاده می‌شود. هسته‌ی سامانه حول
**پذیرش مهمان، صدور کارت تردد، و کنترل ورود** می‌چرخد و زیرسیستم‌های **امانات** و **خیرات**
را نیز پوشش می‌دهد. هر مشتری از طریق **بخش تنظیمات** سامانه را متناسب با امکانات خود کانفیگ می‌کند.

### 1.2 موارد کاربرد (Venue Types)
`MOSQUE` مسجد · `HOSSEINIEH` حسینیه · `HOTEL` هتل · `GUESTHOUSE` مهمانسرا · `MOWKEB` موکب · `OTHER`

### 1.3 نقش‌ها (Roles)
> بروزرسانی: نقش‌های عملیاتی دیگر role جدا نیستند؛ یک نقش واحد `OPERATOR` با `Module[]` واگذارشده (چندتایی، مستقل از نقش) — پیاده‌سازی واقعی schema.

| نقش | دسترسی |
|-----|--------|
| `SUPERADMIN` | فرا-سازمانی؛ مدیریت همه‌ی مستأجرها/deployها (مالک محصول) |
| `ADMIN` | مدیر یک مجموعه؛ کاربران، دوره‌ها، تنظیمات، گزارش‌ها، نظرسنجی، پیامک |
| `OPERATOR` | اجرایی؛ دسترسی فقط به ماژول‌های واگذارشده از `Module[]` (`RECEPTION`/`GATE`/`DEPOSIT`) |

### 1.4 خلاصه‌ی فنی
- **Next.js only** (بدون NestJS): Next.js 16 App Router + Route Handlers، NextAuth v4 (JWT)، Prisma 6، React Query، react-hook-form + zod، Zustand.
- **UI**: Metronic + Tailwind v4، RTL کامل، تاریخ جلالی از `@atlas/persian-date` (طبق `docs/core/AGENT_TEMPLATE.md`).
- **Multi-Tenant**: همه‌ی مدل‌ها `tenantId` دارند؛ `SUPERADMIN` فرا-سازمانی.
- **استقرار**: on-prem روی یک PC ویندوزی با Docker؛ استفاده از طریق مرورگر روی LAN/Wi-Fi؛ بدون وابستگی به اینترنت؛ بکاپ خودکار.
- **slug**: `mizban` | **DB**: `mizban_db` | **package**: `@atlas/mizban` | پورت dev `3006` / prod `3015`.

---

## 2. زیرسیستم‌ها (Modules)

| # | ماژول | فاز | توضیح |
|---|-------|-----|-------|
| 0 | **ثبت‌نام آنلاین (Pre-Registration)** | ۱ | فرم عمومی `/register/[tenantSlug]` (بدون لاگین)؛ ثبت گروه با status=REGISTERED؛ تایید/پذیرش بعداً توسط RECEPTION |
| 1 | **پذیرش (Reception)** | ۱ | ثبت گروه، سرپرست و اعضا؛ احراز هویت با کد ملی؛ صدور کارت تردد؛ تایید/پذیرش ثبت‌نام‌های آنلاین |
| 2 | **تردد (Gate/Access)** | ۱ | ثبت ورود با شماره کارت (تایپ/بارکد)؛ فقط ورود |
| 3 | **دوره‌ها (Events)** | ۱ | تعریف دوره‌ی مناسبتی + بازه‌ی شماره‌کارت؛ scope همه‌ی داده‌ها |
| 4 | **امانات (Deposits)** | ۲ | قبض امانت شماره‌دار؛ نگهداری و بازگشت کامل |
| 5 | **خیرات (Charity)** | ۳ | امانت پتو/اقلام خیرین به مهمانان و بازگشت پس از دوره |
| 6 | **تنظیمات (Settings)** | ۱→۴ | کانفیگ per-tenant (نوع مجموعه، بازه‌ی کارت پیش‌فرض، فعال/غیرفعال ماژول‌ها، پیامک، نظرسنجی) |
| 7 | **مدیریت مستأجر (SuperAdmin)** | ۴ | مدیریت چند deploy/مجموعه، کاربران، بکاپ |
| 8 | **گزارش نهایی دوره (Event Report)** | ۶ | با «اتمام دوره» ساخته می‌شود، همیشه از منوی «گزارش دوره‌ها» (ADMIN) در دسترس؛ بخش‌های تیک‌خور، قالب مدیریتی (PDF/چاپ) و اجتماعی (PNG استوری/مربع)، خروجی‌های اکسل — جزئیات: [`EVENT_REPORT_SURVEY_SMS.md`](./features/EVENT_REPORT_SURVEY_SMS.md) |
| 9 | **نظرسنجی میهمانان (Survey)** | ۶ | فرم عمومی `/survey/[tenantSlug]` بدون auth، احراز با کد ملی، فقط حاضرشده‌ها، موضوعات درختی مدیریت‌پذیر (seed پیش‌فرض)، پنل نتایج `/dashboard/survey` |
| 10 | **پیامک + رهگیری لینک (SMS & Link Tracking)** | ۶ | تنظیمات SMS.ir per-tenant در DB (نه env)، قالب‌های پویا purpose→templateId، ارسال انبوه لینک با `ShortLink` یکتا per-نفر و قیف CLICK/START/COMPLETE/FAIL |
| 11 | **کسری‌ها و مشکلات دوره (Event Issues)** | ۶ | ثبت مدیریتی از صفحه‌ی گزارش دوره؛ نمای بین‌دوره‌ای برای رجوع در دوره‌ی بعد |

---

## 3. فرآیندهای اصلی

### 3.0 ثبت‌نام آنلاین (Pre-Registration)
```
1. میهمان بدون لاگین وارد می‌شود: /register/[tenantSlug]
     └─ اگر tenant یا دوره‌ی ACTIVE نبود → پیام «در حال حاضر ثبت‌نام فعال نیست»
2. کد ملی سرپرست را وارد می‌کند
     ├─ اگر در دوره‌ی جاری همان tenant از قبل REGISTERED/ADMITTED بود → پیام تکراری
     └─ وگرنه آخرین رکورد همان کد ملی در دوره‌های قبلی (اگر بود) فرم را پیش‌پر می‌کند
3. تکمیل فرم سرپرست + اعضای گروه (بدون خودرو) → ثبت با status=REGISTERED برای همه
4. پیام موفقیت: «هنگام حضور کد ملی خود را ارائه دهید»
5. روز حضور: پرسنل RECEPTION با همان کد ملی جست‌وجو می‌کند
     └─ گروه REGISTERED پیدا می‌شود → بنر «ثبت‌نام آنلاین» + امکان ویرایش → «تایید و پذیرش»
        (سرپرست و همه‌ی اعضای REGISTERED گروه → ADMITTED)
6. اگر دوره **دستی بسته شود** درحالی‌که گروهی هنوز REGISTERED است → status آن‌ها NO_SHOW می‌شود (BR-11)
```

### 3.1 پذیرش (Reception)
```
1. تعریف/انتخاب دوره‌ی فعال (ACTIVE)  ← بازه‌ی شماره‌کارت از تنظیمات
2. اسکن کارت ملی سرپرست → کد ملی ۱۰رقمی وارد فیلد می‌شود
     ├─ اگر کد ملی در همین دوره موجود بود → نمایش رکورد موجود (جلوگیری از ثبت دوباره)
     └─ اگر جدید بود → ساخت گروه + ثبت سرپرست (isSupervisor=true)
3. تکمیل فرم سرپرست: نام، نام‌خانوادگی، جنسیت، رده‌ی سنی، موبایل، (استان/شهر/آدرس اختیاری)
4. افزودن اعضای گروه (بدون الزام کد ملی): نام، جنسیت، رده‌ی سنی، نسبت با سرپرست
5. صدور کارت تردد برای هر فرد **بالای ۱۰ سال** (شامل سرپرست) ← کوچک‌ترین شماره‌ی آزاد در بازه
     └─ زیر ۱۰ سال ثبت می‌شود ولی کارت نمی‌گیرد (با سرپرست تردد می‌کند)
```
> بخش خانم‌ها زیرسیستم جدا **ندارد**؛ همه در همین پذیرش با `gender` ثبت می‌شوند. کنترل ورود بانوان عملیاتی است (توسط پرسنل خانم، همان کارت).

### 3.2 تردد (Gate)
```
اپراتور GATE شماره‌ی کارت را تایپ/اسکن می‌کند → POST /api/gate/scan (بدون side-effect)
  → بر اساس presenceStatus فعلی فرد:
      - اگر NOT_ENTERED یا TEMP_OUT بود → action=ENTRY (رفتار قبلی، بدون تغییر تجربه‌ی اپراتور):
          POST /api/gate/entries → ثبت EntryLog(direction=IN) + presenceStatus=INSIDE
      - اگر INSIDE بود → action=EXIT_CHOICE → دیالوگ خروج در UI باز می‌شود با دو گزینه:
          ۱) خروج موقت: اپراتور «چند ساعت دیگر برمی‌گردد» را وارد می‌کند →
             POST /api/gate/exits {mode:'TEMPORARY', hoursUntilReturn} →
             EntryLog(direction=OUT, exitType=TEMPORARY, expectedReturnAt) +
             presenceStatus=TEMP_OUT؛ هشدار **غیرمسدودکننده** نمایش داده می‌شود اگر فرد به
             وعده‌ی غذایی بعدی نرسد (بازه‌ی هر وعده per-دوره در تنظیمات، BR-15).
          ۲) خروج کامل: برای همان فرد / کل گروه / زیرمجموعه‌ی انتخابی از اعضا →
             POST /api/gate/exits {mode:'FULL', scope, memberPersonIds?} →
             EntryLog(direction=OUT, exitType=FULL) + PersonStatus=EXITED + کارت مرتبط
             CardStatus=RETURNED (دیگر در Gate پذیرفته نمی‌شود).
* اسکن مجدد همان کارت همیشه رفتار درست را بر اساس presenceStatus تفسیر می‌کند (BR-13)؛ اپراتور
  چیزی انتخاب نمی‌کند مگر وقتی خروج در کار باشد.
* اعضای بدون کارت (`UNDER_10`) حضورشان از وضعیت حضور سرپرست همان گروه، هم‌زمان با اسکن او،
  مشتق و به‌روزرسانی می‌شود (BR-16) — حضور مستقل آن‌ها ردیابی نمی‌شود.
* تعداد ورود/خروج و حاضرین لحظه‌ای برای مباحث امنیتی و برنامه‌ریزی آشپزخانه در داشبورد نمایش
  داده می‌شود (`insideCount`/`tempOutCount`/`notEnteredCount` + گزارش تعداد وعده‌ی غذایی).
```

### 3.3 امانات (Deposits) — فاز ۲
```
سپردن:  ساخت قبض شماره‌دار (receiptNumber در دوره) + اقلام + سپارنده (اختیاری: کارت/کد ملی/موبایل) → STORED
بازگشت: بازگشت **کامل** با همان قبض → RETURNED
* هر تحویل (بزرگ یا کوچک) = یک قبض جدا. یک فرد می‌تواند چند قبض داشته باشد. تحویل جزئی نداریم.
```

### 3.4 خیرات (Charity) — فاز ۳
امانت پتو/اقلام خیرین به مجموعه، تخصیص موقت به گروه/فرد و بازگشت پس از دوره (اختیاری، اگر تنظیمات فعال باشد).

---

## 4. اسناد عملیاتی

### 4.1 فرم پذیرش (Person)
| فیلد | الزام | توضیح |
|------|-------|-------|
| firstName / lastName | ✅ | نام و نام‌خانوادگی |
| nationalCode | سرپرست ✅ / عضو ⛔ | ۱۰ رقم؛ از بارکد کارت ملی |
| gender | ✅ | MALE / FEMALE |
| ageGroup | ✅ | UNDER_10 / OVER_10 (فقط OVER_10 کارت می‌گیرد) |
| relationToSupervisor | ⛔ | نسبت با سرپرست |
| mobile | سرپرست ✅ | شماره موبایل |
| province / city / address | ⛔ | محل سکونت |
| idDocType | ⛔ | NATIONAL_CARD / BIRTH_CERT / DRIVER_LICENSE / VEHICLE_CARD / OTHER |

### 4.2 کارت تردد (Card)
- فیزیکیِ **ازپیش‌چاپ‌شده**؛ سیستم فقط **شماره** را تخصیص می‌دهد (چاپ کارت در MVP نداریم).
- بازه‌ی شماره (شروع/تعداد) **در هر دوره** تعریف می‌شود (پیش‌فرض از تنظیمات، مثال شروع=۱۰۰).
- شماره در دوره یکتا؛ شماره‌ها هر دوره از نو (ری‌یوز بین دوره‌ها).
- ثبت ورود با تایپ شماره؛ در صورت وجود بارکد روی کارت، اسکن سریع‌تر (اختیاری).

### 4.3 قبض امانت (Deposit)
- receiptNumber متوالی در دوره · اقلام (DepositItem) · وضعیت STORED→RETURNED · بازگشت کامل.

---

## 5. قواعد کسب‌وکار (Business Rules)

| # | قاعده |
|---|-------|
| BR-01 | کد ملی **سرپرست الزامی**؛ اعضا اختیاری |
| BR-02 | کد ملی در هر دوره **یکتا**؛ اسکن تکراری → نمایش رکورد موجود، نه ثبت دوباره |
| BR-03 | کارت تردد فقط برای **بالای ۱۰ سال** (شامل سرپرست)؛ زیر ۱۰ ثبت ولی بی‌کارت |
| BR-04 | شماره کارت در بازه‌ی `[cardStart..cardEnd]` دوره؛ یکتا؛ تخصیص کوچک‌ترین شماره‌ی آزاد |
| BR-05 | ~~ثبت تردد فقط ورود؛ ورود تکراری مجاز~~ — **لغو شد، جایگزین: BR-13.** کارت همچنان باید متعلق به دوره‌ی جاری و `ASSIGNED` باشد. |
| BR-06 | هر امانت = **یک قبض شماره‌دار**؛ بازگشت **کامل**؛ یک فرد چند قبض |
| BR-07 | در هر لحظه فقط **یک دوره‌ی ACTIVE** برای هر مستأجر |
| BR-08 | همه‌ی مدل‌ها `tenantId`؛ `SUPERADMIN` فرا-سازمانی؛ جداسازی کامل داده |
| BR-09 | همه‌ی داده و شماره‌ها **scope به eventId**؛ گزارش‌ها per-دوره |
| BR-10 | زن/مرد در یک پذیرش واحد با فیلد `gender`؛ کنترل ورود بانوان عملیاتی |
| BR-11 | چرخه‌ی وضعیت میهمان: `REGISTERED → ADMITTED → EXITED`؛ `REGISTERED → NO_SHOW` هنگام **بسته‌شدن دستی دوره** (نه cron) |
| BR-12 | ثبت‌نام آنلاین از مسیر عمومی `/register/[tenantSlug]` (بدون auth) مجاز است؛ یکتایی کد ملی طبق BR-02 فقط per-event برقرار است |
| BR-13 | تردد عادی رفت‌وبرگشتی است: هر اسکن کارت `ASSIGNED` بر اساس `presenceStatus` فعلی فرد خودکار به ورود یا خروج موقت تفسیر می‌شود؛ خروج موقت نیازمند ورودی «ساعت بازگشت تخمینی» است. |
| BR-14 | خروج کامل = پایان چرخه‌ی حضور فرد در دوره (`PersonStatus.EXITED`) + ابطال کارت (`CardStatus.RETURNED`)؛ کارت باطل‌شده دیگر برای ورود در Gate پذیرفته نمی‌شود. خروج کامل می‌تواند برای یک نفر، کل گروه، یا زیرمجموعه‌ی انتخابی از اعضای گروه انجام شود. |
| BR-15 | بازه‌ی سه وعده‌ی غذایی (صبحانه/ناهار/شام) **per-دوره** قابل تنظیم است (پیش‌فرض از تنظیمات مستأجر)؛ هشدار عدم‌رسیدن به وعده هنگام خروج موقت **غیرمسدودکننده** است (فقط اطلاع‌رسانی، مانع ثبت خروج نمی‌شود). |
| BR-16 | حضور اعضای بدون کارت (`UNDER_10`) از وضعیت حضور سرپرست همان گروه در لحظه‌ی اسکن مشتق و هم‌زمان به‌روزرسانی می‌شود؛ حضور مستقل آن‌ها ردیابی نمی‌شود. |
| BR-17 | گزارش نهایی per-دوره؛ برای دوره‌ی ACTIVE «میان‌دوره» و برای CLOSED نهایی. فقط ADMIN. بازه‌های حضورِ باز در `closedAt` بسته حساب می‌شوند. |
| BR-18 | نظرسنجی فقط برای افراد همان دوره با `status ∈ {ADMITTED, EXITED}` (حاضرشده‌ها)؛ احراز با کد ملی. |
| BR-19 | هر نفر در هر دوره حداکثر یک پاسخ نظرسنجی. |
| BR-20 | همه‌ی لینک‌های عمومی از `TenantSettings.publicBaseUrl` ساخته می‌شوند؛ متن پیامک در سامانه‌ی پیامکی مشتری است و سامانه فقط پارامتر لینک را می‌فرستد. بدون `publicBaseUrl`، ارسال لینک پیامکی غیرفعال و دسترسی فقط LAN/QR است. |
| BR-21 | هر ارسال انبوه = یک کمپین با لینک کوتاه یکتا per-گیرنده؛ قیف CLICK/START/COMPLETE/FAIL ثبت و گزارش می‌شود. |
| BR-22 | تنظیمات پیامک (کلید/خط/قالب‌ها) per-tenant در DB است نه env؛ قالب‌ها نگاشت پویای purpose→templateId هستند. |

---

## 6. مدل داده (Prisma)

> **مرجع canonical**: `packages/core/database/prisma/mizban/schema.prisma`
> کپی ثانویه: `apps/mizban/prisma/schema.prisma`. الگوی Multi-Tenant: `tenantId` روی همه.

```prisma
enum Role        { SUPERADMIN ADMIN OPERATOR }
enum Module      { RECEPTION GATE DEPOSIT } // ماژول‌های قابل‌واگذاری به OPERATOR (چندتایی)
enum VenueType   { MOSQUE HOSSEINIEH HOTEL GUESTHOUSE MOWKEB OTHER }
enum Gender      { MALE FEMALE }
enum AgeGroup    { UNDER_10 OVER_10 }
enum EventStatus { DRAFT ACTIVE CLOSED }
enum CardStatus  { ASSIGNED LOST RETURNED } // RETURNED: خروج کامل، دیگر برای ورود معتبر نیست
enum DepositStatus { STORED RETURNED }
enum IdDocType   { NATIONAL_CARD BIRTH_CERT DRIVER_LICENSE VEHICLE_CARD OTHER }
enum VehicleType { CAR MOTORCYCLE }
enum PersonStatus { REGISTERED ADMITTED EXITED NO_SHOW CANCELLED } // CANCELLED: ثبت اشتباه، لغو‌شده به‌جای حذف فیزیکی
enum EntryDirection { IN OUT }
enum ExitType       { TEMPORARY FULL }
enum PresenceStatus { NOT_ENTERED INSIDE TEMP_OUT }
enum LinkKind        { REGISTER SURVEY }
enum LinkEventType   { CLICK START COMPLETE FAIL }
enum IssueCategory   { FACILITY LOGISTICS STAFF IT_INFRA SOFTWARE OTHER }
enum IssueSeverity   { LOW MEDIUM HIGH }
enum IssueStatus     { OPEN IN_PROGRESS RESOLVED }

model Tenant {
  id        String    @id @default(cuid())
  name      String
  slug      String    @unique // مسیر ثبت‌نام آنلاین: /register/[slug]، نظرسنجی: /survey/[slug]
  venueType VenueType @default(MOSQUE)
  city      String?
  active    Boolean   @default(true)
  createdAt DateTime  @default(now())
  users     User[]
  events    Event[]
  settings  TenantSettings?
}

model TenantSettings {
  id               String  @id @default(cuid())
  tenantId         String  @unique
  venueName        String
  logoUrl          String?
  defaultCardStart Int     @default(100)
  defaultCardCount Int     @default(500)
  enableDeposits   Boolean @default(true)
  enableCharity    Boolean @default(false)
  requireMobile    Boolean @default(true)
  enableCameraScan Boolean @default(false) // خواندن بارکد با دوربین موبایل
  // پیش‌فرض بازه‌ی وعده‌های غذایی (پیش‌پرکردن فرم دوره‌ی جدید، مثل defaultCardStart/Count)
  defaultBreakfastStart String @default("06:00")
  defaultBreakfastEnd   String @default("08:00")
  defaultLunchStart     String @default("12:00")
  defaultLunchEnd       String @default("14:00")
  defaultDinnerStart    String @default("19:00")
  defaultDinnerEnd      String @default("21:00")
  // BR-20/BR-22: منبع ساخت لینک‌های عمومی + کانفیگ پیامک per-tenant (نه env)
  publicBaseUrl String?
  smsApiKey     String?
  smsLineNumber String?
  smsTemplates  Json    @default("{}") // نگاشت پویا purpose→templateId
  enableSurvey  Boolean @default(true)
  tenant           Tenant  @relation(fields: [tenantId], references: [id])
}

model User {
  id           String   @id @default(cuid())
  tenantId     String?  // null => SUPERADMIN
  fullName     String
  username     String   @unique
  passwordHash String
  role         Role     @default(OPERATOR)
  modules      Module[] @default([]) // فقط برای role=OPERATOR معنا دارد
  active       Boolean  @default(true)
  createdAt    DateTime @default(now())
  tenant       Tenant?  @relation(fields: [tenantId], references: [id])
}

model Event {
  id        String      @id @default(cuid())
  tenantId  String
  name      String      // مناسبت / نام دوره
  startDate DateTime
  endDate   DateTime
  cardStart Int         @default(100)
  cardEnd   Int         // cardStart + count - 1
  status    EventStatus @default(DRAFT)
  createdAt DateTime    @default(now())
  // زمان‌بندی وعده‌ها per-دوره (BR-15) — "HH:mm"
  breakfastStart String @default("06:00")
  breakfastEnd   String @default("08:00")
  lunchStart     String @default("12:00")
  lunchEnd       String @default("14:00")
  dinnerStart    String @default("19:00")
  dinnerEnd      String @default("21:00")
  // زمان «اتمام دوره» — مرجع بستن بازه‌های حضورِ باز در گزارش (BR-17)
  closedAt       DateTime?
  reportSections Json?     // آرایه‌ی id بخش‌های تیک‌خورده‌ی گزارش؛ null = همه
  tenant    Tenant      @relation(fields: [tenantId], references: [id])
  groups    Group[]
  persons   Person[]
  cards     Card[]
  entries   EntryLog[]
  deposits  Deposit[]
  vehicles  Vehicle[]
  surveyTopics    SurveyTopic[]
  surveyResponses SurveyResponse[]
  issues          EventIssue[]
  shortLinks      ShortLink[]
  smsCampaigns    SmsCampaign[]
  @@index([tenantId, status])
}

model Group {
  id           String   @id @default(cuid())
  tenantId     String
  eventId      String
  code         Int      // شماره گروه در دوره
  supervisorId String?  @unique
  note         String?
  createdById  String
  createdAt    DateTime @default(now())
  event        Event    @relation(fields: [eventId], references: [id])
  supervisor   Person?  @relation("GroupSupervisor", fields: [supervisorId], references: [id])
  members      Person[] @relation("GroupMembers")
  vehicles     Vehicle[]
  @@unique([eventId, code])
  @@index([tenantId, eventId])
}

model Person {
  id                   String    @id @default(cuid())
  tenantId             String
  eventId              String
  groupId              String
  firstName            String
  lastName             String
  nationalCode         String?   // الزامی برای سرپرست (app-level)
  gender               Gender
  ageGroup             AgeGroup  @default(OVER_10)
  relationToSupervisor String?
  mobile               String?
  province             String?
  city                 String?
  address              String?
  idDocType            IdDocType @default(NATIONAL_CARD)
  isSupervisor         Boolean   @default(false)
  status               PersonStatus @default(ADMITTED)
  exitedAt             DateTime?
  cancelledAt          DateTime? // فقط وقتی status=CANCELLED
  presenceStatus       PresenceStatus @default(NOT_ENTERED) // BR-13/BR-16
  expectedReturnAt     DateTime? // فقط وقتی presenceStatus=TEMP_OUT معنا دارد
  createdById          String
  createdAt            DateTime  @default(now())
  event                Event      @relation(fields: [eventId], references: [id])
  group                Group      @relation("GroupMembers", fields: [groupId], references: [id])
  supervisorOf         Group?     @relation("GroupSupervisor")
  card                 Card?
  entries              EntryLog[]
  surveyResponses      SurveyResponse[]
  @@unique([eventId, nationalCode]) // NULL متعدد مجاز است (اعضای بی‌کدملی)
  @@index([tenantId, eventId])
  @@index([eventId, lastName])
  @@index([tenantId, eventId, status])
}

// یک گروه می‌تواند چند خودرو داشته باشد؛ فرمت پلاک بر اساس type فرق دارد (CAR/MOTORCYCLE).
model Vehicle {
  id               String      @id @default(cuid())
  tenantId         String
  eventId          String
  groupId          String
  type             VehicleType @default(CAR)
  carLeftDigits    String?
  carLetter        String?
  carRightDigits   String?
  carRegionCode    String?
  motoTopDigits    String?
  motoBottomDigits String?
  note             String?
  createdById      String
  createdAt        DateTime    @default(now())
  event Event @relation(fields: [eventId], references: [id])
  group Group @relation(fields: [groupId], references: [id])
  @@index([tenantId, eventId])
  @@index([groupId])
}

model Card {
  id         String     @id @default(cuid())
  tenantId   String
  eventId    String
  number     Int
  status     CardStatus @default(ASSIGNED)
  personId   String?    @unique
  assignedAt DateTime   @default(now())
  returnedAt DateTime? // BR-14: زمان خروج کامل/تحویل کارت (status می‌شود RETURNED)
  event      Event      @relation(fields: [eventId], references: [id])
  person     Person?    @relation(fields: [personId], references: [id])
  entries    EntryLog[]
  @@unique([eventId, number])
  @@index([tenantId, eventId, status])
}

model EntryLog {
  id         String   @id @default(cuid())
  tenantId   String
  eventId    String
  cardId     String
  cardNumber Int
  personId   String?
  enteredAt  DateTime @default(now())
  operatorId String
  direction        EntryDirection @default(IN) // رکوردهای قدیمی همه IN (backward-compatible)
  exitType         ExitType?      // فقط برای direction=OUT
  expectedReturnAt DateTime?      // اسنپ‌شات وقت ثبت خروج موقت
  event      Event    @relation(fields: [eventId], references: [id])
  card       Card     @relation(fields: [cardId], references: [id])
  person     Person?  @relation(fields: [personId], references: [id])
  @@index([tenantId, eventId, enteredAt])
  @@index([tenantId, eventId, direction, enteredAt])
}

model Deposit {
  id            String        @id @default(cuid())
  tenantId      String
  eventId       String
  receiptNumber Int           // شماره قبض در دوره
  depositorName String
  depositorNc   String?       // کد ملی سپارنده (اختیاری)
  cardNumber    Int?          // ارجاع به کارت تردد اگر مهمان باشد
  personId      String?
  phone         String?
  status        DepositStatus @default(STORED)
  storedAt      DateTime      @default(now())
  storedById    String
  returnedAt    DateTime?
  returnedById  String?
  note          String?
  event         Event         @relation(fields: [eventId], references: [id])
  items         DepositItem[]
  @@unique([eventId, receiptNumber])
  @@index([tenantId, eventId, status])
}

model DepositItem {
  id        String  @id @default(cuid())
  depositId String
  title     String
  quantity  Int     @default(1)
  note      String?
  deposit   Deposit @relation(fields: [depositId], references: [id])
}

// موضوعات نظرسنجی — درختی، per-tenant (نه per-event)؛ seed پیش‌فرض idempotent
model SurveyTopic {
  id       String  @id @default(cuid())
  tenantId String
  eventId  String? // null = سراسری tenant (حالت عادی)
  parentId String?
  title    String
  order    Int     @default(0)
  active   Boolean @default(true)
  parent   SurveyTopic?   @relation("TopicTree", fields: [parentId], references: [id])
  children SurveyTopic[]  @relation("TopicTree")
  answers  SurveyAnswer[]
  event    Event?         @relation(fields: [eventId], references: [id])
  @@index([tenantId, active, order])
}

model SurveyResponse {
  id           String   @id @default(cuid())
  tenantId     String
  eventId      String
  personId     String   // فقط افراد حاضرشده (BR-18)
  overallScore Int?     // 1..5
  npsScore     Int?     // 0..10
  wouldReturn  Boolean?
  howHeard     String?
  comment      String?
  refCode      String?  // کد لینک کوتاه (اتصال به قیف رهگیری)
  submittedAt  DateTime @default(now())
  event   Event          @relation(fields: [eventId], references: [id])
  person  Person         @relation(fields: [personId], references: [id])
  answers SurveyAnswer[]
  @@unique([eventId, personId]) // BR-19
  @@index([tenantId, eventId])
}

model SurveyAnswer {
  id         String @id @default(cuid())
  responseId String
  topicId    String
  score      Int // 1..5 — فقط موضوعات برگ امتیاز می‌گیرند
  response SurveyResponse @relation(fields: [responseId], references: [id])
  topic    SurveyTopic    @relation(fields: [topicId], references: [id])
  @@unique([responseId, topicId])
}

model SmsCampaign {
  id          String   @id @default(cuid())
  tenantId    String
  eventId     String
  kind        LinkKind
  totalCount  Int      @default(0)
  sentCount   Int      @default(0)
  failedCount Int      @default(0)
  createdById String
  createdAt   DateTime @default(now())
  event Event       @relation(fields: [eventId], references: [id])
  links ShortLink[]
  @@index([tenantId, eventId])
}

model ShortLink {
  id         String   @id @default(cuid())
  tenantId   String
  eventId    String
  campaignId String?
  personId   String?  // یکتا per-نفر در کمپین → رهگیری فردی
  kind       LinkKind
  code       String   @unique // ۸ کاراکتر URL-safe
  createdAt  DateTime @default(now())
  event    Event        @relation(fields: [eventId], references: [id])
  campaign SmsCampaign? @relation(fields: [campaignId], references: [id])
  events   LinkEvent[]
  @@index([tenantId, eventId, kind])
}

model LinkEvent {
  id       String        @id @default(cuid())
  tenantId String
  eventId  String
  linkId   String?       // null = ورود مستقیم/QR بدون کد
  kind     LinkKind
  type     LinkEventType
  meta     String?
  at       DateTime      @default(now())
  link ShortLink? @relation(fields: [linkId], references: [id])
  @@index([tenantId, eventId, kind, type])
}

model EventIssue {
  id          String        @id @default(cuid())
  tenantId    String
  eventId     String
  category    IssueCategory
  severity    IssueSeverity @default(MEDIUM)
  status      IssueStatus   @default(OPEN)
  title       String
  description String?
  createdById String
  createdAt   DateTime      @default(now())
  resolvedAt  DateTime?
  event Event @relation(fields: [eventId], references: [id])
  @@index([tenantId, status])
}
```

> **فاز ۳ (خیرات)** بعداً افزوده می‌شود: `CharityAsset` (نوع، خیّر، تعداد) + `CharityLoan` (تخصیص به گروه/فرد، بازگشت پس از دوره). در MVP اسکیما اضافه نشود.

---

## 7. تنظیمات (Settings)
- **per-tenant** (`TenantSettings`): نام و نوع مجموعه، لوگو، بازه‌ی کارت پیش‌فرض، فعال/غیرفعال ماژول‌ها (امانات/خیرات)، الزام موبایل، فعال‌سازی اسکن با دوربین، بازه‌ی پیش‌فرض سه وعده‌ی غذایی (`defaultBreakfastStart/End`, `defaultLunchStart/End`, `defaultDinnerStart/End`)، آدرس عمومی (`publicBaseUrl`)، کانفیگ پیامک (`smsApiKey`/`smsLineNumber`/`smsTemplates`)، فعال‌سازی نظرسنجی (`enableSurvey`).
- **per-event** (`Event`): مناسبت، تاریخ‌ها، `cardStart` و `cardEnd`، بازه‌ی سه وعده‌ی غذایی همان دوره (`breakfastStart/End`, `lunchStart/End`, `dinnerStart/End` — پیش‌پرشده از تنظیمات مستأجر، قابل تغییر per-دوره، BR-15). هر دوره می‌تواند بازه‌های خودش را داشته باشد.
- هدف: مشتری بدون کد، سامانه را متناسب با امکانات خودش کانفیگ کند.

---

## 8. معماری و استقرار

### 8.1 Multi-Tenant
همه‌ی جداول `tenantId` دارند؛ همه‌ی کوئری‌ها با `tenantId` جلسه فیلتر می‌شوند. `SUPERADMIN` (با `tenantId=null`) به همه دسترسی دارد و deployها/مستأجرها را مدیریت می‌کند.

### 8.2 استقرار on-prem (PC ویندوزی + Docker)
- `docker-compose.prod.yml`: `postgres:16` + `mizban` (Next.js standalone) + سرویس `backup`.
- استفاده از طریق مرورگر روی LAN: `http://<IP-سیستم>:3015` (Wi-Fi پرسنل نیز همین).
- **آفلاین کامل**؛ نیازی به اینترنت/دامنه‌ی عمومی نیست.
- **بکاپ**: سرویس sidecar، `pg_dump` زمان‌بندی‌شده‌ی روزانه به پوشه‌ی host-mounted `./backups` + نگه‌داری N نسخه؛ اسکریپت restore. (روی ویندوز می‌توان با Task Scheduler هم `docker exec … pg_dump` زد.)

### 8.3 بارکد
- **کارت ملی**: بارکدخوان USB (HID keyboard-wedge) کد ملی ۱۰رقمی را داخل فیلد فوکوس‌شده تایپ می‌کند؛ نیازی به درایور/SDK نیست — فقط فیلد کد ملی را auto-focus کن و روی Enter ثبت کن.
- **کارت تردد**: تایپ شماره؛ در صورت چاپ بارکد شماره روی کارت، همان اسکنر کار می‌کند.
- **اختیاری**: خواندن بارکد با **دوربین موبایل** (کامپوننت مبتنی بر `@zxing/browser`/`html5-qrcode`) به‌عنوان جایگزین وقتی بارکدخوان نیست. پشت فلگ `enableCameraScan`.

---

## 9. نقشه‌راه (Phases)

| فاز | عنوان | اولویت |
|-----|-------|--------|
| ۰ | Scaffold: اپ، Prisma، Auth/RBAC، Multi-Tenant، UI پایه، Docker | 🔴 پیش‌نیاز |
| ۱ | پذیرش + تردد + دوره‌ها + تنظیمات پایه + داشبورد آمار | 🔴 حیاتی |
| ۲ | امانات (قبض/بازگشت) | 🟠 بالا |
| ۳ | خیرات (پتو) | 🟡 اختیاری |
| ۴ | SuperAdmin/Multi-tenant management + بکاپ + polish | 🟠 بالا |
| ۵ | تردد ورود/خروج موقت + هشدار وعده‌ی غذایی + خروج کامل + آمار لحظه‌ای (جزئیات: [`GATE_TEMP_EXIT_AND_MEALS.md`](./GATE_TEMP_EXIT_AND_MEALS.md)) | 🟠 بالا |
| ۶ | گزارش نهایی دوره + نظرسنجی میهمانان + پیامک و رهگیری لینک + کسری‌های دوره (جزئیات: [`EVENT_REPORT_SURVEY_SMS.md`](./features/EVENT_REPORT_SURVEY_SMS.md)) | 🟠 بالا |

---

## 10. تصمیمات معماری مهم

1. **Next.js-only** — بدون NestJS؛ منطق در Route Handlers (`app/api/**`) و توابع سرویس در `lib/`. (CRUD + اسکن؛ سربار سرویس جدا لازم نیست.)
2. **Event به‌عنوان مرز داده** — هیچ داده‌ای بدون `eventId` معنا ندارد؛ شماره‌کارت/قبض per-دوره ریست می‌شوند.
3. **کارت = تخصیص شماره، نه چاپ** — در MVP سیستم کارت چاپ نمی‌کند؛ فقط شماره از بازه‌ی فیزیکی تخصیص می‌دهد.
4. **تردد فقط ورود، بدون سخت‌گیری** — ورود تکراری خطا نیست؛ هدف شمارش امنیتی است نه کنترل دقیق حضور.
5. **یک پذیرش برای هر دو جنس** — تفکیک بخش خانم‌ها عملیاتی است، نه نرم‌افزاری.
6. **کانفیگ‌پذیری برای دامنه‌های مختلف** — همان اسکیما با تنظیمات، مسجد تا هتل و موکب را پوشش می‌دهد.
