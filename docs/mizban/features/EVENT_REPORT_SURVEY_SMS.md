# گزارش نهایی دوره + نظرسنجی میهمانان + پیامک — میزبان

## Context
سه قابلیت به‌هم‌پیوسته برای پایان چرخه‌ی هر دوره:
1. **گزارش نهایی دوره** — با زدن «اتمام دوره» در صفحه‌ی دوره‌ها ساخته می‌شود و از منوی «گزارش دوره‌ها» (نقش ADMIN) همیشه در دسترس است. بخش‌های گزارش تیک‌خور (قابل انتخاب برای نمایش)، با نمودار و باکس‌های آماری، دو قالب خروجی: **مدیریتی** (A4/PDF) و **اجتماعی** (تصویر PNG استوری 9:16 و مربع 1:1) + خروجی‌های اکسل.
2. **نظرسنجی میهمانان** — فرم عمومی به سبک `/register/[tenantSlug]`: میهمان کد ملی می‌زند، اطلاعاتش می‌آید، فقط کسانی که واقعاً حضور داشتند مجازند. موضوعات درختی قابل مدیریت توسط ادمین (پیش‌فرض seed می‌شود).
3. **پیامک + رهگیری لینک** — تنظیمات SMS.ir per-tenant داخل پنل (نه env)، قالب‌های پویا (ورود/لینک ثبت‌نام/لینک نظرسنجی/…)، ارسال انبوه لینک نظرسنجی با **لینک کوتاه یکتا per-نفر** و قیف رهگیری (کلیک → شروع → تکمیل → خطا).
4. **کسری‌ها و مشکلات دوره** — ثبت مدیریتی برای رجوع در دوره‌های بعد (شامل پیشنهادهای تجهیزاتی/نرم‌افزاری برای خود سامانه).

تصمیمات تأییدشده با کاربر:
- **`publicBaseUrl` per-tenant** (دامنه یا IP ثابت مودم) در تنظیمات؛ همه‌ی لینک‌های عمومی از آن ساخته می‌شوند. اگر خالی بود، فرم‌ها فقط روی LAN (Wi-Fi محل + QR) در دسترس‌اند و ارسال پیامکی لینک غیرفعال است.
- **متن پیامک در پنل سامانه پیامکی مشتری تعریف می‌شود** (قالب Verify)؛ ما فقط پارامتر لینک را می‌فرستیم (`sendVerify` با `parameters=[{name:'LINK', value}]`).
- خروجی PDF/تصویر **سمت کلاینت**: `html-to-image` برای PNG + `window.print()` با `@media print` برای PDF. بدون Puppeteer (on-prem سبک بماند).
- ارسال پیامک SMS.ir مستقیم از `@atlas/sms` (پکیج core) **+** خروجی اکسل شماره‌ها برای سامانه‌های خارجی — هر دو.

پیش‌نیازها: `docs/core/AGENT_TEMPLATE.md` (قوانین UI/RTL/جلالی/`@atlas/ui`) و `docs/core/DATABASE_MIGRATIONS.md` (migration idempotent + sync دو schema) **باید رعایت شوند**. کامپوننت چارت: `packages/core/ui/components/ui/chart.tsx` (recharts). الگوی xlsx سمت سرور: `apps/etebar/app/api/credits/bulk-import/route.ts`.

وابستگی‌های جدید `apps/mizban/package.json`: `html-to-image`, `qrcode` (+`@types/qrcode`), `xlsx`, `@atlas/sms` (workspace)، و در صورت نیاز مستقیم `recharts` (نسخه‌ی همسان `@atlas/ui`).

---

## 1. Prisma Schema (`packages/core/database/prisma/mizban/schema.prisma`)

```prisma
enum LinkKind      { REGISTER SURVEY }
enum LinkEventType { CLICK START COMPLETE FAIL }
enum IssueCategory { FACILITY LOGISTICS STAFF IT_INFRA SOFTWARE OTHER }
enum IssueSeverity { LOW MEDIUM HIGH }
enum IssueStatus   { OPEN IN_PROGRESS RESOLVED }

model TenantSettings {
  ...
  publicBaseUrl  String? // مثل https://mizban.example.ir یا http://IP:3015 — منبع ساخت لینک‌های عمومی
  smsApiKey      String?
  smsLineNumber  String?
  // نگاشت پویا purpose→templateId (کد قالب Verify در پنل SMS.ir مشتری):
  // {"LOGIN_OTP": 123, "REGISTER_LINK": 456, "SURVEY_LINK": 789} — کلیدهای جدید بعداً بدون migration اضافه می‌شوند
  smsTemplates   Json    @default("{}")
  enableSurvey   Boolean @default(true)
}

model Event {
  ...
  closedAt       DateTime? // زمان «اتمام دوره» — مرجع بستن بازه‌های حضورِ باز در گزارش
  reportSections Json?     // آرایه‌ی id بخش‌های تیک‌خورده‌ی گزارش (null = همه)
  surveyTopics    SurveyTopic[]    // فقط برای relation؛ scope اصلی tenant است
  surveyResponses SurveyResponse[]
  issues          EventIssue[]
  shortLinks      ShortLink[]
  smsCampaigns    SmsCampaign[]
}

// موضوعات نظرسنجی — درختی، per-tenant (نه per-event)؛ seed پیش‌فرض بخش ۴
model SurveyTopic {
  id       String  @id @default(cuid())
  tenantId String
  eventId  String? // null = سراسری tenant (حالت عادی)؛ رزرو برای موضوع مخصوص یک دوره
  parentId String?
  title    String
  order    Int     @default(0)
  active   Boolean @default(true)
  parent   SurveyTopic?  @relation("TopicTree", fields: [parentId], references: [id])
  children SurveyTopic[] @relation("TopicTree")
  answers  SurveyAnswer[]
  event    Event?  @relation(fields: [eventId], references: [id])
  @@index([tenantId, active, order])
}

model SurveyResponse {
  id          String   @id @default(cuid())
  tenantId    String
  eventId     String
  personId    String   // فقط افراد حاضرشده (BR-18)
  overallScore Int?    // 1..5 رضایت کلی
  npsScore     Int?    // 0..10 «به دیگران پیشنهاد می‌دهید؟»
  wouldReturn  Boolean?
  howHeard     String? // نحوه‌ی آشنایی
  comment      String? // نظر آزاد برای بهترشدن
  refCode      String? // کد لینک کوتاه (اتصال به قیف رهگیری)
  submittedAt DateTime @default(now())
  event   Event  @relation(fields: [eventId], references: [id])
  person  Person @relation(fields: [personId], references: [id])
  answers SurveyAnswer[]
  @@unique([eventId, personId]) // BR-19: یک پاسخ per نفر per دوره
  @@index([tenantId, eventId])
}

model SurveyAnswer {
  id         String @id @default(cuid())
  responseId String
  topicId    String
  score      Int    // 1..5 — فقط موضوعات برگ (بدون فرزند) امتیاز می‌گیرند
  response   SurveyResponse @relation(fields: [responseId], references: [id])
  topic      SurveyTopic    @relation(fields: [topicId], references: [id])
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
  event Event @relation(fields: [eventId], references: [id])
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
  code       String   @unique // ۸ کاراکتر URL-safe (cuid slice یا nanoid)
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
  meta     String?       // پیام خطا برای FAIL و…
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

model Person {
  ...
  surveyResponses SurveyResponse[]
}
```

> Migration دستی idempotent طبق `docs/core/DATABASE_MIGRATIONS.md` (enum با `EXCEPTION WHEN duplicate_object`، `ADD COLUMN IF NOT EXISTS`، `CREATE TABLE IF NOT EXISTS`، FK با چک `pg_constraint`) + `cp` به `apps/mizban/prisma/schema.prisma` + `db:generate:mizban`. در همان migration، `closedAt` دوره‌های CLOSED موجود را با `endDate` backfill کن.

---

## 2. سرویس گزارش — `lib/services/report-service.ts` (جدید)

`getFinalReport(tenantId, eventId)` — همه‌ی اعداد از داده‌ی موجود (`Person`, `EntryLog`, `Deposit`, `Vehicle`, `Card`, `SurveyResponse`) محاسبه می‌شوند؛ **هیچ ثبت جدیدی در لحظه‌ی بستن دوره لازم نیست** (گزارش هر بار محاسبه می‌شود؛ دوره‌ی بسته دیگر تغییری نمی‌کند و React Query کش می‌کند).

### 2.1 بازسازی بازه‌های حضور (هسته‌ی محاسبات)
- `EntryLog` هر فرد را به‌ترتیب زمان بخوان و جفت‌های `IN→OUT` را به بازه بدل کن؛ `IN` بدون `OUT` بعدی تا `event.closedAt ?? endDate` باز بماند. `IN` تکراری پشت‌سرهم = ادامه‌ی همان بازه.
- اعضای **بدون کارت** (UNDER_10) که `EntryLog` ندارند: بازه‌های سرپرست گروه‌شان را ارث می‌برند (سازگار با BR-16).
- خروجی per-person: `intervals[]`, `totalHours`, `firstEntryAt`, `lastExitAt`, `distinctDays`.

### 2.2 بخش‌های گزارش (id ثابت — همین idها در `reportSections` تیک می‌خورند)
| id | محتوا |
|---|---|
| `overview` | کل پذیرش‌شده‌ها، گروه‌ها، میانگین اندازه‌ی گروه، آقا/خانم، زیر/بالای ۱۰ سال |
| `funnel` | ثبت‌نام آنلاین (`createdById='public-registration'`): آمدند (ADMITTED/EXITED) / نیامدند (NO_SHOW) / نرخ تبدیل؛ پذیرش حضوری؛ لغو‌شده‌ها (CANCELLED) جدا |
| `presence` | ثبت ورود/خروج موفق (تعداد IN/OUT)، خروج موقت (تعداد + میانگین مدت)، **میانگین مدت حضور**، پیک هم‌زمان حاضرین + زمانش، بازه‌های اقامت: نیم‌روز (`totalHours≤12`)، یک‌روز (`12<h≤24`)، چندروزه (`>24`، با هیستوگرام `distinctDays`) — آستانه‌ها ثابتِ نام‌دار در کد |
| `traffic` | نمودار ورود/خروج به تفکیک روز + ساعت شلوغی (bar chart) |
| `meals` | **وعده‌های پذیرایی‌شده (برآوردی)**: برای هر روزِ دوره × هر وعده، تعداد افرادی که بازه‌ی حضورشان با پنجره‌ی وعده هم‌پوشانی دارد؛ جمع per-وعده + کل |
| `geo` | استان‌ها و شهرهای پرورودی (Top N + نمودار) |
| `deposits` | قبض‌های امانت: ثبت‌شده/برگشتی، تعداد اقلام |
| `vehicles` | خودرو/موتور ثبت‌شده |
| `cards` | کارت صادرشده، مفقود (LOST)، تحویل‌شده (RETURNED) |
| `survey` | نرخ مشارکت، میانگین رضایت کلی، NPS، میانگین هر موضوع (Top/Bottom) |
| `repeatGuests` | میهمانان تکراری: `nationalCode` این دوره که در دوره‌های قبلیِ همین tenant هم بوده |
| `issues` | خلاصه‌ی کسری‌ها/مشکلات (**فقط قالب مدیریتی؛ هرگز در خروجی اجتماعی**) |

`saveReportSections(tenantId, eventId, sections: string[])` → آپدیت `Event.reportSections`.

### 2.3 خروجی‌های اکسل — `lib/services/report-export-service.ts` (جدید)
- `exportGroups(tenantId, eventId)` → xlsx: هر سرپرست + همراهانش (کد گروه، نام، نسبت، جنسیت، رده سنی، کارت، وضعیت، استان/شهر).
- `exportPhones(tenantId, eventId)` → xlsx: شماره‌های موبایل یکتا + اطلاعات کامل صاحبش (نام، کد ملی، جنسیت، گروه، وضعیت حضور) — برای سامانه‌ی پیامکی خارجی.

---

## 3. اتمام دوره + صفحات گزارش

### 3.1 UI بستن دوره
- `events-table.tsx`: آیتم جدید «اتمام دوره» (فقط `status==='ACTIVE'`) → `AlertDialog` («ثبت‌نام‌های آنلاین پذیرش‌نشده NO_SHOW می‌شوند؛ مطمئنید؟») → hook جدید `useCloseEvent` → `POST /api/events/[id]/close` → `closeEvent` موجود در `event-service.ts` (فقط `closedAt: new Date()` به آن اضافه شود) → redirect به `/dashboard/reports/[eventId]`.

### 3.2 صفحات (منو: «گزارش دوره‌ها» با `roles:['ADMIN']`، آیکون `chart-line`, زیر heading مدیریت در `config/menu.ts`)
- `/dashboard/reports/page.tsx` — لیست دوره‌ها (CLOSED برجسته؛ ACTIVE هم با برچسب «گزارش میان‌دوره» قابل مشاهده).
- `/dashboard/reports/[eventId]/page.tsx` — گزارش کامل:
  - **نوار ابزار**: سوییچ قالب «مدیریتی / اجتماعی»، دکمه‌ی «انتخاب بخش‌ها» (Popover چک‌باکس، ذخیره در `reportSections`)، «خروجی PNG» (استوری 9:16 / مربع 1:1)، «PDF / چاپ»، «اکسل گروه‌ها»، «اکسل شماره‌ها».
  - **قالب مدیریتی**: همه‌ی بخش‌های تیک‌خورده با `StatCard`های موجود + چارت‌های `chart.tsx` از `@atlas/ui`؛ استایل `@media print` برای A4 (سرصفحه: لوگو/نام مجموعه + نام دوره + بازه‌ی جلالی).
  - **قالب اجتماعی**: کامپوننت `social-report-card.tsx` — پس‌زمینه‌ی گرادیان با توکن‌های تم، اعداد درشت، فقط بخش‌های عمومی‌پسند (بدون `issues`)؛ دو سایز رندر (استوری/مربع) که `html-to-image` از همان DOM با ابعاد ثابت PNG می‌گیرد. نسخه‌ی موبایل/دسکتاپ = همان دو نسبت.
- API: `GET /api/reports/[eventId]`، `PATCH /api/reports/[eventId]/sections`، `GET /api/reports/[eventId]/export/groups`، `.../export/phones` — همه RBAC `[ADMIN]`.

---

## 4. نظرسنجی

### 4.1 Seed موضوعات (migration seed یا اولین فراخوانی تنظیمات — idempotent per-tenant)
درخت پیش‌فرض: آشپزخانه · نظافت {صحن مسجد، درب مسجد {ورودی، بیرون مسجد}، ظروف پذیرایی} · پشتیبانی · منابع مالی {ارتباط با خیرین} · انتظامات {بیرونی، داخلی} · اسکان · فرهنگی · رسانه · تاسیسات · آبدارخانه {چای، آب و شربت} **+ افزوده‌ها:** پذیرش و ثبت‌نام {سرعت پذیرش، برخورد پرسنل} · تردد و کنترل ورود · امانات · کیفیت غذا {صبحانه، ناهار، شام} · بهداشت سرویس‌ها و وضوخانه.

### 4.2 فرم عمومی `/survey/[tenantSlug]`
- Layout/ساختار مثل `/register/[tenantSlug]` (کارت وسط، بدون auth). اگر `enableSurvey=false` یا tenant نبود → «نظرسنجی فعال نیست».
- **تعیین دوره**: `?ref=<code>` → دوره‌ی همان ShortLink؛ بدون ref → دوره‌ی ACTIVE، وگرنه آخرین CLOSED.
- گام ۱: کد ملی (checksum موجود `lib/national-code.ts`) → `POST /api/public/survey/[tenantSlug]/lookup`:
  - فرد در آن دوره با `status ∈ {ADMITTED, EXITED}` نباشد → «این نظرسنجی مخصوص میهمانان حاضر در دوره است» + ثبت `LinkEvent FAIL`.
  - پاسخ قبلی داشته باشد → «قبلاً ثبت شده». موفق → نام/گروه نمایش داده می‌شود + `LinkEvent START`.
- گام ۲: امتیاز ۱..۵ (ستاره/RadioGroup) برای هر **موضوع برگِ** فعال، گروه‌بندی زیر عنوان والدها + رضایت کلی + NPS ۰..۱۰ + «باز هم می‌آیید؟» + نحوه آشنایی + نظر آزاد.
- Submit → `POST /api/public/survey/[tenantSlug]` (تراکنش Response+Answers، `refCode` ذخیره، `LinkEvent COMPLETE`؛ خطا → `FAIL` با `meta`).
- rate-limit سبک مثل مسیر register موجود.

### 4.3 پنل نتایج — `/dashboard/survey` (منو: «نظرسنجی»، `roles:['ADMIN']`)
- فیلتر دوره؛ کارت‌ها: مشارکت (پاسخ/واجدین)، میانگین کلی، NPS؛ جدول میانگین per-موضوع (درختی) + بهترین/ضعیف‌ترین؛ لیست کامنت‌ها؛ خروجی اکسل پاسخ‌ها.
- **مدیریت موضوعات** در `/dashboard/settings` (تب جدید «نظرسنجی»): CRUD درختی (افزودن/ویرایش/غیرفعال/ترتیب) — غیرفعال‌کردن به‌جای حذف وقتی پاسخ دارد.
- **QR و لینک**: بلوک نمایش لینک عمومی (از `publicBaseUrl`، fallback به origin فعلی برای LAN) + QR قابل چاپ (`qrcode`) — هم برای نظرسنجی هم ثبت‌نام (در صفحه‌ی مربوطه).

---

## 5. پیامک (per-tenant، داخل پنل)

### 5.1 تنظیمات — تب «پیامک» در `/dashboard/settings`
فیلدها: `smsApiKey`، `smsLineNumber`، و جدول پویای قالب‌ها (`smsTemplates` Json): ردیف = purpose + کد قالب. سه purpose استاندارد seed در UI: `LOGIN_OTP` (ورود با کد یکبارمصرف)، `REGISTER_LINK`، `SURVEY_LINK`؛ ادمین می‌تواند ردیف جدید با کلید دلخواه اضافه کند (بدون تغییر کد). دکمه‌ی «ارسال تست».

### 5.2 سرویس — `lib/services/sms-service.ts` (جدید)
برخلاف etebar (env-based)، کانفیگ از DB خوانده می‌شود:
```ts
getTenantSmsProvider(tenantId) // TenantSettings → createSMSProvider({apiKey, lineNumber}) از '@atlas/sms'؛ null اگر ناقص
sendTemplateSms(tenantId, purpose, mobile, params) // templateId از smsTemplates[purpose]؛ provider.sendVerify
sendOtp(tenantId, mobile, code) // wrapper با purpose='LOGIN_OTP' — زیرساخت آماده؛ فلوی کامل ورود OTP خارج از scope این سند
```

### 5.3 کمپین ارسال لینک نظرسنجی/ثبت‌نام
- UI: در صفحه‌ی گزارش دوره (و صفحه‌ی نظرسنجی) دکمه‌ی «ارسال پیامک نظرسنجی» → Dialog: پیش‌نمایش تعداد گیرندگان (واجدین: `status ∈ {ADMITTED, EXITED}` و `mobile` معتبر و بدون پاسخ قبلی؛ فقط سرپرست‌ها یا همه‌ی دارندگان موبایل — سوییچ) → تایید.
- سرور `POST /api/sms/campaigns` body `{eventId, kind}`: اگر `publicBaseUrl` یا قالب مربوطه ست نیست → خطای واضح. ساخت `SmsCampaign` + برای هر گیرنده `ShortLink` یکتا → حلقه‌ی `sendVerify` با پارامتر `LINK = {publicBaseUrl}/l/{code}` (ترتیبی با تأخیر کوتاه؛ شمارش sent/failed روی کمپین). اجرای درجا کافی است (حجم چند صد نفر) — صف لازم نیست.
- `GET /api/sms/campaigns?eventId=` → لیست کمپین‌ها + آمار قیف.

### 5.4 لینک کوتاه و قیف — `app/l/[code]/route.ts` (GET، عمومی)
- یافتن ShortLink → ثبت `LinkEvent CLICK` → redirect 302 به `/survey/[slug]?ref=code` یا `/register/[slug]?ref=code` (مسیر register هم `ref` را بپذیرد و START/COMPLETE/FAIL ثبت کند — تغییر کوچک در فرم موجود).
- **آمار قیف** (per-کمپین + per-kind): ارسال‌شده، کلیک (distinct link)، شروع، تکمیل، خطا، رهاکرده (کلیک بدون تکمیل) + نمودار زمانی کلیک‌ها. کامپوننت `campaign-funnel.tsx` در صفحه‌ی گزارش/نظرسنجی.

---

## 6. کسری‌ها و مشکلات (`EventIssue`)

- صفحه/تب «کسری‌ها و پیشنهادها» در صفحه‌ی گزارش دوره + منوی فرعی نیست (دسترسی از گزارش کافی است).
- CRUD ساده (Sheet فرم طبق الگو): عنوان، شرح، دسته (`FACILITY` تاسیسات/`LOGISTICS` پشتیبانی/`STAFF` نیروی انسانی/`IT_INFRA` زیرساخت شبکه و تجهیزات/`SOFTWARE` قابلیت سامانه/`OTHER`)، شدت، وضعیت.
- نمای **بین‌دوره‌ای**: فیلتر «همه‌ی دوره‌ها» + وضعیت OPEN — برای رجوع در دوره‌ی بعد. `IT_INFRA`/`SOFTWARE` = پیشنهادهای خود سامانه (کابل شبکه، مودم، قابلیت نرم‌افزاری…) که ادمین ثبت می‌کند و بعداً به ROADMAP محصول منتقل می‌شود.
- API: `app/api/events/[id]/issues/route.ts` + `[issueId]/route.ts`، RBAC `[ADMIN]`.

---

## 7. قواعد کسب‌وکار جدید (پس از پیاده‌سازی به `PROJECT_CONTEXT.md` §5 اضافه شود)

| # | قاعده |
|---|-------|
| BR-17 | گزارش نهایی per-دوره؛ برای دوره‌ی ACTIVE «میان‌دوره» و برای CLOSED نهایی. فقط ADMIN. بازه‌های حضورِ باز در `closedAt` بسته حساب می‌شوند. |
| BR-18 | نظرسنجی فقط برای افراد همان دوره با `status ∈ {ADMITTED, EXITED}` (حاضرشده‌ها)؛ احراز با کد ملی. |
| BR-19 | هر نفر در هر دوره حداکثر یک پاسخ نظرسنجی. |
| BR-20 | همه‌ی لینک‌های عمومی از `TenantSettings.publicBaseUrl` ساخته می‌شوند؛ متن پیامک در سامانه‌ی پیامکی مشتری است و سامانه فقط پارامتر لینک را می‌فرستد. بدون `publicBaseUrl`، ارسال لینک پیامکی غیرفعال و دسترسی فقط LAN/QR است. |
| BR-21 | هر ارسال انبوه = یک کمپین با لینک کوتاه یکتا per-گیرنده؛ قیف CLICK/START/COMPLETE/FAIL ثبت و گزارش می‌شود. |
| BR-22 | تنظیمات پیامک (کلید/خط/قالب‌ها) per-tenant در DB است نه env؛ قالب‌ها نگاشت پویای purpose→templateId هستند. |

---

## فایل‌های کلیدی (نه فهرست کامل)
- Schema + migration: `packages/core/database/prisma/mizban/` → sync به `apps/mizban/prisma/schema.prisma`
- `apps/mizban/lib/services/{report,report-export,sms,survey,link}-service.ts` (جدید) + `event-service.ts` (closedAt)
- `apps/mizban/app/api/{reports/[eventId]/**, sms/campaigns/**, events/[id]/{close,issues}/**, public/survey/[tenantSlug]/**}`
- `apps/mizban/app/l/[code]/route.ts` · `apps/mizban/app/survey/[tenantSlug]/**`
- `apps/mizban/app/dashboard/reports/**` · `app/dashboard/survey/**` · `settings` (تب پیامک + نظرسنجی) · `events/_components/events-table.tsx`
- `apps/mizban/config/menu.ts` (گزارش دوره‌ها، نظرسنجی — ADMIN)

## Verification
- `cd apps/mizban && npx tsc --noEmit` و `pnpm lint` پاک.
- سناریوی دستی: (۱) تنظیمات: `publicBaseUrl` + کلید/خط/قالب‌های پیامک ست شود. (۲) دوره‌ی تست با چند گروه/تردد/امانت → «اتمام دوره» → redirect به گزارش؛ اعداد presence/meals با داده‌ی دستی چک شود (یک نفر با ورود بدون خروج باید تا `closedAt` حساب شود). (۳) تیک‌زدن بخش‌ها → ذخیره و ماندگاری؛ خروجی PNG هر دو نسبت + چاپ PDF + دو اکسل. (۴) نظرسنجی: کد ملی فرد NO_SHOW رد شود، فرد ADMITTED فرم را ببیند و ثبت کند، ثبت دوم رد شود، نتایج در پنل. (۵) کمپین پیامک (devMode/شماره‌ی خودت): ShortLink ساخته، `/l/[code]` کلیک را ثبت و redirect کند، تکمیل نظرسنجی COMPLETE را بزند، قیف اعداد درست نشان دهد. (۶) بدون `publicBaseUrl` دکمه‌ی ارسال غیرفعال با پیام راهنما؛ QR روی LAN کار کند.

## مستندسازی (بعد از پیاده‌سازی)
`PROJECT_CONTEXT.md`: مدل‌های جدید §6، BR-17..BR-22 در §5، ماژول «گزارش/نظرسنجی/پیامک» در §2، تنظیمات جدید §7 · `ROADMAP.md` و `INDEX.md` آپدیت شوند.
