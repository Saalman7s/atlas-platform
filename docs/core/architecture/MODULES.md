# ماژول‌های پلتفرم — هر قابلیت کجا می‌نشیند

> **وضعیت:** چارچوب سه‌قالبی و قاعده‌ی tenant/پوسته **تأیید کلی سعید** را دارد. پاسخ‌های سعید به چهار پرسش ARC-M1 و نام‌گذاری فارسی پوسته‌ها هم همان روز آمد (۱۴۰۵/۰۸/۲۵،
> [درخواست نقش ARC](../../../../aatilis_ops/سازمان/ORG-توسعه-سازمان/درخواست-نقش-ARC-1405-08-25.md)).
> هرچه با **«پیشنهاد»** علامت خورده، افزوده‌ی ARC است و تا تأیید سعید قاعده نیست.
> قاعده‌ی لایه‌ها و آناتومی پکیج همان [`FEATURE_PACKAGES.md`](./FEATURE_PACKAGES.md) است و این‌جا تکرار نمی‌شود؛
> قرارداد کلاینت API همان [`API_CONTRACTS.md`](./API_CONTRACTS.md).
> مالک: نقش ARC · نوشته‌ی ARC-M1 · نقشه‌ی مهاجرت پایلوت: [`modular/PILOT_ETEBAR.md`](./modular/PILOT_ETEBAR.md)

---

## ۰. وضع دیسک (سنجیده ۱۴۰۵/۰۸/۲۵)

| واقعیت | پیامد |
|---|---|
| `packages/features/*` و `packages/api/*` **وجود ندارند** و در `pnpm-workspace.yaml` هم نیستند | اولین پکیج ماژول (لندینگ، پایلوت) پوشه و glob را می‌سازد |
| `@atlas/workspace` فقط در smart-org، `@atlas/entitlements` فقط در barname و vakil-yar مصرف می‌شود. etebar هیچ‌کدام را ندارد؛ tenant ی etebar مدل `Organization` + `organizationId` است، payroll اصلاً tenant ندارد (`PayrollContract`) | «tenant = محیط کاری» در سرویس‌ها به `Organization` ی امروز نگاشت می‌شود، نه بازنویسی |
| `@atlas/sms` (`packages/core/sms`) در ۷ اپ هست، ولی etebar و payroll هرکدام `lib/sms*.ts` ی واگرا دارند | پیامک قالبش درست است؛ فقط کپی‌ها جمع شوند |
| لندینگ در ۵ اپ جدا: `etebar/app/(landing)`، `shaback/app/(landing)`، `smart-org/app/(landing)`، `vakil-yar/app/(landing)`، `aatilis-panel/app/(public)/landing` (+ کل `onboarding-uzify`). پکیج مشترک نیست | پکیج `@atlas/landing` |
| CRM فقط «پوسته‌ی دمو» ی مشتریان bazaar است (`apps/bazaar/app/(protected)/customers`، pack `docs/bazaar/tasks/crm-demo`)؛ ذخیره‌ی واقعی (فاز ۸ bazaar) منتظر تصمیم حریم خصوصی است | CRM هنوز چیزی برای «اپ شدن» ندارد؛ از اول پکیج ساخته شود |
| هیچ درگاه/روش پرداخت مشترکی نیست. `@aatilis/zibal` هست ولی etebar کپی خودش را دارد (`apps/etebar/lib/zibal.ts`) | کسر از حقوق اولین «روش پرداخت» با قرارداد صریح می‌شود (§د) |

---

## الف. سه قالب، سه پرسش

پرسش‌ها را **به ترتیب** بپرس؛ اولین «بله» قالب را تعیین می‌کند.

| # | پرسش | قالب | tenant یعنی | شکل روی دیسک |
|---|---|---|---|---|
| ۱ | داده‌ی مرجع خودش را دارد و دیگران از آن استعلام می‌گیرند؟ (پول، بدهی، سرور) | **سرویس SaaS با API** | محیط کاری (امروز: `Organization`) | فرایند و DB ی جدا؛ OpenAPI ← `packages/api/<name>` ← `@atlas/api-<name>` |
| ۲ | داخل محصول دیگری، با همان کاربران و داده، استفاده می‌شود؟ | **پکیج در هسته** | — (tenant مال اپ میزبان است) | `packages/features/<name>` ← `@atlas/<name>` (FEATURE_PACKAGES §۲) |
| ۳ | جداگانه به یک مشتری تحویل یا فروخته می‌شود؟ | **پوسته‌ی نازک با برند مشتری** | — | `apps/<shell>`، فقط آنچه §ج اجازه می‌دهد |

- قابلیتی که هم داخل محصولات است و هم جدا فروخته می‌شود (CRM) ⇒ **پکیج + یک پوسته‌ی مستقل**؛ منطق فقط در پکیج.
- **قاعده‌ی تازه** (مکمل «مشتری تازه = tenant»): مشتری‌ای که **همان محصول** را می‌خواهد tenant یک سرویس (یا همان پوسته) است؛ مشتری‌ای که **ترکیب اختصاصی** می‌خواهد پوسته‌ی نازک می‌گیرد.
- **حالت استقرار تعیین می‌کند tenant ممکن است یا نه** (سعید ۱۴۰۵/۰۸/۲۵). همان سه حالت سامانه‌ی بارنامه (`aatilis_ops/اسناد/بازاریابی/باربری/پرونده-باربری.md` ردیف «استقرار»):

  | حالت | tenant |
  |---|---|
  | **SaaS** — سرور ما (کم‌هزینه‌ترین برای مشتری) | مشتری دوم با همان محصول یا ترکیب، tenant ی همان نمونه است و برندش تنظیمات tenant است |
  | **ابر خود مشتری** | نمونه‌ی **کاملاً جدا**، تک‌سازمانه. هیچ سازمان دیگری tenant آن نمی‌شود |
  | **سرور فیزیکی مشتری** (مثل etebar امروز روی سرور تعاونی) | همان حالت قبل |

  نمونه‌ی جدا یعنی **استقرار جدا از همان کد**، نه fork. پوسته و پکیج‌ها یکی‌اند و فقط env، DB و دامنه فرق می‌کند.
- **پکیجی که داده دارد** (تأیید سعید ۱۴۰۵/۰۸/۲۵): FEATURE_PACKAGES §۴ پابرجاست. تا مصرف‌کننده‌ی دوم نیامده، route ها و مدل‌های Prisma ی پکیج در اپ میزبان (`packages/core/database/prisma/<app>/`) می‌مانند و پکیج `experimental` است. وقتی مصرف‌کننده‌ی دوم آمد، ARC جای مدل‌ها را جدا تصمیم می‌گیرد: fragment مشترک schema، یا سرویس شدن.
- **سرویس در استقرار غیر SaaS (پیشنهاد):** مشتری‌ای که روی سرور خودش است، سرویس‌های لازمش (مثلاً کسر از حقوق) را یا کنار پوسته روی همان سرور به‌صورت تک‌tenant می‌گیرد، یا حالت درون‌فرایندی (`DEDUCTION_MODE=local`). سرویس SaaS ی ما را از سرور مشتری صدا نمی‌زند، مگر خود مشتری بخواهد.

---

## ب. جدول قابلیت ← قالب

| قابلیت | قالب | نام | امروز کجاست | مالک اجرا |
|---|---|---|---|---|
| **کسر از حقوق** | سرویس | `services/deduction` · `@atlas/api-deduction` (پیشنهاد نام) | `apps/etebar`: `CreditRequest → Introduction → PurchaseRequest → Installment`، `PayrollExport`، `BillingPeriodClosure`، `SupplierSettlement`؛ `app/api/installments/settlement`، `lib/utils/{credit,installment,purchase}-calc.ts`، `lib/credit-module/*` | ETB (مهاجرت)، CORE (استقرار) |
| **سهام و سهامداران** | پکیج | `@atlas/shares` | `apps/etebar`: مدل `Share`/`SharePurchase`، `app/api/shares/**` (۲۰ route)، `lib/shares/*`، `lib/personnel/share-*.ts`، `lib/utils/shares.ts` | ETB |
| **لندینگ** | پکیج | `@atlas/landing` | ۵ اپ (§۰)؛ etebar کامل‌ترین: `app/(landing)/components/*` + `config/landing.ts` | ETB (پایلوت)، بعد مدیر هر اپ |
| **تبلیغات** | پکیج | `@atlas/ads` (پیشنهاد نام) | ندارد | بی‌مالک تا اولین درخواست — پیش از ساخت از ARC بپرسید |
| **پیامک** | پکیج (موجود، core) | `@atlas/sms` | `packages/core/sms` + کپی‌های واگرای `apps/{etebar,payroll}/lib/sms*.ts` | مدیر هر اپ برای حذف کپی خودش |
| **CRM** | پکیج + پوسته‌ی مستقل | `@atlas/crm` (پیشنهاد نام) | پوسته‌ی دمو در bazaar (§۰) | CRM/BZR؛ مدل داده پس از تصمیم حریم خصوصی |
| **فروشگاه** | پکیج | `@atlas/shop` (پیشنهاد) | ندارد (صفحه‌های Metronic ی `store-client` در aatilis-panel فقط قالب‌اند) | اولین اپ مصرف‌کننده؛ پرداخت = کسر از حقوق (§د) یا زیبال. **پیشنهاد:** موجودی کالای مرجع اگر لازم شد از bazaar استعلام شود، نه کپی |
| **شبک** | سرویس | `apps/shaback` (+ backend خودش) | موجود؛ مهاجرت پکیجی‌اش [`../../shaback/PLAN.md`](../../shaback/PLAN.md) | SHB |
| **میزبان** | سرویس | `apps/mizban` | موجود | MZB |
| **aatilis-panel** (هاستینگ) | سرویس | `apps/aatilis-panel` + `packages/aatilis/*` | موجود؛ لندینگش (`(public)/landing`) و `onboarding-uzify` نیمه‌های یک محصول‌اند | مدیر aatilis-panel |
| **bazaar** | سرویس | `apps/bazaar` | موجود | BZR |
| **اتصال هوش مصنوعی** | پکیج | نام و طراحی با SMO | پراکنده: `packages/ai-print/ai-providers`، `services/claude-runner`، `services/ai-print-api/src/aihub` | **SMO**؛ ARC فقط مرز مصرف‌کننده |

**پیشنهاد — احراز هویت اعضا:** `apps/etebar/lib/identity/*` روی `@atlas/kyc` است و سهام به آن وابسته (`share-eligibility.ts`). پکیج سهام آن را از راه adapter (`isIdentityCurrent(personnelId)`) می‌گیرد، نه import.

---

## ج. آناتومی پوسته‌ی نازک

پوسته **صفر منطق** دارد. هرچه این‌جا نیست، جایش پکیج یا سرویس است.

**نام‌گذاری** (سعید ۱۴۰۵/۰۸/۲۵): پوسته به نام فارسی پروژه‌ی مشتری خوانده می‌شود، مثلاً «تعاونی گاز». اپ‌های امروز (etebar، payroll، …) کم‌کم به پکیج تجزیه می‌شوند و این پکیج‌ها در پوسته‌های فارسی‌نام مصرف می‌شوند.
- **پوشه و پکیج فارسی، شناسه‌های docker لاتین.** این قاعده روی ابزار سنجیده شد (۱۴۰۵/۰۸/۲۵):

  | جا | نام فارسی (`تعاونی-گاز`) |
  |---|---|
  | پوشه‌ی `apps/<نام>`، `next build` | ✅ |
  | `name` در `package.json`، `pnpm --filter`، `turbo run`/`turbo prune` | ✅ (پکیج‌ها `private` هستند. فقط انتشار در npm عمومی آن را رد می‌کند) |
  | نام سرویس compose، `container_name`، تگ ایمیج docker | ❌ فقط `[a-zA-Z0-9_.-]` |
  | دامنه، نام DB، پیشوند env | فقط لاتین. این‌ها **همان شناسه‌ی تاریخی می‌مانند** (مثلاً `etebar`، `etebar_db`، `ETEBAR_*`) چون عوض کردنشان روی سرور مشتری ریسک دارد و سودی ندارد |

  نتیجه این است که پوشه و نام پکیج پوسته فارسی می‌شود و هر شناسه‌ی docker، DB یا env لاتین می‌ماند. تله: `docker/dev/Dockerfile` و `entrypoint.sh` از `APP_NAME` هم نام سرویس را می‌سازند و هم مسیر `/app/apps/$APP_NAME` را. پوسته‌ی فارسی‌نام یک `APP_DIR` جدا لازم دارد.
- **پیشنهاد:** نام فارسی، نام پوشه و شناسه‌ی لاتین هر پوسته در یک جا ثبت می‌شود: ستون تازه‌ای در `docs/core/ops/ledger/apps.tsv`، نه فایل جدا.

| بخش | محتوا | مسیر |
|---|---|---|
| **تم** | توکن‌ها، لوگو، فونت، preset ی Tailwind روی `@atlas/ui` | `app/globals.css`، `public/brand/*`، `tailwind.config.ts` |
| **دامنه** | `NEXTAUTH_URL`، دامنه‌ی عمومی، SEO/OG | env + compose (مال CORE) |
| **ماژول‌های روشن** | فهرست پکیج‌ها + منو + گارد مسیر | `config/modules.ts` (پیشنهاد نام)، `config/menu.ts` |
| **تنظیمات** | متن برند، محتوای لندینگ، کلیدهای پیامک/درگاه | `config/*.ts` + `SystemSetting` |
| **سیم‌کشی** (مجاز، منطق نیست) | adapterها: نگاشت داده‌ی backend به تایپ پکیج (FEATURE_PACKAGES §۳) · فایل‌های `page.tsx`/`route.ts` یک‌خطی که پکیج را mount می‌کنند · i18n override | `lib/adapters/*`، `app/**` |

**آزمون پذیرش «صفر منطق» (پیشنهاد):** بیرون از `lib/adapters/**` و `prisma/**` هیچ فراخوانی `prisma.` نباشد، و هیچ فایل `app/**` بیش از mount + props نداشته باشد. ARC در بازبینی دوره‌ای با `git grep` می‌سنجد.

---

## د. قرارداد API ی کسر از حقوق — «روش پرداخت»

کسر از حقوق برای مصرف‌کننده (فروشگاه، اپ مشتری) مثل یک درگاه است: **درخواست بساز ← تأیید یا رد ← وضعیت ← وب‌هوک**. تفاوتش با زیبال: پول آنی نیست؛ «تأیید» یعنی کارفرما متعهد شد در دوره‌های بعد از حقوق کم کند.

### د-۱. پایه

| | |
|---|---|
| tenant | **محیط کاری** = کارفرما/تعاونی (امروز `Organization` ی etebar). از کلید API تعیین می‌شود، نه از بدنه |
| احراز | `Authorization: Bearer <api-key>` — کلید به ازای (محیط کاری، مصرف‌کننده) با scope: `mandates:write` · `mandates:approve` · `payers:read` |
| یکتایی | `Idempotency-Key` روی همه‌ی `POST`؛ `merchantRef` در هر محیط کاری یکتا |
| مبلغ | **ریال، عدد صحیح** · دوره = `YYYY-MM` ی جلالی (رشته) |
| خطا | `{ "error": { "code": "credit_insufficient", "message": "…", "details": {…} } }` با HTTP 4xx |
| قرارداد | OpenAPI با `operationId` پایدار ← `packages/api/deduction/openapi.json` ← `@atlas/api-deduction` (API_CONTRACTS §۳–۵)؛ مصرف فقط در `apps/<app>/lib/adapters/*` |
| پیاده | **پیشنهاد:** NestJS (API_CONTRACTS §۴؛ `packages/core/nestjs` و `services/kalapix-api` الگو). تا موج ۵ پایلوت همین قرارداد از route های etebar سرو می‌شود |

### د-۲. منابع

| عمل | درخواست | پاسخ / نکته |
|---|---|---|
| استعلام اعتبار | `GET /v1/payers/{payerRef}/credit` | `{ available, monthlyLimit, currentDebt }` — `payerRef` = کد پرسنلی یا کد ملی. برای نمایش «این روش پرداخت در دسترس است؟» |
| **ایجاد درخواست** | `POST /v1/mandates` بدنه: `{ merchantRef, payerRef, amount, downPayment?, installmentCount, firstPeriod?, description, items?[], callbackUrl?, metadata? }` | `201 { id, status: "PENDING_APPROVAL", schedule[], approveUrl? }` · کمبود اعتبار ⇒ `422 credit_insufficient` |
| **تأیید** | `POST /v1/mandates/{id}/approve` بدنه: `{ installmentCount?, serviceFee?, note? }` | فقط scope `mandates:approve` (اپراتور محیط کاری). **تأیید خود پرداخت‌کننده با OTP** در صفحه‌ی میزبانی‌شده‌ی سرویس (`approveUrl`، مثل redirect درگاه) قابلیتی است که **به درخواست مشتری** روشن می‌شود. دلیل: پیامک هزینه دارد و ارزش احرازی‌اش به سازمان بستگی دارد (سعید ۱۴۰۵/۰۸/۲۵). تنظیم هر محیط کاری `payerOtp` است و پیش‌فرض آن خاموش است. وقتی خاموش است، `approveUrl` برنمی‌گردد |
| **رد** | `POST /v1/mandates/{id}/reject` بدنه: `{ reason }` | پایانی |
| لغو | `POST /v1/mandates/{id}/cancel` | فقط پیش از اولین کسر؛ از سوی مصرف‌کننده |
| **وضعیت** | `GET /v1/mandates/{id}` · `GET /v1/mandates?merchantRef=…` | `{ id, status, amount, remaining, schedule[{period, amount, status}], history[] }` |

**وضعیت‌ها** (نگاشت به enum امروز etebar):

```
PENDING_APPROVAL ─approve─► APPROVED ─اولین فهرست کسر─► ACTIVE ─► COMPLETED
       │                        │                          ├─► PARTIAL / OVERDUE ─► ACTIVE
       └─reject─► REJECTED      └─cancel─► CANCELLED        └─(اپراتور)─► CANCELLED
```

| قرارداد | etebar امروز |
|---|---|
| `PENDING_APPROVAL` | `PurchaseRequestStatus.PENDING` / `TERMS_SET` |
| `APPROVED` | `CONFIRMED` + `InstallmentStatus.PENDING` |
| `ACTIVE`/`PARTIAL`/`OVERDUE`/`COMPLETED`/`CANCELLED` | `InstallmentStatus.ACTIVE`/`PARTIAL`/`OVERDUE`/`PAID`/`CANCELLED` |
| `REJECTED` | `PurchaseRequestStatus.REJECTED` |

### د-۳. وب‌هوک

- `POST callbackUrl` (یا آدرس ثبت‌شده‌ی مصرف‌کننده) با بدنه‌ی `{ id: evt_…, type, createdAt, data: { mandate } }`.
- رویدادها: `mandate.approved` · `mandate.rejected` · `mandate.cancelled` · `mandate.installment_deducted` (`period`, `amount`) · `mandate.installment_missed` · `mandate.completed`.
- امضا: `X-Atlas-Signature: t=<unix>,v1=<hex HMAC-SHA256(secret, t + "." + body)>`؛ گیرنده با `id` رویداد idempotent است؛ تلاش دوباره با فاصله‌ی نمایی تا ۲۴ ساعت. **پیشنهاد:** جدول outbox در DB ی سرویس.

### د-۴. بیرون از قرارداد مصرف‌کننده (داخلی سرویس، سمت کارفرما)

فهرست ماهانه‌ی کسر برای کارفرما (امروز Excel ی «کسر از حقوق» در `app/api/installments/settlement`)، بستن دوره، ورود مبلغ واقعاً کسرشده (منشأ `installment_deducted`) و تسویه با فروشنده (`SupplierSettlement`). فروشنده‌ی امروز etebar (`Supplier` + `Introduction`) در این مدل **همان مصرف‌کننده‌ی سرویس** است.

**داده‌ای که سرویس از اپ میزبان لازم دارد:** پرداخت‌کننده (`nationalCode`, `personnelCode`, `pxdCode`, `employmentType`, `monthlyLimit`). **پیشنهاد:** با `PUT /v1/payers/{payerRef}` از اپ عضویت به سرویس هم‌گام شود (کپی کمینه)، نه FK ی بین‌DB.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۸/۲۵ (ARC-M1)
