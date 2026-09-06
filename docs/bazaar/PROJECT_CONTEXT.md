# بازار — تصمیمات تثبیت‌شده و بستر پروژه

> ⚠️ **فازبندی این سند قدیمی است.** منبع حقیقت وضعیت و شمارهٔ فازها:
> [`ROADMAP.md`](./ROADMAP.md). بخش‌های «فاز ۲» و «فاز ۳» پایینِ این فایل با
> شماره‌گذاری فعلی نمی‌خوانند و در ۱۴۰۵/۰۶/۰۶ به `features/` منتقل شدند.

> تاریخ تدوین: ۱۴۰۵/۰۶/۰۵ (2026-08-27)
> محرک: ثبت محصولات نمایشگاه (بارکد چندگانه به‌ازای هر محصول) — ولی هدف نهایی گسترده‌تر است.
> **بازنگری‌شده پس از راستی‌آزمایی روی خود مخزن** — نسخهٔ اول این سند سه خطای واقعی داشت که در بخش «خطاهای تصحیح‌شده» ثبت شده‌اند.

---

## ۰. تصمیمات تثبیت‌شده

| موضوع | تصمیم |
|---|---|
| این یک ابزار یک‌بارمصرف نیست | طبق نظر سعید: «سامانهٔ فروش» که بعداً به مشتری‌های دیگر ارائه شود؛ `vakil-yar` و `etebar` هم در آینده حالت فروشگاهی می‌خواهند. پس از روز اول **چندمستأجری واقعی** طراحی می‌شود، نه stub. |
| اپ جدید یا ماژول کالاپیکس؟ | **اپ جدید: `apps/bazaar`.** کالاپیکس یک bounded context متفاوت است (مدیریت تصویر تأمین‌کننده برای سینک ووکامرس) و مدل `Product` آن (`tenantId` رشته‌ای، بدون `Category`/`Brand`/`Barcode` واقعی) برای فروش/فاکتور مناسب نیست. |
| **اپ مرجع برای کپی: `etebar` (و `mizban`) — نه `kalapix`** | ⚠️ این مهم‌ترین تصحیح نسبت به نسخهٔ اول این سند است. `apps/kalapix` **هیچ دسترسی مستقیم Prisma ندارد** — فرانت‌اند آن یک پروکسی نازک روی `services/kalapix-api` (NestJS) است (`apps/kalapix/lib/kalapix-client.ts`, `app/api/kalapix/[...path]/route.ts`). چون `bazaar` در فاز ۰ سرویس API جدا ندارد و مستقیم از route handler به Prisma می‌زند، الگوی درست `apps/etebar` / `apps/mizban` است که `lib/db.ts` با `PrismaClient` دارند. کالاپیکس همچنین `app/api/health/route.ts` **ندارد** — آن را از `apps/etebar` بردار. |
| احراز هویت | **در فاز ۰ هست، و ارزان است** — چون `apps/etebar/lib/auth.ts` فقط ۸ خط است (`createAuthOptions({ db })` از `@atlas/auth`). تنها هزینه‌اش این است که اسکیمای `bazaar` باید مدل `User` با شکل دقیق `AuthDbUser` داشته باشد (پایین آمده). کامل‌ترین پیاده‌سازی auth در مخزن مال `etebar` است — همان را کپی کن. |
| دیتابیس | Postgres جدید `bazaar_db`، اسکیمای canonical در `packages/core/database/prisma/bazaar/schema.prisma` + کپی app-local در `apps/bazaar/prisma/schema.prisma` (الزام `docs/core/DATABASE_MIGRATIONS.md`). |
| قیمت: `Int` نه `Decimal` | تومان اعشار ندارد، و `Prisma.Decimal` هنگام عبور از route handler به کامپوننت کلاینت تمیز serialize نمی‌شود (یک تلهٔ شناخته‌شدهٔ Next.js). الگوی `Int // تومان` از قبل در `aatilis` و `kalapix` استفاده شده. |
| بارکد | `normalizeBarcode` از `@atlas/persian-text` (تأیید شد: `packages/core/persian-text/src/normalize-barcode.ts`, خط ۱۳ — به‌همراه `isValidBarcode` خط ۲۶). **`@atlas/persian-text` را باید صریحاً به `dependencies` اپ اضافه کنی** — `mizban` آن را ندارد، پس از package.json آن کپی نمی‌شود. |
| یکتایی بارکد | **`@@unique([organizationId, barcode])`، نه یکتای سراسری.** دو سازمان متفاوت می‌توانند قانوناً یک EAN-13 یکسان داشته باشند. به همین دلیل `organizationId` روی خود `ProductBarcode` هم denormalize می‌شود (کوئری اسکن هم همیشه در بستر یک سازمان است). |
| اسکن با موبایل | `apps/mizban/components/common/camera-scan-dialog.tsx` — تأیید شد: `BarcodeDetector` بومی با fallback به `@zxing/library`، فرمت‌های `ean_13`/`code_128`/… . کپی/تطبیق بده، از صفر نساز. `@zxing/browser` و `@zxing/library` در `package.json` میزبان هستند. |
| بارکدخوان سخت‌افزاری | کار اضافه نمی‌خواهد: اکثر بارکدخوان‌های USB/بلوتوث خود را HID (صفحه‌کلید) معرفی می‌کنند و رشته + Enter «تایپ» می‌کنند. یک `<input>` همیشه-فوکوس با `onKeyDown` روی Enter کافی است. فقط با دستگاه واقعی تست شود. |
| فاکتور | فاز ۰/۱: فقط ثبت داخلی (`DRAFT`=پیش‌فاکتور / `CONFIRMED`=فاکتور)، بدون الزام رسمی/مالیاتی. چاپ فیش ۸ اینچی → فاز ۳. |
| موجودی | فاز ۰/۱ فقط فیلد، نه منطق: `trackInventory: Boolean` → اگر `true` مقدار `stockQty`، اگر `false` فقط `isAvailable` (دقیقاً تیک «مدیریت موجودی» ووکامرس). فروش هرگز به‌خاطر موجودی بلاک نمی‌شود (تأیید صریح سعید). کم‌شدن واقعی → فاز ۳. |
| ریسپانسیو (کامپیوتر لیستی / موبایل کارتی) | `DataGrid` دو رندرر داخلی ندارد — تأیید شد، `tableLayout` فقط `dense/cellBorder/rowBorder/stripped/width/columns*` دارد. پس یک wrapper بساز که **از یک state و یک منبع داده** دو خروجی بدهد: `hidden lg:block` برای جدول (الگو: `vendor/metronic/…/network/user-table/store-clients/components/store-clients.tsx`) و `lg:hidden` برای گرید کارت (الگو: `vendor/metronic/…/network/user-cards/*/content.tsx`). |
| دیپلوی — on-premise تعاونی | Production همان سرور on-premise تعاونی است (نزد سعید `tavonigas_onprem`، همان میزبان `apps/etebar`؛ جزئیات شبکه در `docs/core/ops/ETEBAR_ONPREM.md`). **نیازی به دامنه، SSL، ArvanCloud، یا push به `registry.aatilis.ir` نیست.** طبق تصمیم صریح سعید `docker-compose.dev.yml` هم برای بالا آوردن کانتینر و هم برای استفادهٔ دائمی کافی است. سرویس‌های این فایل پورت را بدون IP خاص منتشر می‌کنند (مثل `'3006:3000'` میزبان) یعنی روی `0.0.0.0` — از همان لحظه با IP سرور در شبکهٔ محلی در دسترس است. `docker/dev/Dockerfile` کاملاً عمومی با `ARG APP_NAME` است، Dockerfile جدید لازم نیست. |

---

## ⚠️ سه تلهٔ عملیاتی که حتماً باید بدانی

**۱. ~~`NEXTAUTH_URL` نباید `localhost` بماند~~ — ✅ حل شد (۱۴۰۵/۰۶/۱۵).**

`AUTH_TRUST_HOST: "true"` در بلوک bazaar فایل `docker-compose.dev.yml` + فایل
`apps/bazaar/proxy.ts`. حالا مبدأ از هدر `Host` خودِ درخواست ساخته می‌شود، پس بازار از
`localhost`، IP شبکهٔ محلی و IP هات‌اسپات گوشی — همه با هم و بدون تغییر تنظیمات — کار
می‌کند. `NEXTAUTH_URL` فقط به‌عنوان fallback مانده و وقتی این فلگ روشن است نادیده
گرفته می‌شود.

⚠️ دو نکته اگر این الگو را به اپ دیگری بردی: (الف) بدون `proxy.ts` این کار **نمی‌کند** —
`detect-origin.js` در نبودِ هدر `x-forwarded-proto` به `https://` می‌افتد و روی HTTP ساده
می‌شکند؛ (ب) در Next 16 نام قرارداد `proxy.ts` است، `middleware.ts` منسوخ شده و وجود
هم‌زمان هر دو build را با خطا متوقف می‌کند. (ج) این فلگ فقط برای dev و شبکهٔ محلی
مناسب است؛ روی پروداکشنِ دارای دامنه، اعتماد به هدر `Host` یعنی امکان host-header
injection.

<details><summary>متن اصلی تله (برای سابقه)</summary>

بلاک `mizban` در `docker-compose.dev.yml` دارد `NEXTAUTH_URL: "http://localhost:3006"`. اگر برای `bazaar` هم همین را بگذاری، وقتی از گوشی به `http://<IP سرور>:3007` وصل می‌شوی NextAuth تو را به `localhost` ریدایرکت می‌کند و ورود عملاً کار نمی‌کند. برای `bazaar` باید `NEXTAUTH_URL` روی **IP واقعی سرور در شبکهٔ محلی** تنظیم شود (مثلاً `http://192.168.100.70:3007`). این تنها موردی است که نمی‌شود کورکورانه از میزبان کپی کرد.

</details>

**۲. بعد از ساختن `apps/bazaar/package.json` باید روی هاست `pnpm install` بزنی.**
کانتینرهای dev پوشهٔ `./node_modules` هاست را mount می‌کنند (`- ./node_modules:/app/node_modules`). یک workspace package جدید تا وقتی `pnpm install` روی هاست اجرا نشود در آن `node_modules` لینک نمی‌شود و کانتینر با خطای ماژول‌یافت‌نشد بالا می‌آید. همین‌طور `prisma generate` خروجی‌اش را در `node_modules/@prisma/bazaar-client` می‌نویسد و باید روی هاست اجرا شود.

**۳. دوربین (`getUserMedia`) روی HTTP ساده در شبکهٔ محلی کار نمی‌کند.**
مرورگرها API دوربین را فقط روی مبدأ امن (HTTPS یا `localhost`) می‌دهند؛ `http://192.168.x.x:3007` مبدأ امن نیست. **فاز ۰ را بلاک نمی‌کند** (فقط تایپ اطلاعات است) و **بارکدخوان فیزیکی USB را هم بلاک نمی‌کند** (آن HID است، نه دوربین)، ولی **اسکن با دوربین گوشی در فاز ۱ را بلاک می‌کند**. قبل از فاز ۱ باید یکی از این‌ها حل شود: گواهی self-signed/mkcert روی همان سرور، یا فلگ `unsafely-treat-insecure-origin-as-secure` در کروم دستگاه‌های خودی. این را الان تصمیم نگیر، ولی فراموشش نکن.

---

## فاز ۰ — فقط ثبت محصول + بارکد(ها)

**هدف:** بشود وارد شد و محصولات را با نام، قیمت، و یک یا چند بارکد ثبت کرد. نه فاکتور، نه POS.

### مدل داده (فاز ۰) — کامل، آمادهٔ کپی

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../../../../../node_modules/@prisma/bazaar-client"
}

// Prisma 7: عمداً بدون url — آدرس در prisma.config.bazaar.ts است
datasource db {
  provider = "postgresql"
}

// مقادیر باید زیرمجموعهٔ AtlasRole در packages/core/auth/lib/types.ts بمانند
enum Role {
  SUPER_ADMIN
  ADMIN
  OPERATOR
}

model Organization {
  id        String   @id @default(uuid())
  name      String
  slug      String   @unique
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users     User[]
  products  Product[]
}

// شکل این مدل توسط AuthDbUser در packages/core/auth/lib/types.ts تحمیل می‌شود —
// createAuthOptions به id/email/phone/password/name/role/organizationId/isActive/lastLoginAt نیاز دارد
model User {
  id             String    @id @default(uuid())
  email          String    @unique
  phone          String?   @unique
  password       String
  name           String
  role           Role      @default(OPERATOR)
  organizationId String?
  isActive       Boolean   @default(true)
  lastLoginAt    DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  organization   Organization? @relation(fields: [organizationId], references: [id])
}

model Product {
  id             String   @id @default(uuid())
  organizationId String
  organization   Organization @relation(fields: [organizationId], references: [id])
  name           String
  price          Int?     // تومان — عمداً Int نه Decimal
  categoryName   String?  // فاز ۰ متن آزاد؛ فاز ۱ به FK تبدیل می‌شود
  brandName      String?  // فاز ۰ متن آزاد؛ فاز ۱ به FK تبدیل می‌شود
  trackInventory Boolean  @default(false)
  stockQty       Int?
  isAvailable    Boolean  @default(true)
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  barcodes       ProductBarcode[]

  @@index([organizationId])
  @@index([organizationId, name])
}

model ProductBarcode {
  id             String   @id @default(uuid())
  organizationId String   // denormalize عمدی: یکتایی و کوئری اسکن هر دو در بستر سازمان‌اند
  productId      String
  product        Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  barcode        String
  createdAt      DateTime @default(now())

  @@unique([organizationId, barcode])
  @@index([productId])
}
```

### تقسیم‌کار — ۳ نشست Claude Code هم‌زمان در `atlas-platform`

**مالکیت فایل‌ها (برای اینکه سه نشست به هم نخورند):**

| نشست | فقط این مسیرها را می‌نویسد و کامیت می‌کند |
|---|---|
| ۱ | `packages/core/database/prisma/bazaar/**`، `packages/core/database/prisma.config.bazaar.ts`، خطوط `bazaar` در `packages/core/database/package.json`، کلیدهای `BAZAAR_*` در `.env.development` |
| ۲ | `apps/bazaar/**` (به‌جز `app/products/` و `app/api/products/`)، یک بلاک `bazaar` در `docker-compose.dev.yml`، یک خط `dev:bazaar` در `package.json` ریشه |
| ۳ | فقط `apps/bazaar/app/products/**` و `apps/bazaar/app/api/products/**` |

**ترتیب واقعی:** هر سه را می‌توانی هم‌زمان شروع کنی. نشست ۱ کوتاه‌ترین است و زود تمام می‌شود؛ نشست ۳ بیشترِ وقتش صرف تطبیق کامپوننت‌های مترونیک می‌شود که به بالا بودن اپ نیاز ندارد — تا وقتی به تست زنده برسد، نشست ۲ اسکلت را تحویل داده است.

**پورت:** در `docker-compose.dev.yml` این‌ها گرفته‌اند: `3002, 3003, 3004, 3005, 3006, 3008, 3009, 3011` (+ `4010, 4020, 5432, 8090, 9000, 9011`). **`3007` آزاد است** — همان را بگذار.

---

## فاز ۱ — فاکتور/POS + دسته‌بندی و برند واقعی

- `Category`/`Brand` به‌عنوان مدل واقعی + migration برای backfill از `categoryName`/`brandName`.
- `Exhibition` (رویداد/نمایشگاه): `id, organizationId, title, startDate, endDate, location` — فاکتورها به آن وصل می‌شوند.
- `Invoice` (`status: DRAFT | CONFIRMED`) + `InvoiceItem` (`productId, barcodeScanned?, unitPrice, qty, lineTotal`).
- جریان اپراتور: ورودی بارکد (تایپ/بارکدخوان HID + دکمهٔ اسکن دوربین) → افزودن ردیف → جمع لحظه‌ای → `CONFIRMED`.
- جریان مشتری (پیش‌فاکتور): لینک/QR عمومی به‌ازای هر نمایشگاه (بدون login) → سبد روی گوشی خودش → ثبت به‌عنوان `DRAFT` → اپراتور تأیید می‌کند.
- **قبل از این فاز، تلهٔ ۳ بالا (HTTPS برای دوربین) باید حل شده باشد.**
- تصمیم این فاز: `apps/bazaar` مستقل بماند یا منطق سنگین به `services/bazaar-api` منتقل شود (الگوی خود کالاپیکس).

## فاز ۲ — مشتری‌های دیگر (vakil-yar، etebar)

- API با کلید به‌ازای هر Organization تا اپ‌های دیگر کاتالوگ مستأجر خودشان را نشان دهند — بدون ساخت کاتالوگ جدا.
- UI سوییچ Organization برای ادمین چندمستأجری.

## فاز ۳ — موجودی واقعی + چاپ فیش

- کم‌شدن تراکنشی `stockQty` هنگام `CONFIRMED` (فقط وقتی `trackInventory=true`).
- **چاپ فیش ۸ اینچی خانوادهٔ ابزار متفاوتی از `tools/svg2print`/`tools/print-check` است** — آن‌ها برای افست CMYK‌اند. فیش حرارتی یا CSS چاپ مرورگر (`@page { size: 80mm auto }`) است یا ESC/POS مستقیم. تحقیق جدا لازم دارد، حل‌شده فرض نکن.

---

## خطاهای تصحیح‌شدهٔ نسخهٔ اول این سند (برای اینکه دوباره تکرار نشوند)

1. **«از `apps/kalapix` کپی کن»** — غلط بود. کالاپیکس دسترسی مستقیم Prisma ندارد (پروکسی روی NestJS است) و `app/api/health/route.ts` هم ندارد. مرجع درست `etebar`/`mizban` است.
2. **`price Decimal @db.Decimal(12,0)`** — به `Int // تومان` تغییر کرد (serialize شدن Decimal در Next.js).
3. **`@@unique([barcode])` سراسری** — از نظر چندمستأجری غلط بود؛ به `@@unique([organizationId, barcode])` تغییر کرد.
4. اسکیما بدون بلاک `generator`/`datasource` بود (Prisma 7، بدون `url`) و بدون مدل `User` که auth به آن نیاز دارد — هر دو اضافه شدند.
5. کپی app-local اسکیما (`apps/bazaar/prisma/schema.prisma`) و الزام `pnpm install` روی هاست ذکر نشده بود.

---

## نکات باز

1. اسم نهایی اپ: `bazaar` پیشنهاد است. تغییرش الان ارزان است، بعد از migration گران.
2. IP دقیق سرور تعاونی برای `NEXTAUTH_URL` — سعید باید بدهد (اگر همان میزبان etebar است: `192.168.100.70`).
3. ایمیل/رمز کاربر ادمین اولیه برای seed.

---

# فاز ۲ — بارکدزنی، انواع بارکد، و محصولات بدون بارکد

> محرک واقعی: فروشگاه عمده‌فروشی که ازش خرید کردیم **بارکد نداده**. محصولات با فاکتور
> کاغذی می‌آیند و باید یکی‌یکی برداشته شوند، بارکدشان با بارکدخوان خوانده شود، و به
> محصول متناظر در سیستم وصل شود.

## ۱. مدل داده

### انواع بارکد

یک محصول می‌تواند چند بارکد داشته باشد، و همهٔ آن‌ها هم‌ارز نیستند:

| حالت | نمونهٔ واقعی | مدل‌سازی |
|---|---|---|
| دو بارکد برای همان تک‌کالا | بارکد بین‌المللی + بارکد داخلی ایران | دو ردیف `UNIT` با `packQty=1`، فیلد `label` برای تمایز |
| بارکد جعبه/بسته | خود خودکار یک بارکد، جعبهٔ ۱۲تایی‌اش بارکد دیگر | یک ردیف `PACK` با `packQty=12` |
| بارکد محلی خودمان | محصول اصلاً بارکد ندارد، برچسب خودمان را چاپ می‌کنیم | یک ردیف `LOCAL` با `packQty=1` |

```prisma
enum BarcodeKind {
  UNIT   // بارکد روی خود کالا
  PACK   // بارکد روی جعبه/بسته — packQty تعداد داخل آن
  LOCAL  // بارکد تولیدشده و چاپ‌شدهٔ خودمان
}

model ProductBarcode {
  // ...فیلدهای فعلی...
  kind    BarcodeKind @default(UNIT)
  packQty Int         @default(1)  // برای UNIT و LOCAL همیشه ۱
  label   String?                  // «بین‌المللی» / «داخلی» / «جعبه ۱۲تایی»
}
```

### محصولات بدون بارکد

روی `Product` یک فیلد اضافه می‌شود:

```prisma
noBarcode Boolean @default(false)  // عمداً بدون بارکد — از صف بارکدزنی خارج می‌شود
```

**وضعیت هر محصول مشتق می‌شود، ذخیره نمی‌شود** (تا از دیتای ناهماهنگ جلوگیری شود):

| وضعیت | شرط |
|---|---|
| در صف بارکدزنی | `noBarcode = false` و هیچ ردیف بارکدی ندارد (`barcodes: { none: {} }`) |
| بارکددار | حداقل یک ردیف بارکد دارد |
| عمداً بدون بارکد | `noBarcode = true` |

## ۲. صفحهٔ بارکدزنی — `/barcode-assign`

جریان اصلی **اسکن‌اول** است (همان چیزی که سعید توصیف کرد):

```
۱. کاربر محصول فیزیکی را برمی‌دارد و بارکدش را می‌خواند
۲. بارکد در کادر «بارکد در انتظار» می‌نشیند
۳. از فهرست محصولاتِ هنوز بارکدنخورده، محصول متناظر را انتخاب می‌کند
۴. تخصیص انجام می‌شود؛ محصول از فهرست بیرون می‌رود
۵. فوکوس خودکار به ورودی بارکد برمی‌گردد برای کالای بعدی
```

الزامات:
- ورودی بارکد **همیشه فوکوس** دارد (بارکدخوان USB خودش را کیبورد معرفی می‌کند و رشته+Enter می‌فرستد)
- بعد از تخصیص، همان محصول **انتخاب‌شده می‌ماند** تا بشود بلافاصله بارکد دوم (داخلی/بین‌المللی) یا بارکد جعبه را هم برایش خواند — بدون جست‌وجوی دوباره
- موقع افزودن بارکد، نوعش (`UNIT`/`PACK`) و در حالت `PACK` مقدار `packQty` پرسیده می‌شود
- اگر بارکد خوانده‌شده از قبل مال محصول دیگری است: خطای فارسی روشن با **نام همان محصول**، نه پیام عمومی
- دکمهٔ «این محصول بارکد ندارد» → `noBarcode = true` و خروج از صف
- فهرست باید جست‌وجوی فارسی داشته باشد (نام کالا) چون صف ممکن است صدها قلم باشد

## ۳. بارکد محلی + چاپ برچسب

برای محصولات `noBarcode`، باید بشود بارکد محلی تولید و چاپ کرد تا سر میز فروش با اسکن به سبد اضافه شوند.

- تولید کد با **پیشوند ثابت اختصاصی** (مثلاً `LOC`) تا هرگز با EAN/UPC واقعی تصادم نکند
- رمزگذاری **Code128** (الفبا-عددی، همهٔ بارکدخوان‌های USB می‌خوانند). EAN-13 لازم نیست
- کتابخانه: هیچ کتابخانهٔ تولید بارکدی در مونوریپو نیست (بررسی شد) — `jsbarcode` اضافه شود (خروجی SVG، سبک)
- صفحهٔ چاپ برچسب: شبکه‌ای از برچسب‌ها (نام کالا + بارکد + قیمت) با CSS چاپ مرورگر
- بارکد `LOCAL` در فروش دقیقاً مثل `UNIT` رفتار می‌کند

## ۴. تغییرات لازم در فروش (`/pos`)

- اسکن بارکد `PACK` باید **`packQty` عدد** به سبد اضافه کند، نه یکی — و در ردیف سبد مشخص باشد که از روی بسته آمده
- محصولات `noBarcode` باید در فروش **با جست‌وجوی نام** قابل افزودن باشند (کنار ورودی بارکد)
- بارکد `LOCAL` مثل `UNIT` کار کند

## ۵. ورود اولیهٔ محصولات — از همان فاکتور PDF ✅

> **این بند بازنویسی شد.** نسخهٔ قبلی نتیجه گرفته بود که ارقام این PDFها قابل‌بازیابی
> نیستند و باید از فروشنده اکسل گرفت. **آن نتیجه‌گیری غلط بود.**

اشکال از جدول `ToUnicode` فونت بود، نه از خود داده. با خواندن **glyph ID خام** از content
stream (به‌جای اتکا به `ToUnicode`)، هم نام‌ها و هم ارقام کاملاً درست استخراج می‌شوند —
در ۱۵۸ ردیف از دو فاکتور نمونه، رابطهٔ `مقدار × قیمت = مبلغ` دقیقاً برقرار است.

جدول رمزگشایی و کل جریان import در [`features/barcodes-and-import.md`](./features/barcodes-and-import.md) بخش ب آمده.
گرفتن اکسل از فروشنده دیگر لازم نیست.
