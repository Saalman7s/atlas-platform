# فاز ۱۷ — خرید، قیمت تمام‌شده، فرآوری، و تقسیم سود سرمایه‌گذار

> **وضعیت: طراحی — هنوز کدی نوشته نشده.**
> تاریخ تدوین: ۱۴۰۵/۰۶/۱۳ (2026-09-04) · محرک: مستأجر جدید «آوین» (`aaween`)
>
> ⚠️ این سند **پیش‌نیاز اجرایی** دارد: [فاز ۱۳ (چندمستأجری واقعی)](../ROADMAP.md).
> تا وقتی `getOrgFilter` برای `SUPER_ADMIN` مقدار `null` برمی‌گرداند، هر گزارش مالی که
> این‌جا تعریف می‌شود روی سوپرادمین **دادهٔ چند سازمان را با هم جمع می‌زند** و عدد سود
> غلط درمی‌آید. اول آن، بعد این.

---

## ۰. محرک

«آوین» یک کسب‌وکار محصولات سالم است که سه کار متفاوت می‌کند:

| حالت | نمونهٔ واقعی |
|---|---|
| فروش کالای آمادهٔ دست‌نخورده | محصول بسته‌بندی‌شده از تولیدکننده، همان‌طور فروخته می‌شود |
| بسته‌بندی/لیبل‌زنی | خرید فله یا کارتنی، بسته‌بندی و خوردن لیبل آوین، فروش — **حالت غالب** |
| فرآوری واقعی | کره گاوی ← روغن زرد (افت وزنی) · شیرهٔ انگور + توت + خرما ← سه‌شیره (ترکیب) |

و از نظر مالی، سرمایهٔ آن از سه جا می‌آید: نقد شریک‌ها، نقد سرمایه‌گذارها، و **خرید
اعتباری** که به اعتبار دو شریک انجام می‌شود.

آنچه امروز در بازار هست و آنچه نیست:

| نیاز | وضعیت امروز |
|---|---|
| ثبت فاکتور **خرید** به‌عنوان سند مالی | ❌ نیست. `ImportBatch` فقط خط لولهٔ ساخت محصول از PDF است، نه سند حساب‌پرداختنی |
| پرداختی به تأمین‌کننده | ❌ نیست. `Payment` فقط سمت فروش است و به `Invoice` گره خورده |
| هزینهٔ جانبی و سرشکن آن | ❌ نیست |
| قیمت تمام‌شده | ⚠️ فقط `Product.purchasePrice` = «آخرین قیمت خرید» — نه تمام‌شده |
| فرآوری/بسته‌بندی | ❌ نیست |
| سرمایه‌گذار و تقسیم سود | ❌ نیست |
| موجودی و کاردکس | ✅ هست — `StockMove` (فاز ۱۰) |
| اسنپ‌شات قیمت خرید روی قلم فروش | ✅ هست — `InvoiceItem.purchaseUnitCost` |

---

## ۱. تصمیم‌های تثبیت‌شده

همه از پاسخ صریح سعید در نشست ۱۴۰۵/۰۶/۱۳ درآمده‌اند.

| # | موضوع | تصمیم | چرا |
|---|---|---|---|
| ۱ | جداسازی آوین | سازمان دوم در همان `bazaar_db`، و بعداً همان سرور تعاونی | چندمستأجری از روز اول واقعی طراحی شده؛ نصب جدا یعنی دو دیپلوی برای هر تغییر |
| ۲ | سرشکن هزینهٔ جانبی | **به نسبت مبلغ خرید هر قلم** | کالای گران‌تر سهم بیشتری از حمل می‌گیرد — رایج‌ترین و قابل‌دفاع‌ترین مبنا |
| ۳ | مرز هزینه | هزینهٔ محصول (حمل ورودی، گمرک، بسته‌بندی، لیبل) وارد تمام‌شده؛ هزینهٔ دوره (اجاره، حقوق، تبلیغات، حمل فروش) مستقیم از سود کم می‌شود | همان تفکیک استاندارد شرکتی |
| ۴ | تقسیم سود | ۳۰٪ شریک اول (رئیس هیئت‌مدیره) + ۳۰٪ شریک دوم (مدیرعامل) + ۴۰٪ استخر سرمایه | تصمیم سعید. درصدها **قابل تنظیم‌اند**، هاردکد نمی‌شوند |
| ۵ | تقسیم استخر ۴۰٪ | به نسبت **سرمایهٔ موزون‌زمانی** هر ذی‌نفع، نه مبلغ خام | وگرنه پولی که روز آخر دوره آمد با پولی که روز اول آمد یکسان سود می‌گیرد |
| ۶ | کالای اعتباری | آوردهٔ دو شریک، ۵۰٪–۵۰٪، **از تاریخ فاکتور تا تاریخ تسویه** | بند ۲ پایین |
| ۷ | تسویهٔ اعتباری | **از نقد خود شرکت (فروش محصولات)** — نه از جیب شرکا | تصمیم سعید. پس آورده با تسویه **قطع می‌شود** و به آوردهٔ نقدی تبدیل **نمی‌شود** |
| ۸ | زیان | تماماً بر عهدهٔ **سرمایه**؛ سهم مدیریت در دورهٔ زیان‌ده صفر است | تصمیم سعید. بند ۶-۴ (نامتقارنی) را بخوان |
| ۹ | دوره | **فصلی جلالی** برای بستن و تقسیم سود؛ **گزارش ماهانه** هم محاسبه و نمایش داده شود ولی دوره بسته نمی‌کند | تصمیم سعید |
| ۱۰ | روش قیمت‌گذاری موجودی | **میانگین موزون دوره‌ای** (periodic weighted average) | بند ۴-۳ |
| ۱۱ | واحد پول | `Int` تومان، مثل بقیهٔ بازار | `Prisma.Decimal` از route handler به کامپوننت کلاینت تمیز serialize نمی‌شود |

---

## ۲. سرمایه به‌عنوان **دفتر حرکت**، نه ردیف ثابت

این مهم‌ترین انتخاب طراحی این سند است و بقیه از آن ساده می‌شوند.

وسوسهٔ اول این است که هر آورده یک ردیف با مبلغ ثابت باشد. ولی چهار چیز آن را می‌شکند:

- خرید اعتباری **قسطی** تسویه می‌شود؛ مبلغ آورده باید با هر پرداخت کم شود
- سرمایه‌گذار می‌تواند وسط دوره پول اضافه کند یا برداشت کند
- سود انباشته (اگر پرداخت نشود) خودش سرمایه می‌شود
- زیان از سرمایه کم می‌شود

پس سرمایه دقیقاً مثل یک **صورت‌حساب بانکی** مدل می‌شود:

```
CapitalMove: (ذی‌نفع، مبلغ ±، تاریخ، نوع، سند مبدأ)
مانده سرمایهٔ هر ذی‌نفع در هر لحظه = جمع حرکت‌های تا آن لحظه
سرمایهٔ موزون یک دوره        = Σ (مانده × تعداد روز آن مانده)
```

با این یک ساختار، هر چهار حالت بالا بدون هیچ شاخهٔ `if` جواب می‌دهند. خرید اعتباری
می‌شود دو `CREDIT_OPEN` (نصف‌نصف برای دو شریک) در تاریخ فاکتور، و هر پرداخت می‌شود دو
`CREDIT_CLOSE` منفی در تاریخ همان پرداخت. تسویهٔ جزئی خودبه‌خود درست کار می‌کند.

> **چرا این با تصمیم ۷ سازگار است:** چون شرکت از نقد خودش تسویه می‌کند، شرکا پولی
> نگذاشته‌اند — چیزی که آورده‌اند **اعتبار و ضمانت** است. بازدهی که می‌گیرند دقیقاً به
> اندازهٔ مدتی است که آن اعتبار موجودی شرکت را تأمین کرده، نه یک روز بیشتر. بدون
> `CREDIT_CLOSE`، شرکا برای پولی که هرگز نگذاشته‌اند سهم **دائمی** می‌گرفتند.

---

## ۳. مدل داده

### ۳-۱. خرید و پرداخت

```prisma
enum PurchaseInvoiceStatus { DRAFT  CONFIRMED  CANCELLED }
enum PurchasePaymentTerm   { CASH   CREDIT }   // نقدی / اعتباری

model PurchaseInvoice {
  id             String   @id @default(uuid())
  organizationId String
  supplierId     String
  number         String   // شمارهٔ داخلی ما — یکتا در سازمان، با pg_advisory_xact_lock
  supplierNumber String?  // شمارهٔ روی فاکتور فروشنده
  invoiceDate    DateTime // میلادی ذخیره، جلالی نمایش (@atlas/persian-date)
  paymentTerm    PurchasePaymentTerm @default(CASH)
  dueDate        DateTime?           // فقط برای CREDIT
  subtotal       Int      // تومان، پیش از تخفیف
  discount       Int      @default(0)
  total          Int      // مبلغ نهایی فاکتور
  status         PurchaseInvoiceStatus @default(DRAFT)
  importBatchId  String?  // اگر از import PDF ساخته شده — پل به خط لولهٔ موجود
  note           String?
  createdById    String
  createdAt      DateTime @default(now())
  confirmedAt    DateTime?

  items          PurchaseInvoiceItem[]
  paymentsOut    PaymentOut[]

  @@unique([organizationId, number])
  @@index([organizationId, invoiceDate])
  @@index([supplierId])
}

model PurchaseInvoiceItem {
  id                String @id @default(uuid())
  purchaseInvoiceId String
  productId         String
  qty               Int
  unitPrice         Int    // تومان
  amount            Int    // qty × unitPrice
  discountAmount    Int    @default(0)
  netAmount         Int    // amount − discountAmount — **مبنای سرشکن هزینه**
  // ⚠️ محاسبه‌شده و ذخیره‌شده، نه مشتق در لحظهٔ خواندن: با آمدن هر سند هزینهٔ جدید
  // به‌روز می‌شود و باید قابل ممیزی باشد که در لحظهٔ فروش چه عددی بوده
  allocatedExpense  Int    @default(0)
  landedUnitCost    Int    @default(0) // (netAmount + allocatedExpense) ÷ qty

  @@index([purchaseInvoiceId])
  @@index([productId])
}

// پرداخت **خروجی** — عمداً جدا از Payment که فقط سمت فروش است
model PaymentOut {
  id                String @id @default(uuid())
  organizationId    String
  purchaseInvoiceId String?  // بابت فاکتور خرید
  expenseDocId      String?  // یا بابت یک هزینه
  amount            Int
  method            PaymentMethod  // همان enum موجود: CASH / CARD_TRANSFER / CARD_READER
  paidAt            DateTime
  // ⚠️ null یعنی «از صندوق شرکت». اگر پر باشد یعنی این شخص مستقیماً پول را داده و
  // این پرداخت هم‌زمان یک CapitalMove از نوع CONTRIBUTION می‌سازد. بند ۶-۱
  paidByStakeholderId String?
  ref               String?  // شمارهٔ پیگیری / شمارهٔ چک
  note              String?
  createdById       String
  createdAt         DateTime @default(now())

  @@index([organizationId, paidAt])
  @@index([purchaseInvoiceId])
}
```

### ۳-۲. هزینه و سرشکن

```prisma
enum ExpenseKind {
  PRODUCT_COST  // وارد تمام‌شده می‌شود — حمل ورودی، گمرک، بسته‌بندی، لیبل
  PERIOD_COST   // مستقیم از سود دوره کم می‌شود — اجاره، حقوق، تبلیغات، حمل فروش
}

model ExpenseCategory {
  id             String @id @default(uuid())
  organizationId String
  name           String        // «حمل ورودی» / «اجاره» / «حقوق»
  kind           ExpenseKind   // ⚠️ نوع روی دسته می‌نشیند نه روی سند — اپراتور سر هر
                               // هزینه تصمیم حسابداری نمی‌گیرد، یک بار برای دسته گرفته می‌شود
  isActive       Boolean @default(true)

  @@unique([organizationId, name])
}

model ExpenseDoc {
  id                String @id @default(uuid())
  organizationId    String
  expenseCategoryId String
  title             String
  amount            Int
  occurredAt        DateTime
  supplierId        String?   // اگر طرف حساب یک تأمین‌کنندهٔ ثبت‌شده است
  note              String?
  createdById       String
  createdAt         DateTime @default(now())

  allocations       ExpenseAllocation[]  // فقط برای PRODUCT_COST
  paymentsOut       PaymentOut[]

  @@index([organizationId, occurredAt])
}

// سرشکن یک سند هزینه روی اقلام یک یا چند فاکتور خرید
model ExpenseAllocation {
  id                    String @id @default(uuid())
  expenseDocId          String
  purchaseInvoiceItemId String
  amount                Int    // سهم این قلم — ذخیره می‌شود تا ممیزی‌پذیر بماند

  @@unique([expenseDocId, purchaseInvoiceItemId])
  @@index([purchaseInvoiceItemId])
}
```

**فرمول سرشکن (تصمیم ۲):**

```
سهم قلم i = مبلغ هزینه × netAmount(i) ÷ Σ netAmount(همهٔ اقلام هدف)
```

باقی‌ماندهٔ گرد کردن به **بزرگ‌ترین قلم** داده می‌شود تا `Σ سهم‌ها` دقیقاً برابر مبلغ
هزینه شود. (تلهٔ گرد کردن — بند ۶-۳.)

### ۳-۳. فرآوری و بسته‌بندی

هر سه حالت آوین با **یک** ساختار پوشش داده می‌شوند:

| حالت آوین | در این مدل |
|---|---|
| فروش دست‌نخورده | اصلاً `ProductionOrder` ندارد |
| بسته‌بندی + لیبل | یک `ProductionOrder` که ورودی‌هایش = کالای فله + ظرف + لیبل + کارتن |
| فرآوری واقعی | یک `ProductionOrder` با چند ورودی و مقدار خروجی متفاوت |

**افت وزنی خودبه‌خود حل می‌شود:** اگر ۱۰۰ کیلو کره وارد شود و ۷۰ کیلو روغن زرد
دربیاید، همان ۷۰ کیلو کل بهای ۱۰۰ کیلو را جذب می‌کند. هیچ فیلد جداگانه‌ای برای «افت»
لازم نیست — نسبت خروجی به ورودی خودش افت است.

```prisma
// فرمول — قالب قابل استفادهٔ مجدد. اختیاری است؛ می‌شود بدون فرمول هم تولید ثبت کرد
model Recipe {
  id              String @id @default(uuid())
  organizationId  String
  name            String        // «سه‌شیره ۹۰۰ گرمی» / «روغن زرد از کره»
  outputProductId String
  outputQty       Int           // خروجی استاندارد این فرمول
  isActive        Boolean @default(true)
  note            String?
  inputs          RecipeInput[]

  @@unique([organizationId, name])
}

model RecipeInput {
  id        String @id @default(uuid())
  recipeId  String
  productId String
  qty       Int

  @@unique([recipeId, productId])
}

enum ProductionStatus { DRAFT  CONFIRMED  CANCELLED }

model ProductionOrder {
  id              String @id @default(uuid())
  organizationId  String
  recipeId        String?         // null یعنی تولید موردی بدون فرمول
  outputProductId String
  outputQty       Int             // ⚠️ **مقدار واقعی تولیدشده**، نه مقدار فرمول
  conversionCost  Int    @default(0) // اجرت، کارگری، انرژی همین دفعه — وارد تمام‌شده
  status          ProductionStatus @default(DRAFT)
  producedAt      DateTime
  outputUnitCost  Int    @default(0) // محاسبه‌شده هنگام CONFIRMED
  note            String?
  createdById     String
  createdAt       DateTime @default(now())

  inputs          ProductionInput[]

  @@index([organizationId, producedAt])
}

model ProductionInput {
  id                String @id @default(uuid())
  productionOrderId String
  productId         String
  qty               Int    // مقدار **واقعاً مصرف‌شده**، ممکن است با فرمول فرق کند
  unitCost          Int    // تمام‌شدهٔ ورودی در لحظهٔ مصرف — اسنپ‌شات
  amount            Int    // qty × unitCost

  @@index([productionOrderId])
}
```

**فرمول بهای خروجی:**

```
outputUnitCost = ( Σ ProductionInput.amount + conversionCost ) ÷ outputQty
```

هنگام `CONFIRMED` شدن: به‌ازای هر ورودی یک `StockMove` منفی و برای خروجی یک `StockMove`
مثبت ثبت می‌شود. `StockMoveType` دو مقدار جدید لازم دارد: `PRODUCTION_IN` و
`PRODUCTION_OUT`.

### ۳-۴. سرمایه و تقسیم سود

```prisma
enum StakeholderKind {
  PARTNER   // شریک — سهم مدیریت دارد و در آورده هم می‌تواند سهیم باشد
  INVESTOR  // سرمایه‌گذار — فقط سهم سرمایه
}

model Stakeholder {
  id                     String @id @default(uuid())
  organizationId         String
  name                   String
  kind                   StakeholderKind
  // فقط برای PARTNER — «۳۰» یعنی ۳۰٪ سود خالص. برای INVESTOR همیشه ۰
  managementSharePercent Int    @default(0)
  title                  String?  // «رئیس هیئت‌مدیره» / «مدیرعامل»
  userId                 String?  // اگر کاربر سامانه هم هست
  phone                  String?
  isActive               Boolean @default(true)

  @@unique([organizationId, name])
}

enum CapitalMoveKind {
  CONTRIBUTION     // آوردهٔ نقدی
  WITHDRAWAL       // برداشت
  CREDIT_OPEN      // شروع آوردهٔ اعتباری (خرید اعتباری) — ۵۰٪ هر شریک
  CREDIT_CLOSE     // تسویهٔ اعتباری توسط شرکت — آورده را کم می‌کند
  PROFIT_RETAINED  // سود تقسیم‌شده‌ای که پرداخت نشد و به سرمایه اضافه شد
  PROFIT_PAID      // پرداخت سود — از سرمایه کم نمی‌کند مگر از محل آورده برداشت شود
  LOSS_ABSORBED    // سهم این ذی‌نفع از زیان دوره (منفی)
  ADJUSTMENT       // اصلاح دستی، با note اجباری
}

model CapitalMove {
  id                String @id @default(uuid())
  organizationId    String
  stakeholderId     String
  kind              CapitalMoveKind
  amount            Int      // مثبت = افزایش سرمایه، منفی = کاهش
  occurredAt        DateTime // ⚠️ تاریخ **رویداد**، نه تاریخ ثبت — مبنای وزن زمانی
  // سند مبدأ — سبک، فقط برای لینک در دفتر
  purchaseInvoiceId String?
  paymentOutId      String?
  periodId          String?
  note              String?
  createdById       String
  createdAt         DateTime @default(now())

  @@index([organizationId, stakeholderId, occurredAt])
}

enum PeriodStatus { OPEN  CLOSED }
enum LossBearing  { CAPITAL_ONLY  SAME_AS_PROFIT }

model ProfitShareSetting {
  id                  String @id @default(uuid())
  organizationId      String @unique
  capitalSharePercent Int    @default(40)
  lossBearing         LossBearing @default(CAPITAL_ONLY)
  // ⚠️ اعتبارسنجی: Σ managementSharePercent شرکای فعال + capitalSharePercent = ۱۰۰
}

model AccountingPeriod {
  id             String @id @default(uuid())
  organizationId String
  jalaliYear     Int
  quarter        Int          // ۱..۴ — فصل جلالی
  startDate      DateTime
  endDate        DateTime
  status         PeriodStatus @default(OPEN)

  // اسنپ‌شات لحظهٔ بستن — بعد از بستن هرگز دوباره محاسبه نمی‌شود
  openingInventoryValue Int @default(0)
  purchasesValue        Int @default(0)  // تمام‌شدهٔ خریدها + تولیدها
  closingInventoryValue Int @default(0)
  cogs                  Int @default(0)
  revenue               Int @default(0)  // فروش تأییدشده منهای مرجوعی
  grossProfit           Int @default(0)
  periodExpenses        Int @default(0)
  netProfit             Int @default(0)  // می‌تواند منفی باشد

  closedAt       DateTime?
  closedById     String?
  distributions  ProfitDistribution[]

  @@unique([organizationId, jalaliYear, quarter])
}

enum DistributionSettlement { PAID  RETAINED }

model ProfitDistribution {
  id               String @id @default(uuid())
  periodId         String
  stakeholderId    String
  weightedCapital  Int    // مبنای محاسبه — ذخیره می‌شود تا عدد قابل توضیح باشد
  managementAmount Int    @default(0)
  capitalAmount    Int    @default(0)
  total            Int
  settlement       DistributionSettlement @default(RETAINED)

  @@unique([periodId, stakeholderId])
}
```

---

## ۴. فرمول‌ها

### ۴-۱. قیمت تمام‌شدهٔ کالای خریداری‌شده

```
landedUnitCost = ( netAmount + allocatedExpense ) ÷ qty
```

### ۴-۲. قیمت تمام‌شدهٔ کالای تولیدی/بسته‌بندی‌شده

```
outputUnitCost = ( Σ (qty ورودی × تمام‌شدهٔ ورودی) + conversionCost ) ÷ outputQty
```

### ۴-۳. بهای تمام‌شدهٔ کالای فروش‌رفته — **میانگین موزون دوره‌ای**

```
COGS دوره = ارزش موجودی اول دوره
          + تمام‌شدهٔ خریدهای دوره
          + تمام‌شدهٔ تولیدهای دوره
          − ارزش موجودی پایان دوره
```

**چرا دوره‌ای و نه لحظه‌ای (FIFO یا میانگین متحرک):** فاکتور حمل و گمرک همیشه **بعد** از
ورود کالا می‌رسد. با میانگین متحرک، کالایی که پیش از رسیدن فاکتور حمل فروخته شده با
تمام‌شدهٔ ناقص ثبت می‌شود و باید بازنویسی شود. با روش دوره‌ای، هر هزینه‌ای که تا پایان
فصل برسد پیش از محاسبهٔ میانگین وارد شده و مسئله اصلاً پیش نمی‌آید.

> ⚠️ **دو عدد سود خواهیم داشت و باید صریح از هم تفکیک شوند** — این را در UI هم باید نوشت:
>
> | عدد | مبنا | جایگاه |
> |---|---|---|
> | «سود ناخالص لحظه‌ای» | `InvoiceItem.purchaseUnitCost` (آخرین قیمت خرید) | صفحهٔ فروش و داشبورد فاز ۹ — **تقریبی**، رفتار امروز |
> | «سود دوره» | میانگین موزون دوره‌ای با تمام‌شدهٔ کامل | بستن دوره — **مبنای تقسیم سود، منبع حقیقت** |
>
> این دو **عمداً** با هم فرق دارند و نباید یکی‌شان حذف شود: اولی سر صندوق در لحظه لازم
> است، دومی تا پایان فصل اصلاً قابل محاسبه نیست.

### ۴-۴. سرمایهٔ موزون‌زمانی

```
برای هر ذی‌نفع، در طول دوره:
   مانده را از روی CapitalMove‌ها بازسازی کن
   وزن = Σ ( مانده در هر بازه × تعداد روزهای آن بازه )
```

### ۴-۵. تقسیم سود دوره

```
سود خالص = درآمد − COGS − هزینه‌های دوره

اگر سود خالص > ۰:
   سهم مدیریت هر شریک = سود خالص × managementSharePercent ÷ ۱۰۰
   استخر سرمایه       = سود خالص × capitalSharePercent ÷ ۱۰۰
   سهم سرمایهٔ هر نفر  = استخر سرمایه × وزن او ÷ Σ وزن‌ها

اگر سود خالص < ۰  (و lossBearing = CAPITAL_ONLY):
   سهم مدیریت = ۰ برای همه
   کل زیان به نسبت وزن سرمایه تقسیم و به‌صورت CapitalMove منفی (LOSS_ABSORBED) ثبت می‌شود
```

**جبران زیان انباشته:** اگر مانده سرمایهٔ یک ذی‌نفع به‌خاطر زیان منفی شده باشد، سهم سود
دورهٔ بعدِ او **اول این کسری را پر می‌کند** و فقط مازادش قابل پرداخت است. بدون این
قاعده، کسی که یک فصل زیان دیده در فصل بعد مثل بقیه سود می‌گیرد و زیانش هرگز جبران
نمی‌شود.

---

## ۵. جریان‌های کاری

### ۵-۱. خرید نقدی

```
۱. ثبت فاکتور خرید (تأمین‌کننده، تاریخ، اقلام) → DRAFT
۲. تأیید → CONFIRMED  ⟹  StockMove ورودی برای هر قلم
۳. ثبت PaymentOut. اگر paidByStakeholderId پر باشد ⟹ CapitalMove از نوع CONTRIBUTION
```

### ۵-۲. خرید اعتباری

```
۱. ثبت فاکتور با paymentTerm=CREDIT و dueDate
۲. تأیید ⟹ StockMove ورودی  +  دو CapitalMove از نوع CREDIT_OPEN
             (نصف مبلغ برای هر شریک، تاریخ = invoiceDate)
۳. هر پرداخت شرکت ⟹ PaymentOut (paidByStakeholderId = null)
                    +  دو CapitalMove از نوع CREDIT_CLOSE با مبلغ منفی
                       (نصف مبلغ پرداختی برای هر شریک، تاریخ = paidAt)
```

### ۵-۳. هزینهٔ جانبی

```
۱. ثبت ExpenseDoc با دستهٔ هزینه
۲. اگر دسته PRODUCT_COST باشد: انتخاب فاکتور(های) خرید هدف
۳. سرشکن خودکار به نسبت netAmount ⟹ ExpenseAllocation + به‌روزرسانی landedUnitCost
۴. اگر PERIOD_COST باشد: هیچ سرشکنی — فقط در بستن دوره جمع می‌شود
```

### ۵-۴. بستن دوره (فصلی)

```
۱. بررسی: هیچ فاکتور خرید یا تولید DRAFT در دوره نمانده باشد
۲. شمارش/ارزش‌گذاری موجودی پایان دوره
۳. محاسبهٔ COGS و سود خالص (بند ۴)
۴. محاسبهٔ وزن سرمایهٔ هر ذی‌نفع (بند ۴-۴)
۵. تولید ProfitDistribution برای هر ذی‌نفع
۶. سعید تعیین می‌کند هر سهم PAID است یا RETAINED
      RETAINED ⟹ CapitalMove از نوع PROFIT_RETAINED در تاریخ endDate
      PAID     ⟹ PaymentOut + CapitalMove از نوع PROFIT_PAID
۷. status = CLOSED — بعد از این، اعداد اسنپ‌شات دیگر بازمحاسبه نمی‌شوند
```

**گزارش ماهانه** همین محاسبه را روی بازهٔ یک ماه اجرا می‌کند ولی **هیچ‌چیز ثبت
نمی‌کند** — نه دوره می‌بندد، نه `CapitalMove` می‌سازد. فقط خواندنی.

---

## ۶. تله‌ها

**۱. پرداخت سرمایه‌گذار = پرداخت + آورده، و باید اتمیک باشد.**
وقتی سرمایه‌گذار مستقیم به تأمین‌کننده پول می‌دهد، دو اتفاق می‌افتد: بدهی فاکتور کم
می‌شود و آوردهٔ او زیاد. اگر این دو در یک تراکنش نباشند، یک روز یکی ثبت می‌شود و
دیگری نه، و از آن به بعد سود همه غلط است. **در یک `$transaction`.**

**۲. تسویهٔ اعتباری آورده را قطع می‌کند — این را فراموش نکن.**
اگر `CREDIT_CLOSE` ثبت نشود، دو شریک تا ابد برای پولی که هرگز نگذاشته‌اند سهم سرمایه
می‌گیرند. این پرمخاطره‌ترین باگ خاموش این فاز است چون هیچ خطایی نمی‌دهد، فقط اعداد
آرام‌آرام به نفع شرکا منحرف می‌شوند.

**۳. گرد کردن باید مانده‌دار باشد، نه ساده.**
نصف کردن مبلغ فرد، سرشکن به نسبت، و تقسیم سود — هر سه تقسیم‌اند و در تومان `Int`
باقی‌مانده می‌گذارند. قاعدهٔ ثابت: **باقی‌مانده به بزرگ‌ترین سهم** تا `Σ` دقیقاً برابر
مبلغ اصلی شود. اگر این رعایت نشود، جمع سهم‌ها با سود کل نمی‌خواند و کسی به سامانه
اعتماد نمی‌کند.

**۴. نامتقارنی سود و زیان — سعید بداند چه چیزی را تأیید کرده.**
با تصمیم ۸، سرمایه در سود ۴۰٪ می‌گیرد ولی در زیان ۱۰۰٪ می‌دهد. این ساختار **رایج و
قابل‌دفاع** است (سهم ۶۰٪ عملاً «حق‌الزحمهٔ عملکرد» است و در زیان حق‌الزحمه‌ای وجود
ندارد)، ولی سرمایه‌گذار ممکن است به آن اعتراض کند. `lossBearing` به همین دلیل
قابل‌تنظیم گذاشته شد: اگر روزی توافق عوض شد، `SAME_AS_PROFIT` زیان را با همان نسبت
۳۰/۳۰/۴۰ تقسیم می‌کند.

**۵. تاریخ رویداد ≠ تاریخ ثبت.**
`CapitalMove.occurredAt` مبنای وزن زمانی است. اگر اپراتور آورده‌ای را با ده روز تأخیر
ثبت کند و کد از `createdAt` استفاده کند، وزن آن ده روز از دست می‌رود. همه‌جا
`occurredAt`.

**۶. تقویم جلالی.**
فصل یعنی فصل جلالی (فروردین–خرداد، تیر–شهریور، مهر–آذر، دی–اسفند)، نه سه‌ماههٔ میلادی.
`@atlas/persian-date` در مونوریپو هست — از آن استفاده شود، محاسبهٔ دستی ممنوع.

**۷. تلهٔ هم‌زمانی شمارهٔ فاکتور — بار چهارم.**
`PurchaseInvoice.number` هم مثل `Invoice.number` و SKU و سقف شرکت پشتیبان با «بیشینه
+ ۱» زیر بار هم‌زمان می‌شکند. الگوی تثبیت‌شده: `pg_advisory_xact_lock` — نمونهٔ آماده در
`apps/bazaar/app/api/invoices/route.ts`.

**۸. دادهٔ مالی، دسترسی نقشی.**
سرمایه، آورده و سود فقط `ADMIN`/`SUPER_ADMIN`. اپراتور صندوق نباید ببیند چه کسی چقدر
آورده و چقدر سود گرفته.

---

## ۷. فازبندی اجرا

| گام | محتوا | وابستگی |
|---|---|---|
| **۰** | فاز ۱۳ — چندمستأجری واقعی | 🔴 پیش‌نیاز مطلق |
| **۱** | فاکتور خرید + `PaymentOut` + اتصال به `StockMove` | — |
| **۲** | هزینه‌ها + سرشکن + `landedUnitCost` | گام ۱ |
| **۳** | فرآوری/بسته‌بندی (`Recipe`, `ProductionOrder`) | گام ۲ |
| **۴** | ذی‌نفعان + دفتر سرمایه (`CapitalMove`) | گام ۱ |
| **۵** | دوره، بستن دوره، تقسیم سود، گزارش ماهانه | گام‌های ۲،۳،۴ |

گام ۱ تنها چیزی است که برای **شروع ورود دادهٔ واقعی آوین** لازم است. بقیه می‌توانند
روی دادهٔ همان گام بعداً محاسبه شوند — به شرطی که از همان اول `paymentTerm` و
`paidByStakeholderId` درست ثبت شوند، چون بازسازی گذشتهٔ آن‌ها از روی حافظه ممکن نیست.

---

## ۸. نکات باز

۱. **پرداخت یا انباشت سود؟** طراحی هر دو را پشتیبانی می‌کند و انتخاب سر هر دوره است.
   ولی اگر رویهٔ ثابتی وجود دارد، بهتر است پیش‌فرضش تعیین شود.
۲. **اندوختهٔ احتیاطی.** آیا پیش از تقسیم، درصدی از سود در شرکت نگه داشته می‌شود؟
   اگر بله، یک فیلد `reservePercent` روی `ProfitShareSetting` کافی است.
۳. **ارزش‌گذاری موجودی پایان دوره** — از `StockMove` مقدارش درمی‌آید، ولی آیا شمارش
   فیزیکی هم انجام می‌شود؟ اگر بله، اختلاف شمارش باید پیش از بستن دوره به‌صورت
   `ADJUSTMENT` ثبت شود وگرنه در COGS پنهان می‌شود.
۴. **مسیر ارتقا به unitization.** اگر ورود و خروج سرمایه‌گذارها زیاد شد، مدل استاندارد
   قوی‌تر «واحد سرمایه‌گذاری با NAV» است (مثل صندوق). لازمه‌اش ارزش‌گذاری موجودی سر هر
   آورده است که امروز سنگین است. سرمایهٔ موزون‌زمانی فعلی مسیر مهاجرت به آن را نمی‌بندد.
