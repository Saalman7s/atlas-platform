# دفتر سهامداران، شماره‌گذاری، تأیید مدیر و خروجی اتاق تعاون

**تاریخ ایجاد:** ۱۴۰۵/۰۶/۲۴
**وضعیت:** طرح پیاده‌سازی — تصمیم‌های کاربر گرفته شد (بخش ۰.۱)؛ هنوز کدی نوشته نشده
**پیش‌نیاز:** [`IDENTITY_VERIFICATION.md`](./IDENTITY_VERIFICATION.md) فازهای ۱ تا ۶ · [`SHAREHOLDER.md`](./SHAREHOLDER.md)
**فایل مرجع:** `docs/etebar/file-samples/اطلاعات سهامداران جهت سامانه اعتبار.xlsx` (در `.gitignore`؛ اطلاعات شخصی — هیچ داده‌ای از آن در کد، fixture، لاگ یا کامیت نیاید)

---

## ۰. خلاصه

اتاق تعاون فهرست سهامداران را با ثبت احوال مقایسه می‌کند و **با کوچک‌ترین تفاوت برمی‌گرداند**. پس:

1. هر سهامدار (قدیمی و جدید) باید با **ثبت احوال** و **شاهکار** احراز شده باشد — خرید فقط برای احرازشده‌ها.
2. هر سهامدار **شمارهٔ عضویت یکتا و پشت‌سرهم** و **شمارهٔ مسلسل** دارد؛ جدیدها از ادامهٔ همان دنباله.
3. شماره فقط **بعد از تأیید مدیر** تخصیص می‌یابد تا خرید اشتباه کسی که پرسنل نیست شماره را اشغال نکند.
4. سامانه **خروجی اکسل با همان قالب فایل فعلی** می‌دهد، با نام نرمال‌شده **و** نام عین ثبت احوال در ستون‌های جدا.

### ۰.۱ تصمیم‌های کاربر (۱۴۰۵/۰۶/۲۴)

| موضوع | تصمیم |
|---|---|
| شکل نام در خروجی | **هر دو:** ستون‌های نام/نام خانوادگی/نام پدر نرمال‌شده + ستون‌های جدای «(ثبت احوال)» عین پاسخ زحل |
| احراز ۳۵۲ سهامدار فعلی | **استعلام دسته‌ای از پنل مدیر** (با پیش‌نمایش تعداد) |
| زمان تخصیص شمارهٔ عضویت | **بعد از تأیید مدیر** — پرداخت خودکار شماره اشغال نمی‌کند |
| سری مسلسل | **همه «الف».** ۱۶ سهامدار سری «ب» (عضویت ۳۳۷ تا ۳۵۲، ب-۱ تا ب-۱۶) به ادامهٔ الف تبدیل می‌شوند؛ جدیدها ادامهٔ الف. ارزش اسمی همه ۱٬۰۰۰٬۰۰۰ ریال |
| احرازنشده‌ها | قدیمی‌های ردشده **باید اصلاح شوند**؛ خریدار جدید **تا احراز کامل امکان خرید ندارد** |
| محل صدور / محل تولد | **«محل صدور» جایگزین «محل تولد»** در فرم عضویت |
| برگه‌های «سهام ویژه»، «سهام انتقالی»، «جامانده» | **فقط برگهٔ «سهامداران» (۳۵۲ نفر) مبناست**؛ بقیه در این فاز وارد نمی‌شوند |
| ستون‌های سهام در خروجی | «تعداد سهام اولیه» = قبل از سود؛ «تعداد سهام به همراه سود» = موجودی فعلی |
| دادهٔ فعلی production | سهامداران قبلاً وارد و **دوبرابر** شده‌اند؛ اعشاری باقی نمانده |
| سقف خرید | **اجباری تا ۲۰ سهم:** قدیمی‌ها دقیقاً `20 − موجودی`، جدیدها دقیقاً ۲۰؛ کمتر یا بیشتر مجاز نیست |
| تأیید مدیر برای کدام خرید | **فقط سهامدار جدید** (بدون شمارهٔ عضویت). سهم تا تأیید «در انتظار» است. تکمیل سهم سهامدار قدیمی با پرداخت موفق فوری اعمال می‌شود |
| محل خدمت سهامدار جدید | **خود فرد در پروفایل** وارد می‌کند؛ مدیر قابل ویرایش |
| شاهکار ردشدهٔ سهامدار قدیمی | ممکن است سیم‌کارت را در این مدت منتقل کرده باشد. مشکل **هم در پنل مدیر هم در پنل خود فرد** نمایش داده شود تا شمارهٔ به نام خودش را احراز کند — **حتی کسی که با دوبرابرشدن به ۲۰ رسیده و خریدی ندارد**، چون افزایش سهم (سود) او هم به اتاق تعاون گزارش می‌شود |

---

## ۱. وضع موجود — کاربر چه وارد می‌کند، چه خودکار می‌آید

| مرحله | کاربر وارد می‌کند | خودکار / قفل |
|---|---|---|
| ثبت‌نام، مرحلهٔ ۱ | کد پرسنلی یا کد ملی، نام، نام خانوادگی، موبایل، تاریخ تولد، رضایت | — |
| ثبت‌نام، بعد از OTP | رمز عبور | نام/نام خانوادگی/نام پدر از ثبت احوال (نرمال + خام)، کد ملی و تاریخ تولد تأییدشده، مالکیت موبایل (شاهکار) |
| تکمیل پروفایل (`complete-profile`) | نام پدر، شماره شناسنامه (ش ش)، محل تولد، آدرس، کد پستی، تلفن ضروری، تصویر شناسنامه، تصویر کارت ملی | نام، نام خانوادگی، کد ملی، موبایل فقط‌خواندنی؛ تاریخ تولد بعد از احراز قفل |

**زحل چه چیزی را نمی‌دهد:** شماره شناسنامه (ش ش)، محل صدور، محل تولد، محل خدمت، آدرس، کد پستی — این‌ها ورودی کاربرند
(برای ۳۵۲ نفر قدیمی از فایل پر می‌شوند).

**ناهم‌خوانی‌های فعلی که این طرح رفع می‌کند:**

- «نام پدر» بعد از احراز هنوز در `complete-profile` قابل ویرایش است، در حالی که از ثبت احوال آمده → باید قفل شود.
- فرم «محل تولد» می‌خواهد ولی اتاق تعاون «محل صدور» → جایگزینی.
- «محل خدمت» اصلاً در فرم نیست.
- **بن‌بست احراز:** اگر شاهکار رد شود، `verifyPersonnel` ثبت احوال را اجرا نمی‌کند (توقف با اولین شکست)، پس
  `isIdentityCurrent` هرگز true نمی‌شود؛ و `mobile-change/start` شرط `isIdentityCurrent` دارد → سهامدار قدیمی که
  سیم‌کارتش منتقل شده **هیچ راهی برای ثبت شمارهٔ جدید ندارد**. بخش ۵.

---

## ۲. تحلیل فایل مرجع (آماری، بدون دادهٔ شخصی)

برگهٔ **«سهامداران»** فهرست نهایی است؛ برگه‌های دیگر یا زیرمجموعه/نسخهٔ قبلی آن‌اند یا طبق تصمیم کاربر وارد نمی‌شوند.

| ستون | وضعیت |
|---|---|
| ترتیب | ۳۵۲ ردیف، **مرتب بر اساس شمارهٔ عضویت** |
| شماره عضویت | `00001` تا `00352`، یکتا، بدون جای خالی (در برگه‌های دیگر عرض ۳ و ۵ رقمی مخلوط؛ در DB هم رشته‌ای مخلوط مثل `335` و `00001`) |
| شماره مسلسل | `ت-گ-الف-N` برای عضویت ۱ تا ۳۳۶ (**N = شمارهٔ عضویت** در همهٔ ۳۳۶)؛ `ت-گ-ب-1..16` برای عضویت ۳۳۷ تا ۳۵۲ → بعد از تبدیل، **مسلسل همیشه `ت-گ-الف-{شماره عضویت}`** |
| کد ملی | ۳۴۲ معتبر؛ **۱۰ نامعتبر** که ۲ تای آن ۹ رقمی‌اند (صفر اول افتاده) |
| ت ت (تاریخ تولد) | ۳۳۳ دو رقمی با فاصله (`59/ 9/ 18`)، ۱۸ چهاررقمی، **۱ بدشکل** |
| تلفن همراه | ۲۸۶ درست، **۵۰ بدون صفر اول**، ۵ خالی |
| ش ش | همه پر |
| محل صدور | ۱ خالی |
| محل خدمت | ۸۲ مقدار متمایز (منطقه‌ها، «بازنشسته»، واحدها) |
| ارزش اسمی | ۳۳۶ «یک میلیون»/۱٬۰۰۰٬۰۰۰، ۱۶ ۱٬۵۰۰٬۰۰۰ (سری ب) → همه ۱٬۰۰۰٬۰۰۰ |
| تعداد سهام اولیه / به همراه سود | ۱۶ ردیف اولیهٔ اعشاری (۳٫۵)؛ در ۳۵۱ ردیف «به همراه سود = ۲ × اولیه» |

برگه‌های غیرمبنا (برای اطلاع واحد تعاون، وارد نمی‌شوند): «سهام ویژه» ۶ نفر (۲ نفر خارج از فهرست اصلی، شمارهٔ عضویت
تداخلی)، «سهام انتقالی» ۲ نفر، «سهام عادی ب» ۱ نفر خارج از فهرست اصلی.

---

## ۳. مدل داده

همه در `packages/core/database/prisma/etebar/schema.prisma`، migration دستی طبق
[`DATABASE_MIGRATIONS.md`](../../core/DATABASE_MIGRATIONS.md) (همان الگوی idempotent فاز ۲ احراز هویت).

### ۳.۱ دفتر سهامداران روی `Share`

```prisma
model Share {
  // …فیلدهای فعلی
  membershipNumber  Int?      // شمارهٔ عضویت؛ null = هنوز تأیید نشده (سهامدار جدید در انتظار)
  initialQuantity   Decimal?  @db.Decimal(8, 2)  // «تعداد سهام اولیه» (قبل از سود)؛ قدیمی‌ها از فایل، جدیدها = اولین خرید تأییدشده
  workPlace         String?   // «محل خدمت» — کپی از Personnel هنگام تأیید؛ مدیر قابل ویرایش
  approvedAt        DateTime?
  approvedById      String?

  @@unique([organizationId, membershipNumber])
}
```

- **شمارهٔ مسلسل ذخیره نمی‌شود؛ مشتق است:** `ت-گ-الف-${membershipNumber}` (ثابت `SHARE_SERIAL_PREFIX` در `lib/utils/shares.ts`).
  نمایش شمارهٔ عضویت پنج‌رقمی: `String(n).padStart(5, '0')`.
- `Personnel.membershipNumber` و `Personnel.serialNumber` (رشته‌ای، از ورود دسته‌ای قبلی) **منسوخ** می‌شوند: اسکریپت بخش ۷
  به `Share.membershipNumber` منتقل می‌کند؛ نمایش‌ها (`about-card.tsx`، ورود دسته‌ای پرسنل) از `Share` بخوانند. حذف ستون‌ها
  در migration جدای بعد از اجرای موفق روی production.

### ۳.۲ وضعیت خرید

```prisma
enum SharePurchaseStatus {
  PENDING             // در درگاه
  AWAITING_APPROVAL   // پرداخت موفق سهامدار جدید؛ سهم هنوز به موجودی اضافه نشده
  PAID                // اعمال‌شده
  FAILED
  CANCELLED
  REJECTED            // رد مدیر — نیازمند بازگشت وجه
  REFUNDED            // وجه بازگشت داده شد (دستی، بیرون از سامانه)
}

model SharePurchase {
  // …فیلدهای فعلی
  reviewedById    String?
  reviewedAt      DateTime?
  rejectReason    String?
  refundReference String?   // شمارهٔ پیگیری بازگشت وجه
  refundedAt      DateTime?
}
```

### ۳.۳ پرسنل

```prisma
model Personnel {
  // …
  idIssuePlace  String?   // «محل صدور» — جایگزین birthPlace در فرم عضویت (birthPlace برای سابقه می‌ماند)
  workPlace     String?   // «محل خدمت»
}
```

`PROFILE_REQUIRED_FIELDS` (`lib/utils/personnel-profile.ts`): `birthPlace` → `idIssuePlace` («محل صدور») + `workPlace`
(«محل خدمت»). برای `employmentStatus = RETIRED` مقدار پیش‌فرض `workPlace = 'بازنشسته'`.

### ۳.۳ احراز هویت

- `IdentityCheckContext` + `BATCH` (استعلام دسته‌ای مدیر).
- مدل `IdentityBatch` برای پیشرفت و گزارش:

```prisma
model IdentityBatch {
  id             String   @id @default(uuid())
  organizationId String
  createdById    String
  status         String   // RUNNING | DONE | CANCELLED
  total          Int
  processed      Int      @default(0)
  verified       Int      @default(0)
  failed         Int      @default(0)
  providerCalls  Int      @default(0)   // فقط فراخوانی واقعی (بدون reuse)
  createdAt      DateTime @default(now())
  finishedAt     DateTime?
}
```

(ردیف‌های `IdentityCheck` این دسته با `context = BATCH` و `actorUserId` مدیر ثبت می‌شوند؛ ارتباط با batch از زمان/actor کافی است، FK لازم نیست.)

---

## ۴. قواعد خرید

`lib/personnel/share-purchase-rules.ts` (خالص، تست‌پذیر) — تنها منبع برای `POST /api/shares/purchase`، `payment-callback`، `GET /api/shares/me` و UI:

```ts
requiredPurchaseQuantity(current: number, hasOpenPurchase: boolean): number | null
// hasOpenPurchase (PENDING یا AWAITING_APPROVAL موجود) → null (خرید جدید مجاز نیست)
// current >= 20 → null
// وگرنه دقیقاً 20 − current
```

1. **مقدار اجباری:** سرور فقط `quantity === requiredPurchaseQuantity(...)` را می‌پذیرد (امروز هر عدد ≤ سقف پذیرفته می‌شود).
2. **خرید باز هم‌زمان:** اگر `PENDING` (کمتر از ۳۰ دقیقه) یا `AWAITING_APPROVAL` وجود دارد، خرید جدید رد می‌شود. ایجاد
   `SharePurchase` زیر `pg_advisory_xact_lock(hashtext('share-purchase:' || personnelId))`. `PENDING` قدیمی‌تر از ۳۰ دقیقه → `CANCELLED`.
3. **احراز:** بدون تغییر (`getShareEligibility`، شامل snapshot موبایل).
4. **`payment-callback` بعد از verify موفق زیبال:**
   - `Share.membershipNumber` دارد (سهامدار قدیمی/تأییدشده) → `PAID` + افزایش `quantity` (امروز همین است)؛ دوباره سقف ۲۰ چک شود — اگر بیش از ۲۰ می‌شود (نباید رخ دهد) → `REJECTED` + notification مدیر.
   - ندارد → `AWAITING_APPROVAL`؛ `quantity` دست نمی‌خورد؛ notification برای مدیران.
   - ردیف کارمزد (`trackId:fee`) هم‌وضعیت ردیف اصلی.

---

## ۵. احراز هویت — تغییرات

### ۵.۱ رفع بن‌بست شاهکار ردشده

در `verifyPersonnel` گزینهٔ `continueAfterMobileFailure?: boolean` (پیش‌فرض `false` = رفتار فعلی ثبت‌نام):

- برای contextهای `PROFILE`، `ADMIN`، `BATCH`، `SHARE_PURCHASE` **true**: ثبت احوال حتی اگر شاهکار رد شد اجرا می‌شود.
- خروجی `IdentityOutcome` جزئی می‌شود: `{ code, identity: 'VERIFIED'|'FAILED'|'SKIPPED', mobile: 'VERIFIED'|'NOT_OWNED'|'FAILED'|'SKIPPED' }`
  تا مسیرها **snapshot هویت را جدا از snapshot موبایل** بنویسند (`verifiedPersonnelData` امروز `mobile: null` را پشتیبانی می‌کند).
- نتیجه: کسی که ثبت احوالش درست است ولی موبایلش به نام دیگری است، `isIdentityCurrent = true` و `isMobileCurrent = false`
  می‌شود → `mobile-change` باز است.

### ۵.۲ نمایش مشکل

`lib/identity/identity-problems.ts` → `getIdentityProblems(personnel)`: فهرست `NATIONAL_CODE_INVALID`، `IDENTITY_NOT_VERIFIED`،
`IDENTITY_NOT_MATCHED` (آخرین چک)، `MOBILE_NOT_OWNED` (آخرین چک شاهکار)، `PROFILE_FIELDS_MISSING`، `NEEDS_REVIEW` — با پیام فارسی و «اقدام بعدی».

- **پنل خود فرد:** بنر بالای داشبورد شخصی (`/dashboard/overview`)، `my-shares` و `complete-profile` — **برای هر سهامدار
  (`Share.quantity > 0`) و هر خریدار**، حتی بدون نیاز به خرید. `MOBILE_NOT_OWNED` → دکمهٔ «ثبت شمارهٔ به نام خودم» (dialog تغییر موبایل موجود).
- **پنل مدیر:** برگهٔ «نیازمند اصلاح» (بخش ۶).
- **پیامک یادآوری (اختیاری، دکمهٔ مدیر):** «اطلاعات عضویت شما در تعاونی نیاز به اصلاح دارد؛ وارد سامانه شوید» — نیاز به قالب SMS.ir؛ اگر قالب نیست دکمه غیرفعال با توضیح.
- **سهامداری که شمارهٔ قدیمی را دیگر ندارد** (OTP ورود به همان شماره می‌رود): مدیر بعد از تأیید حضوری/تلفنی موبایل را در
  `PATCH /api/personnel/[id]` عوض می‌کند (`User.phone` هم‌گام از قبل هست)، سپس «استعلام مجدد» (شاهکار شمارهٔ جدید).

### ۵.۳ قفل فیلدهای ثبت احوال

بعد از `isIdentityCurrent`: در `PATCH /api/personnel/me` تغییر `fatherName` هم مثل `birthDate` → `409`؛ در `complete-profile` نام پدر فقط‌خواندنی با برچسب «از ثبت احوال».

### ۵.۴ استعلام دسته‌ای

- `POST /api/shares/identity-batch/preview` → `{ candidates, alreadyVerified, needIdentity, needMobile, reusable, estimatedProviderCalls, invalidInput }`
  برای سهامداران (`Share.quantity > 0` یا `AWAITING_APPROVAL`) که `getIdentityStatus !== VERIFIED`؛ `invalidInput` = کد ملی نامعتبر/تاریخ یا موبایل خالی (فراخوانی نمی‌شوند، مستقیم «نیازمند اصلاح»).
- `POST /api/shares/identity-batch` → ساخت `IdentityBatch`.
- `POST /api/shares/identity-batch/[id]/next` → پردازش **۱۰ نفر** بعدی (فراخوانی ترتیبی، نه موازی) و برگرداندن پیشرفت؛ صفحهٔ مدیر تا `DONE` پشت‌سرهم صدا می‌زند (بدون worker؛ بستن صفحه = توقف، ادامه با باز کردن دوباره). `SUPER_ADMIN`/`ADMIN` فقط.
- هر نفر: `verifyPersonnel({ context: 'BATCH', mode: 'enforce', continueAfterMobileFailure: true, rateLimit: false })` با کد ملی/تاریخ تولد/موبایل رکورد؛ نتیجه با `applyVerifiedIdentity` (snapshot هویت و موبایل جدا). قاعدهٔ نام همان ۸۴۷۱۶۳f6: رکورد کد ملی خودش را دارد → نام با ثبت احوال اصلاح + ActivityLog.
- reuse نتایج قبلی خودکار است؛ خطای پیکربندی زحل (`UNAUTHORIZED`/`FORBIDDEN`/`INSUFFICIENT_CREDIT`) → batch متوقف (`CANCELLED`) با پیام.

---

## ۶. پنل مدیر — `/dashboard/shares`

صفحهٔ فعلی به تب تبدیل می‌شود:

| تب | محتوا | اقدام‌ها |
|---|---|---|
| **سهامداران** | مرتب بر اساس شمارهٔ عضویت؛ ستون‌های خروجی (بخش ۸) + وضعیت احراز | ویرایش `workPlace`/`initialQuantity`؛ فیلتر احراز |
| **در انتظار تأیید** | خریدهای `AWAITING_APPROVAL`: نام، کد ملی، وضعیت احراز، لیست کارکنان/حضور، فیلدهای پروفایل، تصویر شناسنامه و کارت ملی، مبلغ و `refNumber` زیبال | **تأیید** · **رد** (علت اجباری) |
| **بازگشت وجه** | `REJECTED` | «ثبت بازگشت وجه» (شمارهٔ پیگیری) → `REFUNDED` |
| **نیازمند اصلاح** | `getIdentityProblems` غیرخالی | ویرایش رکورد · استعلام مجدد · پیامک یادآوری |
| **استعلام دسته‌ای** | پیش‌نمایش ۵.۴ → تأیید → نوار پیشرفت → گزارش | شروع/ادامه/لغو |

**تأیید (`POST /api/shares/purchases/[id]/approve`)** — در یک تراکنش:

1. `pg_advisory_xact_lock(hashtext('share-membership:' || organizationId))` (تلهٔ ۵ `NEW_APP.md`)
2. دوباره چک: وضعیت `AWAITING_APPROVAL`، `getShareEligibility` هنوز ok، `Share.membershipNumber` هنوز null
3. `membershipNumber = max(membershipNumber) + 1` در همان سازمان
4. `Share.quantity += quantity`، `initialQuantity = quantity`، `workPlace = Personnel.workPlace`، `approvedAt/By`
5. خرید و ردیف کارمزد → `PAID` + `reviewedAt/By`
6. `ActivityLog` + `Notification` برای خود فرد («عضویت شما تأیید شد؛ شمارهٔ عضویت ۰۰۳۵۳»)

**رد (`POST /api/shares/purchases/[id]/reject`)** `{ reason }` → `REJECTED` (هر دو ردیف)، شماره اشغال نمی‌شود، notification برای فرد.
**بازگشت وجه (`POST /api/shares/purchases/[id]/refund`)** `{ refundReference }` → `REFUNDED`.

پنل خود فرد (`my-shares`): کارت وضعیت «پرداخت شد — در انتظار تأیید واحد تعاون» / «رد شد: {علت} — وجه بازگردانده می‌شود» / «وجه بازگشت داده شد ({شمارهٔ پیگیری})»؛ خرید جدید در این حالت‌ها بسته (جز `REFUNDED`).

---

## ۷. هم‌سان‌سازی دادهٔ فعلی production — اسکریپت یک‌باره

`apps/etebar/scripts/reconcile-shareholder-register.ts` — ورودی: مسیر فایل اکسل و نام برگه (پیش‌فرض «سهامداران»)؛
**پیش‌فرض dry-run** (فقط گزارش CSV)؛ `--apply` برای نوشتن؛ idempotent؛ یک تراکنش. قبل از `--apply` روی production بک‌آپ دیتابیس.

| گام | کار |
|---|---|
| ۱ | خواندن با `@atlas/excel-import`؛ نرمال‌سازی: کد ملی ۹ رقمی → صفر اول، تاریخ دو رقمی → `13YY/MM/DD`، موبایل ۱۰ رقمی `9…` → `09…`، متن‌ها `normalizePersianText` |
| ۲ | تطبیق با `Personnel` بر اساس کد ملی (fallback: شماره عضویت رشته‌ای موجود `Personnel.membershipNumber`) |
| ۳ | `Share.membershipNumber` = عدد شمارهٔ عضویت فایل؛ ب‌ها خودبه‌خود «الف» می‌شوند (مسلسل مشتق است) |
| ۴ | `Share.initialQuantity` = «تعداد سهام اولیه»؛ `Share.workPlace` و `Personnel.workPlace` = «محل خدمت»؛ `Personnel.idIssuePlace` = «محل صدور» |
| ۵ | فقط اگر خالی: `idBookletNumber`، `fatherName`، `birthDate`، `mobile` (**هرگز** مقدار موجود یا تأییدشده بازنویسی نشود) |
| ۶ | گزارش: یافت‌نشده، کد ملی نامعتبر، تاریخ بدشکل، **اختلاف `Share.quantity` با «تعداد سهام به همراه سود»** (به‌خاطر خریدهای بعد از ورود طبیعی است؛ فقط کمتر بودن هشدار است)، اختلاف موبایل/تاریخ تولد فایل با DB، شمارهٔ عضویت تکراری |
| ۷ | بعد از اجرا: `max(membershipNumber)` باید ۳۵۲ باشد تا تأیید بعدی ۳۵۳ بگیرد |

---

## ۸. خروجی اتاق تعاون

`GET /api/shares/export/cooperative-chamber` → xlsx (`SUPER_ADMIN`/`ADMIN`/`ORGANIZATION_ADMIN`)؛ منطق ساخت ردیف در
`lib/shares/cooperative-export.ts` (خالص، تست‌پذیر) و نوشتن xlsx با کتابخانهٔ موجود اپ.

**برگهٔ ۱ «سهامداران»** — فقط `membershipNumber != null` و `getIdentityStatus === VERIFIED`، مرتب بر اساس شمارهٔ عضویت:

| # | ستون | منبع | قالب |
|---|---|---|---|
| 1 | ردیف | ترتیب | عدد |
| 2 | شماره مسلسل | `ت-گ-الف-{membershipNumber}` | متن |
| 3 | شماره عضویت | `membershipNumber` | **متن** پنج‌رقمی `00353` |
| 4 | نام | `Personnel.firstName` (نرمال) | متن |
| 5 | نام خانوادگی | `Personnel.lastName` (نرمال) | متن |
| 6 | کد ملی | `Personnel.nationalCode` | **متن** ده‌رقمی (صفر اول حفظ) |
| 7 | محل صدور | `idIssuePlace` | متن |
| 8 | نام پدر | `Personnel.fatherName` (نرمال) | متن |
| 9 | ش ش | `idBookletNumber` | متن |
| 10 | ت ت | `identityVerifiedBirthDate` | متن `1359/09/18` (چهاررقمی، صفردار) |
| 11 | ارزش مبلغ اسمی هر سهم(ریال) | `SHARE_UNIT_PRICE_RIAL` | عدد `1,000,000` |
| 12 | تعداد سهام اولیه | `Share.initialQuantity` | عدد |
| 13 | تعداد سهام به همراه سود | `Share.quantity` | عدد |
| 14 | محل خدمت | `Share.workPlace ?? Personnel.workPlace` | متن |
| 15 | تلفن همراه | `mobileVerifiedNumber` | **متن** ۱۱ رقمی |
| 16 | نام (ثبت احوال) | `Personnel.registryFirstName` | **عین پاسخ زحل** |
| 17 | نام خانوادگی (ثبت احوال) | `Personnel.registryLastName` | عین پاسخ |
| 18 | نام پدر (ثبت احوال) | `Personnel.registryFatherName` | عین پاسخ |
| 19 | تاریخ احراز | `identityVerifiedAt` | جلالی |

ستون‌های ۱ تا ۱۵ دقیقاً ترتیب برگهٔ «سهامداران» فایل مرجع‌اند تا واحد تعاون همان قالب را داشته باشد؛ ۱۶ تا ۱۹ اضافه.
سهامداری که `registry*` ندارد (احراز قبل از ۸۴۷۱۶۳f6) نباید در برگهٔ ۱ باشد → «نیازمند اصلاح» با علت «استعلام مجدد برای دریافت نام ثبت احوال» (استعلام دسته‌ای با reuse آن را بدون هزینه پر نمی‌کند چون ردیف قدیمی نام خام ندارد — یک فراخوانی ثبت احوال).

**برگهٔ ۲ «نیازمند اصلاح»** — بقیهٔ سهامداران (شمارهٔ عضویت دارند ولی `VERIFIED` نیستند)، همان ستون‌ها + «علت» (از `getIdentityProblems`).
**برگهٔ ۳ «در انتظار تأیید»** — `AWAITING_APPROVAL` بدون شماره (برای اطلاع؛ به اتاق تعاون ارسال نمی‌شود).

---

## ۹. تست

**واحد (vitest):** `requiredPurchaseQuantity` (۰، ۱۰، ۱۹، ۲۰، ۲۵، خرید باز)؛ نرمال‌سازی اسکریپت هم‌سان‌سازی (۹ رقمی، `59/ 9/ 18`، `1359/1/1`، موبایل بدون صفر)؛ ساخت ردیف خروجی (پنج‌رقمی، مسلسل، کد ملی متنی، هر دو شکل نام، برگه‌بندی بر اساس وضعیت)؛ `getIdentityProblems`؛ `verifyPersonnel` با `continueAfterMobileFailure` (ماتریس با mock)؛ تخصیص شمارهٔ عضویت (تابع خالص انتخاب شماره).

**زنده (dev، mock، سازمان آزمایشی جدا — دادهٔ سازمان‌های `…00a1/a2/a3` دست نخورد):**

| # | سناریو | انتظار |
|---|---|---|
| 1 | dry-run اسکریپت روی فایل ساختگی هم‌ساختار (۲۰ ردیف: ۲ کد ملی ۹ رقمی، ۱ تاریخ بدشکل، ۳ موبایل بی‌صفر، ۲ سری ب) | گزارش درست، صفر نوشتن |
| 2 | `--apply` و اجرای دوباره | دومی صفر تغییر |
| 3 | خرید با `quantity` کمتر از لازم از API | ۴۰۰ |
| 4 | دو درخواست خرید هم‌زمان | یکی موفق، دومی رد |
| 5 | سهامدار قدیمی ۱۸ سهمی می‌خرد | دقیقاً ۲ سهم، پرداخت → `PAID` و موجودی ۲۰ |
| 6 | پرسنل جدید احرازشده ۲۰ سهم می‌خرد | `AWAITING_APPROVAL`، موجودی ۰، کارت «در انتظار» |
| 7 | مدیر دو خرید در انتظار را پشت‌سرهم تأیید می‌کند | شماره‌های `max+1` و `max+2`، مسلسل مشتق |
| 8 | رد → ثبت بازگشت وجه | `REJECTED` → `REFUNDED`؛ شماره اشغال نشد؛ تأیید بعدی همان `max+1` را می‌گیرد |
| 9 | سهامدار ۲۰ سهمی با شاهکار رد (`0010000011`) | بنر در داشبورد شخصی؛ ثبت احوال `VERIFIED` شد؛ dialog تغییر موبایل باز است |
| 10 | استعلام دسته‌ای روی ۱۵ سهامدار آزمایشی (مخلوط سناریوهای mock) | پیش‌نمایش درست، پیشرفت، گزارش؛ دوباره اجرا → صفر فراخوانی جدید |
| 11 | خروجی | سه برگه؛ ستون‌های ۱ تا ۱۵ هم‌ترتیب فایل مرجع؛ کد ملی و موبایل و عضویت متنی با صفر اول؛ نام خام و نرمال جدا |
| 12 | تغییر نام پدر بعد از احراز در پروفایل | ۴۰۹ |

---

## ۱۰. فازبندی

کار روی `main`، بدون شاخه؛ فقط `git add <مسیر>`؛ Prisma فقط طبق `DATABASE_MIGRATIONS.md`.

### فاز R1 — سرور و داده
- [ ] migration: `Share.membershipNumber/initialQuantity/workPlace/approved*`، وضعیت‌ها و فیلدهای بررسی `SharePurchase`، `Personnel.idIssuePlace/workPlace`، `IdentityCheckContext.BATCH`، `IdentityBatch`
- [ ] `share-purchase-rules.ts` + اعمال در `purchase`، `payment-callback`، `shares/me` (مقدار اجباری، قفل خرید باز، `AWAITING_APPROVAL`)
- [ ] approve / reject / refund + تخصیص شماره زیر advisory lock
- [ ] `verifyPersonnel.continueAfterMobileFailure` + snapshot جدا در `PROFILE`/`ADMIN`/`SHARE_PURCHASE`
- [ ] `getIdentityProblems` + قفل `fatherName` در `PATCH /api/personnel/me`
- [ ] استعلام دسته‌ای (preview / create / next)
- [ ] `PROFILE_REQUIRED_FIELDS`: محل صدور + محل خدمت
- [ ] اسکریپت `reconcile-shareholder-register.ts` (dry-run پیش‌فرض) + فایل ساختگی
- [ ] `cooperative-export.ts` + endpoint خروجی
- [ ] تست‌های واحد بخش ۹

### فاز R2 — رابط کاربری و تأیید زنده
- [ ] تب‌های `/dashboard/shares` (سهامداران، در انتظار تأیید، بازگشت وجه، نیازمند اصلاح، استعلام دسته‌ای) + دکمهٔ خروجی
- [ ] `my-shares`: کارت‌های وضعیت خرید + بنر مشکلات؛ بنر در داشبورد شخصی
- [ ] `complete-profile`: محل صدور، محل خدمت، نام پدر قفل
- [ ] نمایش شمارهٔ عضویت/مسلسل از `Share` در جزئیات پرسنل
- [ ] i18n `fa.json`/`en.json`
- [ ] ۱۲ سناریوی زندهٔ بخش ۹ با شواهد
- [ ] به‌روزرسانی `SHAREHOLDER.md`، `ROADMAP.md`، `CHANGELOG.md`

### فاز R3 — production (دستی، کاربر)
- [ ] بک‌آپ دیتابیس
- [ ] deploy + migration
- [ ] dry-run اسکریپت روی فایل واقعی → بررسی گزارش با واحد تعاون → `--apply`
- [ ] توکن زحل محدود به IP سرور؛ استعلام دسته‌ای
- [ ] رسیدگی به «نیازمند اصلاح»؛ اولین خروجی اتاق تعاون

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۴
