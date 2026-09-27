# PACK — bazaar / فاز ۲۴: سامانهٔ جامع حسابداری — **گام ۱**

> 🔴 **این pack گام ۱ است (کارت ۱ تا ۱۱، تصمیم‌های ت۱ تا ت۱۲).** pack گام ۲ (سند حسابداری، کارت ۱۲ تا ۲۰، تصمیم‌های ت۱۶ تا ت۳۰) فایل جداگانه‌ای است: **[`STEP-2-PACK.md`](./STEP-2-PACK.md)**. بخش «محیط اجرا» همین فایل برای هر دو گام معتبر است و در گام ۲ تکرار نشده — ⚠️ به‌جز بلوک SQL پاک‌سازی بند ۵ که **اجرا نمی‌شود**.

> spec: [`docs/bazaar/features/accounting-suite.md`](../../features/accounting-suite.md) — بخش ۹ ردیف ۱ (دامنهٔ این pack) · بخش ۲-۱ · بخش ۲-۱۰ · بخش ۲-۱۲ · بخش ۴ · بخش ۱۰ (سیزده تله)
> منبع میدانی: [`docs/core/research/accounting/vendors/shaygan.md`](../../../core/research/accounting/vendors/shaygan.md) بخش ۳-۱ و ۵-۱ و ۵-۹
> وضعیت فاز: **فقط در [`docs/bazaar/ROADMAP.md`](../../ROADMAP.md)** ردیف فاز ۲۴ به‌روز می‌شود. وضعیت **کارت** فقط در جدول مالکیت همین فایل.
> **مرجع کپی این فاز: خودِ `apps/bazaar`.** دفتر پختگی (`./scripts/ops/ledger.sh best`) برای `accounting-ledger` **هیچ ردیفی ندارد** — یعنی هیچ اپی این ماژول را ندارد و این pack واقعاً greenfield است؛ نه از روی حافظه، از روی دفتر. بقیهٔ ماژول‌های لمس‌شده همه در خود bazaar بالاترین لایه را دارند: `orgs-tenancy` L2 · `settings` L2 · `users-permissions` L2 · `reports-export` L3. **`entitlements` در هسته است (`packages/core/entitlements`, `commit:d9b5a62b`) — کپی نمی‌شود، مصرف می‌شود.**
> نوشتهٔ نشست **`BZR-M1`** («مدیر — bazaar / فاز ۲۴»)، ۱۴۰۵/۰۷/۰۴.
> **تحویل:** `BZR-M1` در ۳۳۷k تحویل داد → [`HANDOFF.md`](./HANDOFF.md). کارت ۱/۲/۳ ✅، کارت ۴/۵/۶ باقی. نشست جاری: `BZR-M2`.
> **این اولین task pack تاریخ bazaar است** — پیش از این `docs/bazaar/tasks/` وجود نداشت. قالب از [`docs/core/ops/IMPLEMENTATION_MANAGEMENT.md`](../../../core/ops/IMPLEMENTATION_MANAGEMENT.md) §۴ و نمونهٔ زندهٔ [`docs/smart-org/tasks/phase-0/PACK.md`](../../../smart-org/tasks/phase-0/PACK.md) آمده. (⚠️ `docs/vakil-yar/tasks/` و `docs/etebar/tasks/` وجود ندارند — اگر جایی به آن‌ها ارجاع دیدید، مرجع همان smart-org است.)

**پنج قاعده که در پرامپت واگذاری هر کارت تکرار می‌شود:**

1. **هرگز `git add -A` یا `git add .`.** همیشه مسیر صریح، و قبل از هر کامیت `git status`. در ریشهٔ مخزن پوشه‌های untracked مال نشست‌های دیگر هست (`apps/ai-print/types/`، `docs/shaback/`، `docs/core/architecture/`، `scripts/migration/`، `docs/core/integrations/zohal/api-1.*`). کامیت روی **`main`** — checkout مشترک است، برنچ فیچر نزنید.
2. **فقط مالک مسیرهای کارت خودت هستی.** اگر به تغییری بیرون از مالکیتت نیاز داشتی، خودت ادیت نکن — به مالکش پیام بده (`SendMessage`) و تا جواب می‌آید روی بقیهٔ کارت کار کن.
3. **هیچ دستور `prisma` خامی داخل `apps/bazaar` اجرا نمی‌شود.** هر کار اسکیما از `packages/core/database` و طبق [`docs/core/DATABASE_MIGRATIONS.md`](../../../core/DATABASE_MIGRATIONS.md) می‌گذرد. `prisma db push` روی `bazaar_db` **ممنوع** — migration فایل نمی‌سازد و پروداکشن on-prem تعاونی/آوین از همان زنجیرهٔ migration بالا می‌آید.
4. **دادهٔ نمونه وارد دیتابیس نمی‌شود** (تلهٔ ۶ + بخش ۸ سند). کدینگ پیش‌فرض دادهٔ نمونه **نیست** — دادهٔ واقعیِ خودِ سازمان است که با یک اقدام صریح کاربر ساخته می‌شود. فرقش را در بند «مهم» هر کارت بخوان.
5. **اگر مرجعی که نام برده‌ام با هدف کارت نمی‌خواند، مرجع بهتر را انتخاب کن و در گزارش نهایی صریح دلیلش را بنویس.** و اگر می‌توانی پیاده‌سازی را **محکم‌تر از کارت** دربیاوری، این کار مطلوب است — انحراف موجه و گزارش‌شده. انحراف بی‌گزارش نه.

---

## جدول مالکیت

| کارت | مسیرها (انحصاری) | agent | موج | وضعیت | کامیت |
|---|---|---|---|---|---|
| ۱ | `packages/core/database/prisma/bazaar/schema.prisma` · `packages/core/database/prisma/bazaar/migrations/<ts>_accounting_books_and_chart/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱ | ✅ | `d1743231` |
| ۲ | `apps/bazaar/lib/accounting/**` (شامل تست‌های vitest) + `packages/core/persian-text/**` (انحراف تأییدشده) | `impl-build` | ۲ | ✅ | `34fb8a18` |
| ۳ | `apps/bazaar/config/menu.ts` · `apps/bazaar/components/layouts/layout-14/components/sidebar-primary-menu.tsx` · `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/(protected)/settings/**` · `apps/bazaar/app/api/settings/route.ts` | `impl-feature` | ۲ | ✅ | `a56d573e` |
| ۴ | `apps/bazaar/app/api/book-sets/**` · `apps/bazaar/app/(protected)/accounting/books/**` · `apps/bazaar/components/layouts/layout-14/components/book-switcher.tsx` · `apps/bazaar/components/layouts/layout-14/components/header-toolbar.tsx` · بخش «دفتر فعال» در `apps/bazaar/lib/api-helpers.ts` | `impl-build` | ۳ | ✅ | `b7eec0d1` |
| ۵ | `apps/bazaar/app/(protected)/accounting/chart-of-accounts/**` · `apps/bazaar/app/api/accounts/**` · `apps/bazaar/app/api/subsidiary-types/**` | `impl-feature` | ۳ | ✅ | `c8a90024` |
| ۶ | `apps/bazaar/app/(protected)/accounting/fiscal-year/**` · `apps/bazaar/app/api/fiscal-years/**` | `impl-feature` | ۴ | ✅ | `543a0403` |
| ۷ | `apps/bazaar/components/layouts/layout-14/components/book-switcher.tsx` (invalidate کلید سوییچر) | `impl-chore` | ۴ | ✅ | `fac5bd0d` |
| ۸ | `packages/core/database/prisma/bazaar/seed-dev-users.ts` · `docs/bazaar/DEV_LOGINS.md` | `impl-feature` | ۵ | ✅ | `588562ea` |
| ۹ | — (بازبینی؛ هیچ فایلی ادیت نمی‌شود) | `impl-verify` | ۶ | 🔄 `BZR-M4` | — |
| ۱۰ | — (ریشه‌یابی ایستا؛ هیچ فایلی ادیت نمی‌شود) | `impl-verify` | ۶ | ✅ حکم `REAL` | — |
| ۱۱ | `packages/core/persian-date/src/jalali-date-picker.tsx` | `impl-chore` | ۷ | ✅ | `1abb60ae` |

**موج‌ها — چه چیزی موازی است و چه چیزی نیست.** کارت‌های هم‌موج مسیر مشترک ندارند و در یک نوبت موازی واگذار می‌شوند:

| موج | کارت‌های موازی | چرا موج بعد باید صبر کند |
|---|---|---|
| **۱** | ۱ | هر پنج کارت دیگر به کلاینت تولیدشدهٔ Prisma نیاز دارند. کارت ۳ به ستون `featureAccounting` روی `Organization` که همین کارت می‌سازدش |
| **۲** | ۲ · ۳ | کارت ۲ به enum‌های `AccountLevel`/`AccountNature` کلاینت نیاز دارد؛ کارت ۳ به ستون `featureAccounting` |
| **۳** | ۴ · ۵ | کارت ۴ به تایپ `StoreSettings` کارت ۳ (تا سوییچر فقط وقتی ماژول روشن است رندر شود)؛ کارت ۵ به توابع خالص کارت ۲ |
| **۴** | ۶ | `FiscalYear` به `BookSet` وصل است و کارت ۶ به `requireBookSetId()` کارت ۴ نیاز دارد — دورهٔ مالی بی‌دفتر معنا ندارد |

**⚠️ تنها فایلی که دو کارت به آن نزدیک می‌شوند:** `apps/bazaar/lib/api-helpers.ts`. کارت ۴ **فقط** یک بخش تازه به آن اضافه می‌کند (کوکی دفتر فعال + `getBookSetFilter`/`requireBookSetId`) و هیچ خط موجودی را عوض نمی‌کند. هیچ کارت دیگری این فایل را ادیت نمی‌کند؛ کارت ۵ و ۶ فقط از آن import می‌کنند.

---

## تصمیم‌های این pack — که کارگر نباید از نو دربیاورد

این بخش گران‌ترین قسمت این فایل است. هر بند یک سؤال است که یک کارگر ناچار بود وسط کار از خودش بپرسد و احتمالاً غلط جواب بدهد.

**ت۱. `Account` ستون `bookSetId` **ندارد**.** بخش ۲-۱۰ بند ۲ سند صریح است: «کدینگ، کالا، طرف‌حساب و مرکز هزینه مشترک می‌مانند. دفتر فقط رویدادهای مالی را جدا می‌کند، نه دادهٔ پایه را — وگرنه تبدیل بین دفترها بی‌معنا می‌شود.» بُعد دفتر روی `FiscalYear` و (در گام ۲) `JournalEntry`/`JournalLine` می‌نشیند، نه روی درخت حساب. اضافه کردن `bookSetId` به `Account` ابزار تبدیل گام ۷ را از روز اول بی‌معنا می‌کند. **این یک ساده‌سازی نیست، خودِ طراحی است.**

**ت۲. رسمی/غیررسمی یک `Boolean` روی `BookSet` است، نه یک enum دو‌مقداری و نه دو ردیف ثابت.** تصمیم تثبیت‌شدهٔ سعید: «تعداد دفتر محدود به دو نشود — پویا باشد». `enum BookSetKind { OFFICIAL, UNOFFICIAL }` همان محدودیت دو‌تایی است که رد شده، فقط با لباس دیگر. پس: `name` آزاد + `isOfficial Boolean` + `code` یکتا در سازمان. سازمان می‌تواند سه دفتر غیررسمی برای سطح‌بندی داخلی داشته باشد.

**ت۳. دفتر فعال از **سشن/کوکی** می‌آید، هرگز از بدنهٔ درخواست** (بخش ۲-۱۰ بند ۴ = همان قاعدهٔ مرز تنانت). مکانیزم عیناً همان چیزی است که فاز ۱۳ برای سوییچ سازمان ساخت و امروز کار می‌کند: کوکی `httpOnly` که **هر بار** در برابر دیتابیس اعتبارسنجی می‌شود. ولی **یک تفاوت عمدی با سوییچ سازمان**: سوییچ سازمان فقط برای `SUPER_ADMIN` است؛ **سوییچ دفتر برای `ADMIN` هم هست** — حسابدار همان کاربری است که بین دفاتر جابه‌جا می‌شود. و ⚠️ سند صریح گفته رابط کاربری باید **همیشه و بدون ابهام** نشان دهد کاربر در کدام دفتر ایستاده؛ «خطای سند را در دفتر اشتباه زدم گران‌ترین خطای این ماژول است». پس سوییچر در **هدر** است، همیشه پیدا، نه یک کشوی داخل صفحهٔ تنظیمات.

**ت۴. کد حساب در دیتابیس با **ارقام لاتین** ذخیره می‌شود و با ارقام فارسی **نمایش** داده می‌شود.** دادهٔ نمونهٔ امروز (`lib/sample-data/index.ts`) کدها را با ارقام فارسی دارد (`'۱۱۰۱'`) و برای یک جدول دمو درست بود — ولی برای دادهٔ واقعی فاجعه است: مرتب‌سازی، `startsWith` برای استنتاج والد، یکتایی، و تطبیق با سامانهٔ مؤدیان همه روی ارقام لاتین کار می‌کنند. ورودی کاربر (که با کیبورد فارسی تایپ می‌شود) در مرز API نرمال می‌شود. **`normalizeBarcode` از `@atlas/persian-text` را همین‌طوری مصرف نکن** — آن `-` را حذف می‌کند و کد تفصیلی `1101-0001` را خراب می‌کند؛ بند «مهم» کارت ۲ راه درست را می‌گوید.

**ت۵. چهار سطح **نام‌دار و ثابت** است، عمق پویا نیست** (بخش ۲-۱ — «عمق کاملاً پویا هم بررسی و رد شد»). پس `level` یک enum چهارمقداری است و از `parentId` **مشتق‌شدنی** است، ولی به‌صورت صریح هم ذخیره می‌شود تا هر گزارش قانونی («تراز در سطح کل») یک `WHERE level = 'KOL'` باشد نه یک پیمایش درخت. آنچه نامحدود است **تفصیلی شناور** است، نه عمق.

**ت۶. تفصیلی شناور در گام ۱ **اسکیما و اتصال** می‌گیرد، نه CRUD کامل** — CRUD و پرکردنش از مشتری/تأمین‌کننده کار گام ۵ است (بخش ۹ ردیف ۵). تلهٔ ۱ هزینه‌اش **در سطح اسکیما و ردیف سند** است، نه در سطح صفحه؛ پس آنچه حتماً امروز باید باشد: سه جدول (`SubsidiaryType`, `SubsidiaryAccount`, `AccountSubsidiaryBinding`) + فرم معین که بگوید «این معین کدام ابعاد تفصیلی را می‌پذیرد». بدون این، گام ۵ یعنی بازنویسی هر سند ثبت‌شده.

**ت۷. گیت ماژول = `feature: 'accounting'` روی آیتم منو + `featureAccounting` روی `Organization`** — عیناً الگوی `featureSponsor`/`featureExhibition`/`featureCapital` که فاز ۱۵ و ۱۷ تثبیت کردند (`sidebar-primary-menu.tsx` خطوط ۳۹–۴۱). این همان تلهٔ ۷ است: **`if (plan === ...)` هیچ‌جا نوشته نمی‌شود.** و پیش‌فرض عمداً `false` است تا سه نصب موجود (تعاونی، لوازم‌التحریر نمونه، آوین) یک‌شبه یک ماژول خالی نبینند. `@atlas/entitlements` (in-core) موتور طرح فروشی است؛ **گام ۱ به آن نیازی ندارد** — ولی اگر بعداً در همین فاز گیت مبتنی بر طرح لازم شد، آن پکیج مصرف می‌شود و ماتریس دستی نوشته نمی‌شود.

**ت۸. `Account.systemKey` از روز اول هست.** گام ۴ (`PostingRule`) باید بتواند «حساب درآمد فروش» را پیدا کند بدون اینکه کد `۵۱۰۱` را در کد برنامه hardcode کند — چون حسابدار مجاز است کد و نام را عوض کند. یک `systemKey String?` یکتا در سازمان (`SALES_REVENUE`, `CASH`, `BANK`, `AR_CUSTOMERS`, `AP_SUPPLIERS`, `INVENTORY`, `VAT_PAYABLE`, `COGS`, `RETAINED_EARNINGS`, …) که مولد کدینگ پیش‌فرض پرش می‌کند. نبودش در گام ۱ یعنی گام ۴ یا کد را hardcode می‌کند یا یک migration تازه می‌خواهد — و قاعدهٔ ۴ بخش ۴ سند («ماژول عملیاتی هرگز مستقیم `JournalLine` نمی‌سازد») بدون این عملاً اجرا نمی‌شود.

**ت۹. `sampleChartOfAccounts` در `lib/sample-data/index.ts` **حذف نمی‌شود**.** صفحهٔ سرفصل‌ها واقعی می‌شود و دیگر از آن استفاده نمی‌کند، ولی `buildLedger()` (خط ۲۳۴) آن را می‌خواند و `/accounting/ledgers` و `/accounting/trial-balance` — که هنوز «به‌زودی»اند — از `buildLedger` ساخته می‌شوند. حذفش یعنی شکستن دو صفحهٔ دمو. **هیچ کارتی در این pack مالک `lib/sample-data/index.ts` نیست.**

**ت۱۰. برگشت‌پذیری بستن دوره (تلهٔ ۱۲) در گام ۱ **طراحی نمی‌شود**، ولی جا برایش خالی می‌ماند.** `FiscalYear.status` و `closedAt` در اسکیمای امروز می‌آیند چون ارزان‌اند، ولی ⚠️ **بستن برگشت‌پذیر یک تاریخچه است نه یک فلگ** — گام ۸ آن را طراحی می‌کند. هیچ کارتی در این pack منطق بستن نمی‌نویسد. صفحهٔ `/accounting/fiscal-year` در کارت ۶ فقط **تعریف و افتتاح** دوره است.

**ت۱۱. برچسب سه نسخهٔ کدینگ از سند می‌آید: `فروشگاهی` · `بازرگانی` · `تولیدی`** (بخش ۲-۱). عنوان فاز و بحث شفاهی «مغازه / شرکت / تولیدی» می‌گوید — همان سه سگمنت‌اند با نام محاوره‌ای. در کد و UI برچسب سند استفاده می‌شود، و enum لاتین `RETAIL` / `TRADING` / `MANUFACTURING`.

**ت۱۲. عرض کد حساب یک **پارامتر نسخهٔ کدینگ** است، نه یک قاعدهٔ ثابت — و چهار نسخه داریم نه سه.** (افزودهٔ ۱۴۰۵/۰۷/۰۴، بعد از رسیدن خروجی یک نصب واقعی **تدبیر**: [`docs/core/research/accounting/vendors/tadbir.md`](../../../core/research/accounting/vendors/tadbir.md).)

سند فاز (بخش ۲-۱) عرض کد را ۱/۲/۴ نوشته — برگرفته از هلو/شایگان، یعنی کدینگ کسب‌وکار کوچک. کدینگ واقعی تدبیر **۲/۴/۶** است و همان «حساب‌های نمونهٔ سازمان حسابرسی» است. **هر دو در بازار ایران واقعی‌اند و هیچ‌کدام غلط نیست.** پس:

- `buildDefaultChart(variant)` کنار ردیف‌ها یک **`levelWidths`** هم برمی‌گرداند (مثلاً `[1,2,4]` یا `[2,4,6]`)، و `inferLevelFromCode` / `parentCodeOf` / `validateAccountCode` **آن را به‌عنوان ورودی می‌گیرند**، نه از عدد ثابت در کد.
- نسخهٔ چهارم اضافه می‌شود: **«استاندارد ایران (سازمان حسابرسی)»** با عرض ۲/۴/۶ و دادهٔ آمادهٔ [`docs/core/research/accounting/data/tadbir-chart-of-accounts.tsv`](../../../core/research/accounting/data/tadbir-chart-of-accounts.tsv) — ۳۶۴ ردیف (۱۰ گروه / ۴۴ کل / ۳۱۰ معین)، ساختارش راستی‌آزمایی شده: صفر یتیم، صفر گره بی‌فرزند، عرض هر سطح تک‌مقداری.
- **این تصمیم با «۴ سطح ثابت نام‌دار» تعارضی ندارد** (ت۵ و بخش ۲-۱). آنچه پارامتر می‌شود **عرض رقم** است، نه تعداد یا نام سطوح. عمق همچنان چهار است و همچنان پویا نیست.
- `Organization.chartVariant` به همین دلیل **`String?`** است نه enum (به کارت ۱ وسط کار اعلام شد) — نسخهٔ پنجم نباید migration بخواهد.

⚠️ **چیزی که این تصمیم عوض نمی‌کند:** اسکیما. `code String` و `level AccountLevel` هیچ فرضی دربارهٔ عرض ندارند و نباید داشته باشند — نه `@db.VarChar(n)` و نه CHECK. اعتبارسنجی عرض کار لایهٔ منطق است.

---

## محیط اجرا — دیوارها و فیکسچرها

از کارت ۱ درآمد و **مستقل توسط مدیر بازتولید شد**. ⚠️ بندهای ۱ و ۲ در ۱۴۰۵/۰۷/۰۵ توسط
`BZR-M2` **اصلاح شدند** — علت ریشه‌ای که اول نوشته شده بود غلط بود و نتیجهٔ عملی‌اش عوض نشد
ولی یک خطر تازه اضافه شد (بند ۱-ب). بند ۵ **تازه** است.

1. 🔴 **هیچ دستور pnpm ای که workspace را می‌شناسد داخل `atlas-bazaar-dev` کار نمی‌کند.**
   ⚠️ **تصحیح:** `pnpm --version` **کار می‌کند** (۱۱.۵.۰) — چون به workspace کاری ندارد.
   نسخهٔ قبلی این بند می‌گفت «حتی `pnpm --version`» و غلط بود؛ اگر با آن تست نتیجه گرفتی
   که دیوار برداشته شده، اشتباه می‌کنی. چیزی که می‌شکند `pnpm exec` و `pnpm --filter` است:
   هر دو وارد `runDepsStatusCheck` می‌شوند و یک `pnpm install` می‌زنند.

   **علت ریشه‌ای** (اندازه‌گیری‌شده، نه حدس): `node_modules/.modules.yaml` وضعیت نصبِ
   **هاست** را دارد (`registries.default = http://localhost:8081/...`,
   `storeDir = /home/saeed/.local/share/pnpm/store/v11`) ولی داخل کانتینر `/app/.npmrc`
   رجیستری را `http://host.docker.internal:8081/...` می‌دهد و آن store وجود ندارد. pnpm
   این را «modules dir نامعتبر» می‌بیند و می‌خواهد `node_modules` را **پاک و بازسازی** کند.
   `[EACCES] open '/app/_tmp_...'` فقط لایهٔ بیرونی این ماجرا بود، نه خودش.

   **راه‌حل — باینری Prisma را مستقیم صدا بزن:**
   ```bash
   docker exec atlas-bazaar-dev bash -c "cd /app/packages/core/database && \
     /app/node_modules/.bin/prisma <cmd> --config prisma.config.bazaar.ts"
   ```
   هر اسکریپت `db:*:bazaar` دقیقاً همین است، پس ترجمه مکانیکی است. `migrate status`
   با این روش سالم جواب می‌دهد (**۳۱ migration، up to date** — راستی‌آزمایی ۱۴۰۵/۰۷/۰۵).

   **۱-ب. 🔴 `/app` داخل کانتینر عمداً `root`-owned است — chown ــَش نکن.**
   این را تست کردند: با `chown 1000:1000 /app` خطا از `EACCES` عوض می‌شود به
   `[ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY]` — یعنی زیر آن EACCES، pnpm واقعاً داشت
   `node_modules` **مشترکِ کل مونوریپو روی هاست** را حذف می‌کرد و تنها چیزی که جلویش را
   گرفت نبودِ TTY بود. در سرویس‌هایی که `CI: "true"` دارند آن گارد TTY هم نیست. پس
   root-owned بودن `/app` یک نقص نیست، **تنها محافظ** است.
   → [`docs/core/docker/DOCKER_ROOT_CONTAINER_ISOLATION.md`](../../../core/docker/DOCKER_ROOT_CONTAINER_ISOLATION.md)

2. **`pnpm` روی هاست هم از این شل به رجیستری نمی‌رسد:** `GET http://host.docker.internal:8081/repository/npm/pnpm: fetch failed`.
   **علتش پیدا شد:** `~/.npmrc` خودِ کاربر رجیستری **کانتینری** را دارد و باید
   `localhost:8081` باشد. بیرون از مخزن و مال سعید است، پس دست‌نخورده ماند. نتیجهٔ عملی
   عوض نمی‌شود: `db:generate:bazaar` روی هاست نمی‌گیرد و generate باید **داخل کانتینر با
   باینری مستقیم** انجام شود.

3. ✅ **خبر خوب که راستی‌آزمایی شد:** `/app/node_modules` در `atlas-bazaar-dev` یک **bind mount** به `node_modules/` هاست است، نه named volume ایزوله (برخلاف مورد `ai-print`). یعنی کلاینت Prisma تولیدشده داخل کانتینر واقعاً روی هاست می‌نشیند و کارت بعدی می‌بیندش. **دوباره generate لازم نیست** مگر اسکیما عوض شود.

4. **ورود dev — بند ۵ را بخوان، این بند تاریخی است.** رمز کاربرهای seed **پایدار نیست**:
   `seed.ts` رمز را از یک متغیر موقت می‌سازد و `seed-prod.js` رمز تصادفی تولید می‌کند، پس
   `Test1234!` که در [`features/multi-tenant-and-org-switch.md`](../../features/multi-tenant-and-org-switch.md) خط ۱۰۷ آمده
   **لاگ یک تست گذشته است، نه یک قرارداد**. **ریست‌کردن رمز یک حساب seed روی localhost
   مجاز است**، ولی: فقط حساب seed، فقط localhost، و **در گزارش به‌عنوان تغییر حالت بیرون
   مالکیت بنویسش**. هرگز رمز را در هیچ فایل مخزن ننویس.

5. 🆕 **فیکسچر ورود و سازمان‌ها — `BZR-M2` یک‌بار مرکزی ساخت و اثبات کرد (۱۴۰۵/۰۷/۰۵).**
   کارگر **این را دوباره کشف نمی‌کند**؛ سه نوبت در هر کارت صرفه‌جویی می‌شود.

   | چیز | مقدار |
   |---|---|
   | رمز هر چهار حساب زیر | در پرامپت واگذاری آمده — **در این فایل نوشته نمی‌شود** (بند ۴) |
   | provider ورود | `password` (نه `credentials`) و فیلدش **`identifier`** است نه `email` |
   | کوکی سشن | `next-auth.session-token` (نه `authjs.*`) |
   | `featureAccounting` | برای **هر سه** سازمان روی `true` ست شد |

   | سازمان | `organizationId` | ورود | نقش |
   |---|---|---|---|
   | لوازم‌التحریر نمونه | `80727180-0da7-48c8-bcf6-b1e34a90a013` | `admin@sample.local` | `ADMIN` |
   | آوین | `f9cd248a-92cf-4594-9d56-eda52ffe7a48` | `faezeh@aaween.local` | `ADMIN` |
   | آتیلیس | `abe11c06-8810-49a5-9d5d-c67f387e4bd3` | `op-test@bazaar.local` | `OPERATOR` |

   ⚠️ **`admin@bazaar.aatilis.ir` کار نمی‌کند — `isActive = false`.** کسی عمداً غیرفعالش
   کرده و `BZR-M2` برنگرداندش. برای تست نقش `OPERATOR` از `op-test@bazaar.local` استفاده کن.

   **اثبات ورود با `curl` (یک نوبت، بدون مرورگر):**
   ```bash
   CSRF=$(curl -s -c /tmp/c.txt http://localhost:3007/api/auth/csrf \
     | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
   curl -s -D - -b /tmp/c.txt -c /tmp/c.txt -X POST \
     http://localhost:3007/api/auth/callback/password \
     --data-urlencode "csrfToken=$CSRF" --data-urlencode "identifier=<ایمیل>" \
     --data-urlencode "password=<رمز>" --data-urlencode "redirect=false" | grep -i set-cookie
   ```
   موفق = `302` + هدر `set-cookie: next-auth.session-token=ey...`. شکست هم `302` می‌دهد
   ولی **بدون** آن کوکی — پس به کد وضعیت تنها اعتماد نکن.

   **تخصیص سازمان به کارت — برای اینکه دو کارت موازی روی هم ننویسند:**

   | کارت | سازمان(ها) | جدول‌هایی که می‌نویسد |
   |---|---|---|
   | ۴ | آوین | `BookSet` |
   | ۵ | لوازم‌التحریر نمونه (استاندارد ایران، عرض ۲/۴/۶) + آوین (تولیدی، عرض ۱/۲/۴) | `Account` · `SubsidiaryType` · `AccountSubsidiaryBinding` · `Organization.chartVariant` |
   | ۶ | آوین (در دفاتر کارت ۴) | `FiscalYear` |

   ⚠️ کارت ۴ و ۵ **هر دو در سازمان آوین** کار می‌کنند ولی **روی جدول‌های جدا**. هیچ‌کدام
   ردیف‌های دیگری را پاک نمی‌کند و هیچ‌کدام نباید از دیدن ردیف ناشناس در سازمان آوین
   نتیجه بگیرد که چیزی خراب است.

   **حالت شروع (راستی‌آزمایی‌شده ۱۴۰۵/۰۷/۰۵): `Account`, `BookSet`, `FiscalYear`,
   `SubsidiaryType` هر چهار `count = 0`.** یعنی لوح سفید.

   **برگرداندن حالت بعد از تست** (§۷ [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md) — یک `psql`، نه یک جریان کلیکی):
   ```bash
   docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d bazaar_db -c \
     'delete from "AccountSubsidiaryBinding"; delete from "SubsidiaryAccount";
      delete from "SubsidiaryType"; delete from "Account";
      delete from "FiscalYear"; delete from "BookSet";
      update "Organization" set "chartVariant" = null;'
   ```
   🔴 **متوقف — تصمیم سعید ۱۴۰۵/۰۷/۰۷: این SQL اجرا نمی‌شود.** «فعلاً هیچ — داده بماند.»
   گام ۱ تمام شد و باز هم اجرا **نشد**، چون گام ۲ به همین درخت حساب و دورهٔ مالی واقعی
   نیاز دارد و سه سازمان موجود تنوع لازم را می‌دهند (صفر دفتر · چنددفتری · ۳۶۴ سرفصل +
   شاهد ت۱۲). **هیچ کارگری و هیچ مدیری این بلوک را اجرا نکند.** اگر کارتی به لوح سفید
   نیاز دارد، سازمان تازه بسازد.
   (متن بالا برای وقتی نگه داشته شد که روزی سعید تصمیم را عوض کند — دستور درست همان است.)

---

## کارت ۱ — اسکیما و migration: `BookSet`، `FiscalYear`، `Account`، تفصیلی شناور

**agent:** `impl-build` · **موج ۱**

**مالکیت:**
- `packages/core/database/prisma/bazaar/schema.prisma`
- `packages/core/database/prisma/bazaar/migrations/<timestamp>_accounting_books_and_chart/migration.sql`
- `apps/bazaar/prisma/schema.prisma` (کپی برای Prisma Studio — باید **بایت‌به‌بایت** با بالا یکی بماند)

**مالک نیست:** هیچ چیز در `apps/bazaar` به‌جز `prisma/schema.prisma`. هیچ کد اپلیکیشنی در این کارت نوشته نمی‌شود.

**کپی از:**
- `model Category` (خط ۲۸۰ همان اسکیما) — الگوی درخت خودارجاع در این مخزن: `parentId String?` + `parent … @relation("XToParent", fields: [parentId], references: [id])` + `children X[] @relation("XToParent")` + `@@index([parentId])` + `@@unique([organizationId, …])`. `Account` دقیقاً همین شکل است با `@relation("AccountToParent")`.
- `model Organization` (خط ۱۰۸) — محل افزودن `featureAccounting` و `chartVariant` و رابطه‌های تازه. الگوی کامنت‌دار `featureCapital` (خط ~۱۹۵) نشان می‌دهد یک فلگ ماژولی در این مخزن چطور مستند می‌شود: **چرا پیش‌فرضش آن است** نوشته می‌شود، نه فقط خودش.
- `packages/core/database/prisma/bazaar/migrations/20260910000000_product_composition_redesign/` — الگوی نام‌گذاری دستی `YYYYMMDD000000_<name>` که سبک این مخزن است.

**مدل‌ها و enum‌های این کارت** (نام‌ها قطعی‌اند — کارت ۲ تا ۶ رویشان نوشته شده‌اند):

```prisma
enum AccountLevel        { GROUP KOL MOIN TAFSILI }
enum AccountNature       { DEBIT CREDIT }
enum FiscalYearStatus    { OPEN CLOSED }
enum ChartVariant        { RETAIL TRADING MANUFACTURING }
```

| مدل | ستون‌های کلیدی | قید |
|---|---|---|
| `BookSet` | `organizationId` · `code` · `name` · `isOfficial Boolean @default(false)` · `isDefault Boolean @default(false)` · `isActive Boolean @default(true)` · `note String?` | `@@unique([organizationId, code])` · `@@index([organizationId])`. **ت۲: بدون enum دو‌مقداری.** |
| `FiscalYear` | `organizationId` · `bookSetId` · `title` · `startDate DateTime` · `endDate DateTime` · `status FiscalYearStatus @default(OPEN)` · `closedAt DateTime?` · `isActive Boolean @default(false)` | `@@unique([bookSetId, title])` · `@@index([organizationId])` · `@@index([bookSetId])`. **ت۱۰: منطق بستن این‌جا نیست.** |
| `Account` | `organizationId` · `code String` (ارقام لاتین) · `name` · `level AccountLevel` · `nature AccountNature` · `parentId String?` · `systemKey String?` · `isActive Boolean @default(true)` · `description String?` | `@@unique([organizationId, code])` · `@@unique([organizationId, systemKey])` · `@@index([organizationId])` · `@@index([parentId])` · `@@index([organizationId, level])`. **ت۱: بدون `bookSetId`.** |
| `SubsidiaryType` | `organizationId` · `key String` · `name` · `isActive` | `@@unique([organizationId, key])`. `key` عمداً `String` است نه enum: بُعد تازه («پروژه»، «شعبه») نباید migration بخواهد. |
| `SubsidiaryAccount` | `organizationId` · `subsidiaryTypeId` · `code` · `name` · `isActive` · `supplierId String?` | `@@unique([organizationId, subsidiaryTypeId, code])` · index روی هر سه FK. |
| `AccountSubsidiaryBinding` | `accountId` · `subsidiaryTypeId` · `isRequired Boolean @default(false)` | `@@unique([accountId, subsidiaryTypeId])`. این جدول است که می‌گوید «معین ۱۲۰۱ تفصیلی از بُعد مشتری می‌پذیرد». |
| `Organization` (افزوده) | `featureAccounting Boolean @default(false)` · `chartVariant ChartVariant?` + رابطه‌های `bookSets` · `fiscalYears` · `accounts` · `subsidiaryTypes` · `subsidiaryAccounts` | |

**مهم — شش چیزی که مبدأ ندارد و مقصد لازم دارد:**

0. **کانتینرها را اول چک کن — این بند از یک شکست واقعی آمده.** نشست ۱۴۰۵/۰۷/۰۴ این کارت را شروع کرد و دید `atlas-postgres-dev` **پایین است** (فقط `atlas-bazaar-dev` بالا بود)، یعنی نه `migrate dev` و نه `psql` تست پذیرش اجرا می‌شد. مدیر پیش از واگذاری دوباره `docker compose -f docker-compose.dev.yml up -d db` زد و راستی‌آزمایی کرد که `psql -U atlas -d bazaar_db` جواب می‌دهد. **اگر هر کدام از این دو کانتینر پایین بود، اول بالا بیاورشان و در گزارش بنویس** — سراغ روش ۲ نرو فقط به‌خاطر نبود کانتینر (سند `DATABASE_MIGRATIONS.md` بخش «پیش‌نیاز» همین را می‌گوید). ⚠️ `docker-compose.dev.yml` امروز تغییرات کامیت‌نشدهٔ **نشست دیگری** را دارد (`user: "1000:1000"` روی سرویس‌های ai-print و kalapix) — به آن فایل دست نزن، فقط `up -d db` بزن.

1. **`supplierId` روی `SubsidiaryAccount` امروز ساخته می‌شود، `customerId` نه.** `model Supplier` (خط ۴۴۸) امروز وجود دارد، پس رابطهٔ اختیاری به آن همین حالا ممکن است و گام ۵ را ارزان می‌کند. `Customer` هنوز وجود ندارد (فاز ۸، تعریف‌نشده) — **جدول جعلی برایش نساز**؛ فاز ۸ ستونش را اضافه می‌کند. یک کامنت بگذار که چرا یکی هست و یکی نیست، وگرنه نشست بعدی فکر می‌کند فراموش شده.
2. **`prisma migrate dev` از داخل کانتینر، با `--config`.** روش ۱ سند [`DATABASE_MIGRATIONS.md`](../../../core/DATABASE_MIGRATIONS.md): `docker exec atlas-bazaar-dev bash -c "cd /app/packages/core/database && pnpm exec prisma migrate dev --config prisma.config.bazaar.ts --name accounting_books_and_chart"`. کانتینر `atlas-bazaar-dev` امروز بالاست (پورت ۳۰۰۷). اگر روش ۱ نگرفت، روش ۲ (SQL دستی + `migrate resolve --applied`) **رسمی و مجاز** است، فقط باید آگاهانه انتخاب شود و در گزارش بنویسی کدام را زدی.
3. **کپی به `apps/bazaar/prisma/schema.prisma` بخشی از کارت است، نه یک کار جانبی.** آن فایل امروز sync است؛ اگر از هم در بروند، Prisma Studio روی اسکیمای قدیم کار می‌کند و اولین کسی که آن را باز کند فکر می‌کند migration نخورده. `cp` آخرِ کار، و `diff` در تست پذیرش.
4. **`db:generate:bazaar` را فراموش نکن.** کلاینت به `node_modules/@prisma/bazaar-client` تولید می‌شود (خط ۳ اسکیما). بدون اجرای `pnpm --filter @atlas/database db:generate:bazaar` **هر پنج کارت بعدی** با «Property 'bookSet' does not exist» شکست می‌خورند و کارگر بعدی نیم ساعت دنبال علتش می‌گردد.
5. **`featureAccounting` پیش‌فرض `false`** (ت۷). اگر `true` بگذاری، سه نصب موجود فردا یک گروه منوی حسابداری با درخت حساب خالی می‌بینند. و `restart` کانتینر پس از generate (`docker restart atlas-bazaar-dev`) وگرنه سرور dev کلاینت قدیم را در حافظه دارد.

**تست پذیرش:** روی **هاست**:
```bash
docker exec atlas-bazaar-dev bash -c "cd /app/packages/core/database && pnpm exec prisma migrate status --config prisma.config.bazaar.ts"
# → «Database schema is up to date!»

docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d bazaar_db -c '\dt' \
  | grep -cE 'BookSet|FiscalYear|Account|SubsidiaryType|SubsidiaryAccount|AccountSubsidiaryBinding'
# → ۶

diff packages/core/database/prisma/bazaar/schema.prisma apps/bazaar/prisma/schema.prisma
# → خروجی خالی

docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d bazaar_db \
  -c '\d "Organization"' | grep -E 'featureAccounting|chartVariant'
# → دو ردیف
```

**دامنهٔ کامیت:** فقط مسیرهای بالا. پیام: `feat(bazaar): اسکیمای دفاتر، دورهٔ مالی و کدینگ چهارسطحی (فاز ۲۴ گام ۱)`
**وضعیت:** ✅ `d1743231` — هر چهار تست پذیرش **مستقل توسط مدیر** اجرا و تأیید شد (migrate status «up to date» با ۳۱ migration · شش جدول در psql · `diff` دو اسکیما خالی · دو ستون `Organization` با `chartVariant` از نوع `text`)، به‌علاوهٔ دو چک اضافه: `pg_type` هیچ `ChartVariant`ی ندارد (enum واقعاً drop شد) و سه enum `AccountLevel`/`AccountNature`/`FiscalYearStatus` در دیتابیس هستند.
**انحراف گزارش‌شده:** (۱) **روش ۲** migration زده شد نه روش ۱ — انتخاب آگاهانه: `migrate dev` به‌خاطر یک **drift قدیمی و نامرتبط** رد می‌شد (دو ردیف `_prisma_migrations` برای `..._phase7_payments_shift` با چک‌سام ناهمخوان، از قبل موجود) و برای حلش `migrate reset` می‌خواست، که کارگر درست تشخیص داد روی دیتابیس dev مشترک برای یک مشکل نامرتبط زده نمی‌شود. به‌جایش DDL را با `prisma migrate diff --from-config-datasource --to-schema --script` گرفت، دستی بازبینی کرد، با psql اجرا کرد و `migrate resolve --applied` ثبتش کرد. **قضاوت درستی بود.** (۲) تغییر `chartVariant` به `String?` **وسط کار** به کارت اعلام شد (ت۱۲) و به‌جای ویرایش migration اولِ resolve‌شده — که همان تلهٔ drift را تکرار می‌کرد — با یک migration دوم (`20260926000100_accounting_chart_variant_is_string`) انجام شد: ستون به `TEXT` و `DROP TYPE "ChartVariant"`. (۳) drift نامرتبط دیگری گزارش شد و **عمداً دست نخورد**: ایندکس `Recipe_outputProductId_idx` روی دیتابیس هست و در اسکیما نیست. بیرون مالکیت کارت بود؛ گزارش شد، فیکس نشد. ✅ رفتار درست.

---

## کارت ۲ — منطق خالص کدینگ: سه نسخهٔ پیش‌فرض، اعتبارسنجی کد، درخت

**agent:** `impl-build` · **موج ۲** (پس از کارت ۱)

**مالکیت:** `apps/bazaar/lib/accounting/**` — و **هیچ چیز دیگر**. این کارت هیچ صفحه، route و کامپوننتی نمی‌نویسد.

فایل‌های پیشنهادی (اسم‌ها آزادند، خروجی‌ها نه — کارت ۵ و ۶ از این‌ها import می‌کنند):
- `account-code.ts` — `toLatinDigits`، `normalizeAccountCode`، و `inferLevelFromCode` / `parentCodeOf` / `validateAccountCode` که همه **`levelWidths` را به‌عنوان ورودی می‌گیرند** (ت۱۲)، نه از عدد ثابت در کد
- `default-coding/retail.ts` · `trading.ts` · `manufacturing.ts` · **`iran-standard.ts`** · `index.ts` → `buildDefaultChart(variant): { rows: DefaultAccountSeed[]; levelWidths: number[] }` (ت۱۲ — چهار نسخه، و عرض کد از خودِ نسخه می‌آید)
- `tree.ts` — `buildAccountTree` (مسطح → مرتب با `depth`) و `getDescendantIds`
- `*.test.ts` کنار هرکدام

**کپی از:**
- `apps/bazaar/app/(protected)/categories/lib/tree.ts` (۶۳ خط) — `buildCategoryTree` و `getDescendantIds`. **عیناً همین دو تابع با تایپ `Account`**، شامل محافظت از حلقهٔ داده (`visited`) و نگه‌داشتن گره‌های بی‌والد در خروجی. عوض می‌شود: مرتب‌سازی به‌جای `name.localeCompare(fa)` روی **`code`** است (درخت حساب با کد مرتب می‌شود نه با نام) و خروجی `level` را هم حمل می‌کند.
- `apps/bazaar/lib/sample-data/index.ts` خطوط ۲۲–۷۴ (`sampleChartOfAccounts`) — **ساختار و محتوای** درخت پیش‌فرض نسخهٔ «فروشگاهی» از این‌جا برداشته می‌شود: شش گروه (دارایی جاری، دارایی غیرجاری، بدهی جاری، بدهی غیرجاری، حقوق مالکانه، درآمد/هزینه) و همان نام‌های فارسی. عوض می‌شود: کدها به **ارقام لاتین** (ت۴) و هر ردیف یک `systemKey` اختیاری می‌گیرد (ت۸). ⚠️ **آن فایل را ادیت نکن و از آن import نکن** (ت۹) — محتوا را به `lib/accounting/default-coding/retail.ts` منتقل کن.
- 🔴 **[`docs/core/research/accounting/data/tadbir-chart-of-accounts.tsv`](../../../core/research/accounting/data/tadbir-chart-of-accounts.tsv) — مبدأ نسخهٔ «استاندارد ایران».** ۳۶۴ ردیف `code\tname\tlevel` با عرض ۲/۴/۶، استخراج‌شده از خروجی یک نصب واقعی تدبیر و ساختارش راستی‌آزمایی‌شده. این فایل را به `iran-standard.ts` تبدیل کن (اسکریپت یک‌بارمصرف بزن یا دستی — هرکدام، ولی **خروجی باید یک ماژول TS ثابت باشد، نه خواندن فایل در زمان اجرا**). دو کار روی محتوا لازم است: (الف) `نوع` فارسی (`گروه`/`كل`/`معين`) → enum لاتین `GROUP`/`KOL`/`MOIN`؛ (ب) 🔴 **نام‌ها با حروف عربی تایپ شده‌اند** (`ي` U+064A و `ك` U+0643 — مثلاً `موجودي نقد و بانك`) و باید با `normalizePersianText` از `@atlas/persian-text` فارسی شوند، وگرنه جست‌وجوی «بانک» هیچ نتیجه‌ای نمی‌دهد. **فایل TSV را ادیت نکن** — مبدأ وفادار است و باید بماند؛ نرمال‌سازی در تبدیل انجام می‌شود. تحلیل کامل ستون‌ها و یافته‌ها: [`vendors/tadbir.md`](../../../core/research/accounting/vendors/tadbir.md) بخش ۲.
- `packages/core/persian-text/src/normalize-barcode.ts` — فقط **دو regex و دو offset** ارقام فارسی/عربی→لاتین. خودِ `normalizeBarcode` مصرف نمی‌شود چون `[\s\-_]` را حذف می‌کند و کد تفصیلی `1101-0001` را به `11010001` تبدیل می‌کند.

**مهم — چهار چیزی که مبدأ ندارد:**

1. **قاعدهٔ کد از بخش ۲-۱ سند، نه از حدس:** گروه ۱ رقم · کل ۲ رقم · معین ۴ رقم (رقم اول گروه، رقم دوم کل، دو رقم آخر معین) · تفصیلی `<معین>-<چهار رقم>`، کد نهایی تا ۱۱ رقم. `inferLevelFromCode` از همین طول‌ها سطح را درمی‌آورد و `parentCodeOf` با برش پیشوند والد را — و `validateAccountCode` باید **ناسازگاری سطح و طول** را رد کند (کد ۴رقمی که ادعا می‌کند گروه است، خطاست). این تابع محافظ چیزی است که بعداً هر سند به آن تکیه می‌کند.
2. **چهار نسخه باید واقعاً چهارتا باشند، نه یکی با سه کپی.** «استاندارد ایران» از TSV می‌آید و دستی نوشته نمی‌شود؛ سه نسخهٔ دیگر دست‌نوشته‌اند و تفاوتشان باید واقعی باشد: تفاوت واقعی: «فروشگاهی» موجودی کالای فروشگاهی و بهای تمام‌شدهٔ کالای فروش‌رفته دارد؛ «بازرگانی» حساب‌های دریافتنی/پرداختنی تجاری و تخفیفات و برگشت از فروش را پرتر دارد؛ «تولیدی» علاوه بر آن‌ها **مواد اولیه، کار در جریان ساخت، کالای ساخته‌شده، سربار جذب‌شده و انحرافات** دارد — همان چیزی که `Recipe`/`ProductionOrder` امروز در bazaar تولید می‌کند. اگر تولیدی دقیقاً فروشگاهی به‌علاوهٔ دو سرفصل بود، کار درست انجام نشده.
3. **`toLatinDigits` جایش هسته است، نه bazaar.** اگر آن را در `lib/accounting` بنویسی، همین تابع در اپ سوم دوباره نوشته می‌شود. **مطلوب (و در دامنهٔ اختیار تو):** یک `toLatinDigits(raw: string): string` به `packages/core/persian-text/src/` اضافه کن، `normalizeBarcode` را روی آن سوار کن، و در bazaar مصرفش کن. ⚠️ اگر این کار را کردی: (الف) `packages/core/persian-text/**` را در گزارشت به‌عنوان انحراف مالکیت ثبت کن، (ب) **`pnpm --filter @atlas/persian-text build` را اجرا کن** — آن پکیج از `dist/` منتشر می‌شود و بدون build، import در bazaar در زمان اجرا می‌شکند (نه در typecheck). اگر ترجیح دادی دامنهٔ کارت را تنگ نگه داری، تابع را در `lib/accounting/account-code.ts` بنویس و در گزارش بنویس که جایش هسته بود.
4. **این کارت به دیتابیس دست نمی‌زند.** `buildDefaultChart` یک آرایهٔ ساده برمی‌گرداند؛ **نوشتنش در دیتابیس کار کارت ۵ است** (با اقدام صریح کاربر). این تفکیک همان چیزی است که تلهٔ ۶ را رعایت می‌کند: کدینگ پیش‌فرض دادهٔ نمونه نیست، ولی خودکار هم در دیتابیس نمی‌نشیند.

**تست پذیرش:**
```bash
cd apps/bazaar && npx vitest run lib/accounting
```
باید حداقل این‌ها را پوشش بدهد و **سبز** باشد: (الف) **هر چهار** نسخه درخت **متصل** می‌دهند — هر ردیف غیرگروهی والد موجود در همان آرایه دارد، و برای نسخهٔ «استاندارد ایران» تعداد دقیقاً **۱۰ گروه / ۴۴ کل / ۳۱۰ معین** است و **هیچ نامی حرف عربی `ي` یا `ك` ندارد**؛ (ب) هیچ کد تکراری در یک نسخه نیست؛ (ج) `inferLevelFromCode` و `validateAccountCode` **با هر دو مجموعه عرض** (`[1,2,4]` و `[2,4,6]`) درست جواب می‌دهند — همان کد `1110` با عرض اول «تفصیلی/نامعتبر» است و با عرض دوم «کل»، و این تست همان چیزی است که ت۱۲ را زنده نگه می‌دارد؛ (د) ارقام فارسی و عربی ورودی به لاتین تبدیل می‌شوند و `-` **حفظ** می‌شود؛ (ه) `buildAccountTree` روی دادهٔ حلقه‌دار حلقه نمی‌زند؛ (و) `systemKey`ها در هر نسخه یکتا هستند.

**دامنهٔ کامیت:** فقط مسیرهای بالا (+ `packages/core/persian-text/**` اگر بند ۳ را انجام دادی). پیام: `feat(bazaar): منطق کدینگ حساب و سه نسخهٔ درخت پیش‌فرض (فاز ۲۴ گام ۱)`
**وضعیت:** ✅ `34fb8a18` — `card-audit.sh` پاک (۱۴ فایل، همه داخل مالکیت، typecheck تمیز) و **مدیر مستقل `npx vitest run lib/accounting` را اجرا کرد: ۳ فایل، ۵۴ تست، همه سبز**. ردیف‌ها: RETAIL ۳۵ · TRADING ۴۱ · MANUFACTURING ۴۶ · IRAN_STANDARD **۳۶۴** (دقیقاً ۱۰/۴۴/۳۱۰، صفر تفصیلی، صفر حرف عربی باقی‌مانده).
**انحراف گزارش‌شده:** (۱) `toLatinDigits` در **هسته** گذاشته شد (`packages/core/persian-text/`) و `normalizeBarcode` رویش سوار شد — یعنی جفت regex تکراری حذف شد نه اینکه کپی سوم اضافه شود. ✅ همان کاری که قاعدهٔ DRY پلتفرم می‌خواهد. build پکیج با `./node_modules/.bin/tsc` مستقیم انجام شد چون pnpm هاست به رجیستری نمی‌رسد (بند ۲ «محیط اجرا»). (۲) `buildAccountTree` **generic** روی هر شکل `{id,parentId,code}` نوشته شد تا کپی سومِ همین تابع در اپ بعدی لازم نشود. ✅ (۳) نسخه‌های پیش‌فرض عمداً در سطح **معین** تمام می‌شوند و هیچ ردیف تفصیلی جعلی («صندوق شعبهٔ مرکزی») ندارند — تفصیلی دادهٔ خودِ سازمان است، نه پیش‌فرض. ✅ قضاوت درست، و با ت۶ سازگار.
🔴 **(۴) یک تصحیح روی خودِ کارت که کارگر درست تشخیص داد:** متن کارت مثال زده بود «کد `1110` با عرض `[1,2,4]` تفصیلی/نامعتبر است». **غلط بود** — با عرض‌های ۱/۲/۴ طول تجمعی سطوح ۱ و ۲ و ۴ است، پس کد چهاررقمی یک **معین معتبر** است. آنچه واقعاً ت۱۲ را زنده نگه می‌دارد این است که **همان کد زیر دو مجموعه عرض، دو سطح مختلف** می‌دهد (معین در برابر کل) — و تست دقیقاً همین را assert می‌کند. مثال کارت اشتباه بود، تست درست است.
⚠️ **(۵) محدودیتی که کارگر صریح علامت زد و حدس نزد:** فایل TSV تدبیر **ستون بدهکار/بستانکار ندارد**. ماهیت (`nature`) برای هشت گروه استاندارد از قواعد حسابداری + کلیدواژهٔ حساب کاهنده (اندوخته، استهلاک انباشته، برگشت از فروش) استنتاج شد، ولی گروه‌های **`62` (سایر درآمد/هزینهٔ غیرعملیاتی)** و **`91` (انتظامی)** واقعاً مختلط‌اند و از روی نام و عبارت سطح کل («به نفع شرکت» در برابر «به عهدهٔ شرکت») حدس زده شدند. در هدر فایل مستند شده. **گام ۱ را بلاک نمی‌کند** (ت۶ — دامنهٔ اسکیما و اتصال)، ولی **کارت ۵ و گام ۸ نباید ماهیت این دو گروه را کورکورانه باور کنند** و قبل از ثبت سند واقعی باید حسابدار تأییدشان کند.

---

## کارت ۳ — گیت ماژول حسابداری: منو، سایدبار، تنظیمات

**agent:** `impl-feature` · **موج ۲** (پس از کارت ۱، موازی با کارت ۲)

**مالکیت:** `apps/bazaar/config/menu.ts` · `apps/bazaar/components/layouts/layout-14/components/sidebar-primary-menu.tsx` · `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/(protected)/settings/**` · `apps/bazaar/app/api/settings/route.ts`

**مالک نیست:** `header-toolbar.tsx` (کارت ۴) · هیچ چیز زیر `app/(protected)/accounting/**`.

**کپی از:** الگوی `featureCapital` که فاز ۱۷ ساخت، و **دقیقاً همان پنج جا را لمس کن** (این فهرست از خواندن کد امروز درآمده، نه حافظه):
1. `config/menu.ts` خط ۱۶ — `feature?: 'sponsor' | 'exhibition' | 'capital'` → افزودن `| 'accounting'`.
2. `sidebar-primary-menu.tsx` خطوط ۳۹–۴۱ — یک خط چهارم: `if (item.feature === 'accounting' && !settings.featureAccounting) return false;`
3. `lib/store-settings.ts` — سه جا: `interface StoreSettings`، `STORE_SETTINGS_SELECT`، `type OrganizationSettingsRow`، `toStoreSettings`، `DEFAULT_STORE_SETTINGS`. (پنج جا در یک فایل؛ فایل خودش می‌گوید چرا یک‌جا تعریف شده‌اند: «تا `select`‌ها از هم درنروند».)
4. `app/(protected)/settings/**` — سوییچ «ماژول حسابداری» کنار سه سوییچ موجود، به‌علاوهٔ `use-store-settings-form.ts`.
5. `app/api/settings/route.ts` — پذیرش و ذخیرهٔ فیلد تازه.

**تغییرات منو** (این کارت تنها مالک `menu.ts` است، پس هر سه دسته همین‌جا انجام می‌شود):
- `feature: 'accounting'` به **همهٔ** آیتم‌های گروه‌های «حسابداری»، «خزانه‌داری» و «مالیات» و دو آیتم گزارشی مربوط اضافه می‌شود (خطوط ۵۵–۷۰ و ۱۱۷ و ۱۲۰–۱۲۱). این‌ها تا امروز `comingSoon: true` بودند و همیشه دیده می‌شدند.
- `comingSoon: true` **فقط** از دو آیتم برداشته می‌شود: `/accounting/chart-of-accounts` و `/accounting/fiscal-year` — چون کارت ۵ و ۶ واقعی‌شان می‌کنند. **بقیه `comingSoon` می‌مانند** (اسناد، دفاتر، تراز، مراکز هزینه، خزانه، مالیات، …) — گام ۲ تا ۹ کار آن‌هاست.
- یک آیتم **تازه** اضافه می‌شود: `{ title: 'دفاتر (رسمی/غیررسمی)', path: '/accounting/books', icon: 'book', roles: ['ADMIN','SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' }` — بدون `comingSoon` (کارت ۴ واقعی‌اش می‌کند). این آیتم در بخش ۵ سند هست ولی در منوی امروز نیست.

**مهم — سه چیز:**

1. **ترتیب واگذاری یعنی صفحه‌های کارت ۴ و ۵ لحظه‌ای وجود ندارند که آیتم منویشان هست.** این اشکالی ندارد (۴۰۴ در dev)، ولی **`comingSoon` را از آیتمی که هنوز واقعی نشده برندار** — کاربر روی یک صفحهٔ خالی می‌نشیند و فکر می‌کند محصول شکسته است. سه آیتمِ نام‌برده‌شده در بالا عمداً همان‌هایی‌اند که این pack واقعی‌شان می‌کند.
2. **پیش‌فرض `false` در هر سه لایه**: ستون دیتابیس (کارت ۱)، `DEFAULT_STORE_SETTINGS` (پیش‌فرض کلاینت قبل از رسیدن پاسخ سرور)، و متن راهنمای سوییچ. کامنت `featureCapital` در همان فایل توضیح می‌دهد چرا: اگر پیش‌فرض کلاینت با سرور فرق کند، منو در چند صد میلی‌ثانیهٔ اول ظاهر می‌شود و بعد ناپدید — «قِر خوردن منو».
3. **این تلهٔ ۷ است.** هیچ‌جا `if (plan === ...)` یا شرط پراکنده روی نقش برای پنهان‌کردن حسابداری نوشته نمی‌شود. گیت نقش (`roles: ['ADMIN','SUPER_ADMIN']`) و گیت ماژول (`feature`) دو چیز جدا و هر دو اعلانی‌اند.

**تست پذیرش:** روی **مرورگر**، روی `http://localhost:3007`:
1. با کاربر ادمین وارد شو. `/settings` → سوییچ «ماژول حسابداری» **خاموش** است → گروه‌های «حسابداری»، «خزانه‌داری» و «مالیات» در سایدبار **دیده نمی‌شوند**.
2. سوییچ را روشن کن و ذخیره → همان گروه‌ها ظاهر می‌شوند، «سرفصل حساب‌ها» و «دورهٔ مالی» و «دفاتر» **بدون** نشان «به‌زودی» و بقیه **با** آن.
3. رفرش صفحه → وضعیت مانده (از دیتابیس می‌آید، نه از state).
4. `cd apps/bazaar && npx tsc --noEmit` روی مسیرهای لمس‌شده خطا نمی‌دهد.
اسکرین‌شات هر دو حالت سایدبار را در گزارش بگذار.

**دامنهٔ کامیت:** فقط مسیرهای بالا. پیام: `feat(bazaar): گیت ماژول حسابداری روی تنظیمات و منو (فاز ۲۴ گام ۱)`
**وضعیت:** ✅ `a56d573e` — `card-audit.sh` پاک (هر ۶ فایل داخل مالکیت، typecheck تمیز)، و **مدیر ادعاهای منو را مستقل grep کرد**: خط گیت در سایدبار هست · `feature?:` چهارمقداری شد · دقیقاً **سه** آیتم بدون `comingSoon` (دفاتر، سرفصل حساب‌ها، دورهٔ مالی) و **چهار** آیتم حسابداری همچنان `comingSoon` · هیچ آیتمی در سه گروه بدون `feature: 'accounting'` نماند · و در دیتابیس هر سه سازمان `featureAccounting = false` (حالت دیتابیس تمیز تحویل داده شد).
**انحراف گزارش‌شده:** (۱) `feature: 'accounting'` به «صورت‌های مالی» اضافه شد؛ کارت «دو آیتم گزارشی» گفته بود ولی فایل از زمان نوشتن pack قالب‌بندی‌اش عوض شده و امروز فقط **یکی** وجود دارد — کارگر درست تشخیص داد و آیتم دومی از خودش نساخت. ✅ (۲) «دفاتر (رسمی/غیررسمی)» **اول** گروه حسابداری گذاشته شد نه آخرش، با استدلال اینکه انتخاب دفتر مفهوماً مقدم بر بقیه است. کارت جایش را تعیین نکرده بود. ✅ قضاوت درست. (۳) 🔴 **یک تغییر حالت بیرون مسیرهای مالکیت که کارگر آن را «هیچ» اعلام کرد:** رمز کاربر seed محلی `admin@sample.local` را عوض کرد چون رمز مستندشده (`Test1234!`) دیگر نمی‌خورد. روی localhost و روی حساب seed پروژه — بی‌خطر، ولی **یک تغییر حالت است و باید در بند «needed outside my paths» گزارش می‌شد، نه «none»**. بند ۴ «محیط اجرا» پایین از همین درآمد.

---

## کارت ۴ — دفاتر: CRUD، دفتر فعال در سشن، و سوییچر همیشه‌پیدا در هدر

**agent:** `impl-build` · **موج ۳** (پس از کارت ۱ و ۳)

**مالکیت:** `apps/bazaar/app/api/book-sets/**` · `apps/bazaar/app/(protected)/accounting/books/**` · `apps/bazaar/components/layouts/layout-14/components/book-switcher.tsx` · `apps/bazaar/components/layouts/layout-14/components/header-toolbar.tsx` · **بخش تازهٔ** «دفتر فعال» در `apps/bazaar/lib/api-helpers.ts`

**مالک نیست:** هیچ خط موجودی در `api-helpers.ts` — فقط اضافه می‌کنی. `config/menu.ts` (کارت ۳ آیتم `/accounting/books` را ساخته).

**کپی از — این کارت تقریباً یک آینه است، و عمداً:**
- `apps/bazaar/app/api/organizations/active/route.ts` (۷۱ خط) → `app/api/book-sets/active/route.ts`. همان `GET` (دفتر فعال فعلی، برای رندر سوییچر) و `POST` (تغییر، ست‌کردن کوکی). **عوض می‌شود:** `requireSuperAdmin` → `requireAdmin` (ت۳ — حسابدار هم سوییچ می‌کند) · `ACTIVE_ORG_COOKIE` → `ACTIVE_BOOK_SET_COOKIE = 'bazaar_active_book_set_id'` · اعتبارسنجی اضافه: دفتر باید **مال همان سازمان فعال** باشد، وگرنه یک ادمین با شناسهٔ دفتر سازمان دیگر مرز تنانت را رد می‌کند.
  ⚠️ **بند `secure: isHttps` را دست‌نخورده نگه دار.** کامنتش می‌گوید نصب‌های on-prem روی HTTP شبکهٔ محلی‌اند و `secure: true` یعنی کوکی هرگز ست نمی‌شود و سوییچ **بی‌صدا** می‌شکند.
- `apps/bazaar/lib/api-helpers.ts` تابع `resolveActiveOrganizationId` (خطوط ~۵۵–۷۰) → `resolveActiveBookSetId(user)`. همان سه‌مرحله: کوکی بخوان، در برابر دیتابیس اعتبارسنجی کن (وجود + `isActive` + هم‌سازمانی)، **و اگر نبود به دفتر `isDefault` آن سازمان برگرد**. دو خروجی عمومی: `getBookSetFilter(user)` (خواندن) و `requireBookSetId(user)` (نوشتن). کامنت‌های آن فایل توضیح می‌دهند چرا کوکی امضا نمی‌شود — همان استدلال این‌جا هم برقرار است و باید تکرار شود.
- `apps/bazaar/components/layouts/layout-14/components/org-switcher.tsx` (۱۰۵ خط) → `book-switcher.tsx`، و یک خط در `header-toolbar.tsx` (کنار `<OrgSwitcher />` خط ۴۲).
- CRUD دفتر: `apps/bazaar/app/(protected)/categories/` + `app/api/categories/` (لیست + شیت فرم + `[id]/route.ts`) — سبک فرم/اعتبارسنجی/`use-*` hook این مخزن.

**مهم — پنج چیز:**

1. **⚠️ گران‌ترین خطای این ماژول** (بخش ۲-۱۰ سند): «سند را در دفتر اشتباه زدم». پس سوییچر **در هدر** است، همیشه پیدا، با نام دفتر و نشان رسمی/غیررسمی به‌صورت بصری متمایز — نه یک کشوی پنهان. اگر جای تنگ بود، اولویت **خوانایی نام دفتر** است نه زیبایی هدر. و برخلاف `OrgSwitcher` که برای غیر‌SUPER_ADMIN هیچ‌چیز رندر نمی‌کند، این یکی برای ادمین هم رندر می‌شود — ولی **فقط وقتی `featureAccounting` روشن است** (تایپ `StoreSettings` کارت ۳؛ همان hook که `OrgSwitcher`/سایدبار استفاده می‌کنند).
2. **«دفتر پیش‌فرض» باید همیشه دقیقاً یکی باشد.** اولین دفتری که یک سازمان می‌سازد خودکار `isDefault` است؛ ست‌کردن `isDefault` روی دفتر تازه باید قبلی را در **همان تراکنش** خاموش کند. بدون این، `resolveActiveBookSetId` با کوکی خالی غیرقطعی می‌شود — و آن‌وقت گام ۲ سندها را در دفتری می‌نویسد که کاربر انتخاب نکرده.
3. **حذف دفتر در گام ۱ فقط `isActive = false` است، نه `DELETE`.** در گام ۲ به دفتر سند وصل می‌شود و حذف سخت یعنی از دست دادن سند. دفتر غیرفعال در سوییچر نمی‌آید ولی گزارش‌های تاریخی‌اش باید بعداً قابل دیدن بمانند.
4. **`FiscalYear` به `BookSet` وصل است ولی کارت ۶ آن را می‌سازد.** این کارت هیچ صفحهٔ دورهٔ مالی نمی‌نویسد — فقط `requireBookSetId` را صادر می‌کند که کارت ۶ مصرف می‌کند. و **`Account` بُعد دفتر ندارد** (ت۱) — اگر وسط کار وسوسه شدی `bookSetId` به `Account` اضافه کنی، ت۱ را بخوان؛ آن یک تصمیم است نه یک فراموشی.
5. **سازمان‌های موجود امروز هیچ دفتری ندارند.** تا کاربر اولین دفتر را نسازد، `requireBookSetId` `null` برمی‌گرداند. صفحهٔ `/accounting/books` باید حالت خالی معناداری داشته باشد («اولین دفتر را بسازید — مثلاً دفتر غیررسمی») و سوییچر در این حالت نباید بشکند یا یک کشوی خالی نشان بدهد. **هیچ دفتری را در migration یا seed خودکار نساز** — نصب موجود با ماژول خاموش نباید ردیف بی‌درخواست بگیرد.

> 🔬 **تست پذیرش این کارت طبق [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md) نوشته شده و بازنویسی شد (۱۴۰۵/۰۷/۰۴).** سه قاعده که در اجرای همین کارت اجباری‌اند: **(الف)** جریان را با `browser_batch` بزن و داخل batch با `ref` کلیک کن، نه با مختصات — یک جریان ۲۰نوبتی در ۲ نوبت جا می‌شود؛ **(ب)** برای خواندن («آیا این آیتم هست؟»، «این فیلد چه مقداری دارد؟») از `read_page`/`find` استفاده کن، **هرگز** اسکرین‌شات؛ **(ج)** سقف **۲** اسکرین‌شات، همیشه `scale: 0.5`، و فقط برای ادعای بصری. **پایداری داده را با `psql` اثبات کن، نه با نگاه‌کردن به صفحه** — دقیق‌تر است و یک نوبت می‌برد. تو **تست دود** می‌زنی (صفحه بالا می‌آید، console خطا ندارد)؛ اثبات جریان کامل کارِ `impl-verify` است.

**تست پذیرش:** روی **مرورگر**، `http://localhost:3007`، در سازمان **آوین** با `faezeh@aaween.local` (نقش `ADMIN` — همین ت۳ را زنده اثبات می‌کند). `featureAccounting` از قبل روی هر سه سازمان `true` است و رمز در بند ۵ «محیط اجرا» آمده — **دوباره کشفش نکن**:
1. `/accounting/books` → حالت خالی. یک دفتر «دفتر غیررسمی» (غیررسمی) بساز → خودکار `isDefault` می‌شود و در هدر ظاهر می‌شود.
2. دفتر دوم «دفتر رسمی ۱۴۰۵» (رسمی) بساز → **هر دو** در سوییچر هدر هستند، دفتر فعال هنوز اولی است.
3. از سوییچر به دفتر رسمی برو → نام در هدر عوض می‌شود. **صفحه را رفرش کن** → همان دفتر رسمی مانده (کوکی، نه state).
4. دفتر سوم بساز → ثابت می‌کند تعداد پویاست و به دو محدود نیست (ت۲).
5. دفتر دوم را غیرفعال کن → از سوییچر می‌رود؛ اگر دفتر فعال بود، به دفتر پیش‌فرض برمی‌گردد و ۵۰۰ نمی‌دهد.
6. نقش `OPERATOR` (`op-test@bazaar.local`، سازمان آتیلیس): **۴۰۳ را با `curl` اثبات کن نه با مرورگر** (بخش ۵ [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md): «نقش اشتباه ۴۰۳ می‌گیرد» یک ادعای `curl` است، و کوکی سشن را با همان دستور بند ۵ «محیط اجرا» می‌گیری) → `POST /api/book-sets/active` **۴۰۳**. نبودِ آیتم منو و سوییچر را با **یک** `find` بگیر، نه اسکرین‌شات.

**این کارت `impl-verify` می‌خورد** — تست پذیرشش یک جریان زندهٔ کاربر با کوکی است و `card-audit.sh` تنهایی کافی نیست.

**دامنهٔ کامیت:** فقط مسیرهای بالا. پیام: `feat(bazaar): دفاتر رسمی/غیررسمی با دفتر فعال در سشن و سوییچر هدر (فاز ۲۴ گام ۱)`
**وضعیت:** ✅ `b7eec0d1` — `impl-build` (Sonnet).

**راستی‌آزمایی مدیر (`BZR-M2`، مستقل از گزارش کارگر):** `card-audit.sh` پاک — هر ۱۲ فایل داخل مسیرهای کارت، هیچ چیز staged بیرون. `api-helpers.ts` **صفر خط حذف‌شده** دارد (ادعای append-only درست). `header-toolbar.tsx` دقیقاً ۳ خط افزوده و صفر حذف. `requireBookSetId` (خط ۱۹۱) و `getBookSetFilter` (خط ۱۸۴) و `ACTIVE_BOOK_SET_COOKIE` (خط ۱۵۱) صادر شده‌اند → **کارت ۶ آزاد شد**. ت۱ حفظ شده: `bookSetId` فقط روی `FiscalYear` است و روی `Account` کامنت صریح دارد.

⚠️ **شکافی که کارگر باز گذاشت و به `impl-verify` سپرده شد:** کارگر شش مرحلهٔ تست پذیرش را با **`curl`** زد نه مرورگر. برای ادعاهای API و کوکی این پذیرفته شد (و دقیق‌تر است)، ولی **ادعاهای UI اثبات نشدند** — دیده‌شدن هر دو دفتر در سوییچر، عوض‌شدن نام هدر با کلیک، ماندن بعد از رفرش از کوکی واقعی مرورگر، و نشکستن سوییچر در حالت «هیچ دفتری نیست». این‌ها همان چیزی‌اند که سند «گران‌ترین خطای این ماژول» می‌نامدشان.

**انحراف گزارش‌شده:** (۱) **مرجع کپی کارت غلط بود** — کارت `categories/` (درختی) را نام برده بود ولی `BookSet` تخت است با `isDefault`/`isActive`؛ کارگر `brands/` را برای CRUD تخت و `card-reader-terminals` را برای الگوی «یکتایی `isDefault` در یک `$transaction`» گرفت. ✅ قضاوت درست، و دقیقاً کاری که قاعدهٔ ۵ می‌خواهد. **کارت اصلاح شد؟ نه — برای کارت‌های آیندهٔ مشابه این ردیف شاهد است.** (۲) دو گارد `422` روی `PATCH` اضافه شد که کارت نخواسته بود: نمی‌توان `isDefault` را از دفتر پیش‌فرض برداشت بدون نام‌بردن جانشین، و نمی‌توان دفتر پیش‌فرض را غیرفعال کرد — یعنی قید «همیشه دقیقاً یک پیش‌فرض» (بند مهم ۲) فراتر از مسیر خوشحال هم برقرار است. ✅ محکم‌تر از کارت. (۳) هیچ route با verb `DELETE` ساخته نشد، حذف فقط از `PATCH` — تا semantics با verb نخواند. ✅ سازگار با بند مهم ۳. (۴) شناسهٔ دفتر سازمان دیگر روی `POST /api/book-sets/active` **۴۰۴** می‌دهد نه ۴۰۳، هم‌راستا با قرارداد مرز تنانت جاری مخزن (وجود ردیف سازمان دیگر لو نرود). ✅ (۵) `/accounting/books/page.tsx` عمداً redirect سمت سرور ندارد — هم‌راستا با `sponsors/page.tsx` برای صفحات واقعیِ گیت‌دار؛ اجبار در لایهٔ API (`requireAdmin` → ۴۰۳) و پنهان‌بودن آیتم منو است. ✅ الگوی موجود، نه الگوی تازه.

**تغییر حالت بیرون مالکیت:** کارگر ردیف‌های `BookSet` آزمایشی خودش را در سازمان آوین پاک کرد (مقید به سازمان، ۳ ردیف) و **عمداً** SQL پاک‌سازی کامل بند ۵ را اجرا نکرد چون کارت ۵ هم‌زمان روی همان سازمان بود. ✅ قضاوت درست — همان حالت «اگر شک داری، اجرا نکن».

---

## کارت ۵ — سرفصل حساب‌ها: CRUD درختی و جدولی با جست‌وجو در هر دو

**agent:** `impl-feature` · **موج ۳** (پس از کارت ۱ و ۲، موازی با کارت ۴)

**مالکیت:** `apps/bazaar/app/(protected)/accounting/chart-of-accounts/**` · `apps/bazaar/app/api/accounts/**` · `apps/bazaar/app/api/subsidiary-types/**`

**مالک نیست:** `apps/bazaar/lib/accounting/**` (کارت ۲ — فقط مصرف کن) · `apps/bazaar/lib/sample-data/index.ts` (**ت۹ — دست نزن**) · `config/menu.ts` (کارت ۳).

**کپی از:**
- `apps/bazaar/app/(protected)/categories/` کاملاً — `page.tsx` (۳۸) · `components/category-list.tsx` (۲۸۵) · `components/category-form-sheet.tsx` (۲۱۳) · `hooks/use-categories.ts` (۶۲) · `lib/validation.ts` (۸۴) · `types.ts` (۲۴). این نزدیک‌ترین چیزی است که این مخزن به «CRUD درخت خودارجاع با والد و جست‌وجو» دارد و امروز در پروداکشن کار می‌کند.
- `apps/bazaar/app/api/categories/route.ts` (۱۰۱) و `[id]/route.ts` (۱۳۷) — الگوی route: `requireSession` → `requireAdmin` → `requireOrgId` → `zod` → Prisma. **مرز تنانت هرگز از بدنهٔ درخواست خوانده نمی‌شود** (`lib/api-helpers.ts`).
- صفحهٔ امروزی `app/(protected)/accounting/chart-of-accounts/page.tsx` — قالب `PageShell` و گیت سمت سرور (`redirect('/pos')` برای نقش غیرمدیر) از خودش برداشته می‌شود. **`ComingSoon` و `ChartOfAccountsTable` حذف می‌شوند** و جایشان محتوای واقعی می‌آید.

**آنچه صفحه باید داشته باشد** (بخش ۲-۱۲ آخرین بند + بخش ۳-۱ گزارش شایگان، قید صریح سعید):
- **دو نما روی یک داده: درختی و جدولی، و جست‌وجو در هر دو.** دو صفحه نیست، یک صفحه با تب/سوییچ نما. جست‌وجو در نمای درختی باید مسیر والدهای نتیجه را باز نگه دارد، وگرنه نتیجه بی‌بستر است.
- ستون‌ها: کد · نام · سطح · ماهیت (بدهکار/بستانکار) · وضعیت. کد با **فونت mono** و ارقام فارسی نمایش داده می‌شود، در دیتابیس لاتین (ت۴).
- فرم افزودن/ویرایش: انتخاب والد (با حذف خود گره و فرزندانش از گزینه‌ها — `getDescendantIds` کارت ۲)، استنتاج **و اعتبارسنجی** سطح از کد، پیام خطای فارسی برای کد تکراری. ⚠️ **استنتاج سطح به عرض کد همان سازمان وابسته است** (ت۱۲): `levelWidths` را از `Organization.chartVariant` بگیر و به توابع کارت ۲ بده — عدد ثابت در UI ننویس، وگرنه سازمانی که کدینگ ۲/۴/۶ دارد هر کد تازه‌اش «نامعتبر» می‌شود.
- **برای سطح معین: بخش «ابعاد تفصیلی شناور»** — چند `SubsidiaryType` را انتخاب می‌کنی و اجباری/اختیاری بودنشان را (`AccountSubsidiaryBinding`). این حداقلِ زندهٔ تلهٔ ۱ است (ت۶): پرکردن ردیف‌های تفصیلی از مشتری و تأمین‌کننده کار **گام ۵** است، نه این کارت.
- **اقدام «ایجاد کدینگ پیش‌فرض»** — یک دیالوگ با **چهار** گزینه (فروشگاهی · بازرگانی · تولیدی، ت۱۱ · و **استاندارد ایران (سازمان حسابرسی)** با ۳۶۴ سرفصل و عرض کد ۲/۴/۶، ت۱۲) که `buildDefaultChart(variant)` کارت ۲ را در **یک تراکنش** می‌نویسد، `Organization.chartVariant` را ست می‌کند، و `SubsidiaryType`های پایه (مشتری، تأمین‌کننده، پرسنل، پروژه) را می‌سازد. فقط وقتی سازمان **هیچ حسابی ندارد** فعال است — دوباره‌زدنش نباید درخت موجود را دو‌برابر کند.
- **غیرفعال‌سازی، نه حذف**، برای حسابی که فرزند دارد یا (از گام ۲ به بعد) سند خورده. حذف سخت فقط برای برگ بدون هیچ ارجاع.

**مهم — پنج چیز:**

1. **کدینگ پیش‌فرض دادهٔ نمونه نیست** (تلهٔ ۶ و قاعدهٔ ۴ بالای این pack). دادهٔ نمونه چیزی است که ما در دموی خودمان نشان می‌دهیم و **هرگز** در دیتابیس نمی‌نشیند. کدینگ پیش‌فرض دادهٔ واقعیِ خودِ سازمان است که با کلیک صریح ساخته می‌شود و حسابدار آزاد است هر ردیفش را عوض کند. مرز روشن است: **هیچ‌چیز در `migration` یا `seed` خودکار نوشته نمی‌شود.**
2. **`lib/sample-data/index.ts` را نه ادیت کن و نه import** (ت۹). `buildLedger()` در خط ۲۳۴ از `sampleChartOfAccounts` می‌خواند و دو صفحهٔ دیگر که هنوز دمواند (`/accounting/ledgers`، `/accounting/trial-balance`) از آن ساخته می‌شوند. حذف یا تغییرش آن دو را می‌شکند.
3. **`Account` بُعد دفتر ندارد** (ت۱). درخت حساب بین همهٔ دفاتر مشترک است. `requireOrgId` بله، `requireBookSetId` نه — و اگر فکر کردی این اشتباه است، ت۱ را بخوان.
4. **`systemKey` را مولد پیش‌فرض پر می‌کند و UI آن را نشان می‌دهد ولی ویرایش‌پذیر نمی‌کند** (ت۸). حسابدار مجاز است کد و نام «درآمد فروش» را عوض کند؛ اجازه ندارد `systemKey = SALES_REVENUE` را از آن بگیرد، وگرنه `PostingRule` گام ۴ حسابش را پیدا نمی‌کند. یکتایی‌اش در سازمان قید دیتابیس است (کارت ۱)، ولی خطایش باید پیام فارسی داشته باشد نه استثنای Prisma.
5. **حداقل ~۱۰۰ ردیف در درخت تولیدی.** جدول امروز `SampleDataTable` بی‌صفحه‌بندی است؛ نمای جدولی واقعی باید صفحه‌بندی/جست‌وجوی سمت سرور داشته باشد، وگرنه سازمانی با کدینگ کامل و تفصیلی هر بار چند هزار ردیف را به مرورگر می‌فرستد.

> 🔬 **تست پذیرش این کارت طبق [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md) نوشته شده و بازنویسی شد (۱۴۰۵/۰۷/۰۴).** سه قاعده که در اجرای همین کارت اجباری‌اند: **(الف)** جریان را با `browser_batch` بزن و داخل batch با `ref` کلیک کن، نه با مختصات — یک جریان ۲۰نوبتی در ۲ نوبت جا می‌شود؛ **(ب)** برای خواندن («آیا این آیتم هست؟»، «این فیلد چه مقداری دارد؟») از `read_page`/`find` استفاده کن، **هرگز** اسکرین‌شات؛ **(ج)** سقف **۲** اسکرین‌شات، همیشه `scale: 0.5`، و فقط برای ادعای بصری. **پایداری داده را با `psql` اثبات کن، نه با نگاه‌کردن به صفحه** — دقیق‌تر است و یک نوبت می‌برد. تو **تست دود** می‌زنی (صفحه بالا می‌آید، console خطا ندارد)؛ اثبات جریان کامل کارِ `impl-verify` است.

**تست پذیرش:** روی **مرورگر**، `http://localhost:3007`. `featureAccounting` از قبل روی هر سه سازمان `true` است و ورودها در بند ۵ «محیط اجرا» آمده — **دوباره کشفشان نکن**. این کارت **دو** سازمان لازم دارد (تست زندهٔ ت۱۲): **لوازم‌التحریر نمونه** `admin@sample.local` و **آوین** `faezeh@aaween.local`، هر دو `ADMIN`:
1. `/accounting/chart-of-accounts` → حالت خالی با دعوت به «ایجاد کدینگ پیش‌فرض».
2. در سازمان **لوازم‌التحریر نمونه** (`admin@sample.local` — بند ۵ «محیط اجرا») نسخهٔ **استاندارد ایران** را بساز → **۳۶۴** سرفصل ساخته می‌شود، ده گروه (از `11` داراييهاي جاري تا `91` حساب‌های انتظامی) در درخت هست، نام‌ها **فارسی**اند («موجودی نقد و بانک»، نه `موجودي نقد و بانك`)، و اقدام «ایجاد کدینگ پیش‌فرض» دیگر فعال نیست. سپس روی سازمان دوم **آوین** (`faezeh@aaween.local`) نسخهٔ **تولیدی** را بساز → شش گروه با سرفصل‌های تولیدی (مواد اولیه، کار در جریان ساخت، کالای ساخته‌شده، سربار)، و **عرض کدش ۱/۲/۴ است** — دو سازمان با دو عرض کد هم‌زمان کار می‌کنند (تست زندهٔ ت۱۲).
3. سوییچ به نمای **جدولی** → همان داده، جست‌وجوی «بانک» در **هر دو** نما نتیجه می‌دهد و در نمای درختی والدهای نتیجه باز است.
4. یک معین تازه زیر یک کل بساز؛ همان کد را دوباره بزن → **پیام خطای فارسی**، نه ۵۰۰.
5. روی معین «مشتریان» بُعد تفصیلی «مشتری» را اجباری کن، رفرش → مانده است.
6. یک گروه را با فرزند حذف کن → اجازه نمی‌دهد یا غیرفعال می‌کند، و پیامش می‌گوید چرا.
7. نقش `OPERATOR` (`op-test@bazaar.local`): `/accounting/chart-of-accounts` → `redirect` به `/pos`. و `POST /api/accounts` **۴۰۳** را با **`curl`** اثبات کن نه با مرورگر (بخش ۵ [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md)؛ کوکی سشن با دستور بند ۵ «محیط اجرا»).
8. ⚠️ **کوئری‌ها را به سازمان مقید کن، وگرنه با اجرای موازی کارت ۴ و دو سازمانِ خودِ همین کارت عدد غلط می‌گیری** (کارت ۵ دو درخت در دو سازمان می‌سازد؛ یک `group by level` بی‌قید مجموع هر دو را می‌دهد و ۳۶۴ هرگز درنمی‌آید):
   ```bash
   docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d bazaar_db \
     -c "select level, count(*) from \"Account\"
         where \"organizationId\" = '80727180-0da7-48c8-bcf6-b1e34a90a013'
         group by level order by level;"
   ```
   → برای **لوازم‌التحریر نمونه** (استاندارد ایران): `GROUP`=۱۰ · `KOL`=۴۴ · `MOIN`=۳۱۰ (جمع ۳۶۴). کدها با **ارقام لاتین**.
   و برای **آوین** (تولیدی) همان کوئری با `f9cd248a-92cf-4594-9d56-eda52ffe7a48` → شش گروه و عرض کد ۱/۲/۴.
   و `select count(*) from "Account" where name ~ '[\u0643\u064A]';` → **صفر** (این یکی بی‌قید درست است — هیچ حرف عربی در **هیچ** نامی نباید باشد).

**این کارت `impl-verify` می‌خورد.**

**دامنهٔ کامیت:** فقط مسیرهای بالا. پیام: `feat(bazaar): سرفصل حساب‌ها — CRUD درختی و جدولی با کدینگ پیش‌فرض سه‌نسخه‌ای (فاز ۲۴ گام ۱)`
**وضعیت:** ✅ `c8a90024` — `impl-feature` (Sonnet). ⚠️ **سر سقف ۱۰۰ نوبت ماند و کارش را کامیت‌نشده رها کرد؛** با `SendMessage` و پرامپت «فقط این سه کار» ادامه داده شد (تلهٔ ۴ handoff، بار سوم در این فاز).

**راستی‌آزمایی مدیر (`BZR-M2`):** `card-audit.sh` پاک — هر ۲۰ فایل داخل مسیرهای کارت، هیچ‌چیز staged بیرون. چهار فایل ممنوعه مستقل چک شدند و **هیچ‌کدام در کامیت نیستند**: `lib/sample-data/index.ts` (ت۹) · `lib/api-helpers.ts` (کارت ۴) · `lib/accounting/**` (کارت ۲) · `config/menu.ts` (کارت ۳).

**شمارش‌هایی که کارگر گزارش کرد** (مستقل توسط `impl-verify` بازتولید می‌شوند، نه پذیرفته): لوازم‌التحریر نمونه `IRAN_STANDARD` → `GROUP=10, KOL=44, MOIN=310` (۳۶۴) با عرض ۲/۴/۶ · آوین `MANUFACTURING` → `GROUP=6, KOL=13, MOIN=27` (۴۶) با عرض ۱/۲/۴. **دو سازمان با دو عرض کد هم‌زمان — تست زندهٔ ت۱۲.** حرف عربی در نام: صفر.

⚠️ **شکافی که کارگر صادقانه اعلام کرد:** **تست دود مرورگری را نزد** (بار صفحه، console). به `impl-verify` سپرده شد، همراه با همهٔ ادعاهای UI: دو نما، جست‌وجو در هر دو، باز‌بودن مسیر والد در جست‌وجوی درختی، فونت mono و ارقام فارسی، صفحه‌بندی سمت سرور روی ۳۶۴ ردیف، و `redirect` نقش `OPERATOR`.

**انحراف گزارش‌شده:** (۱) 🐛 **یک باگ واقعی که با تست پیدا شد نه با بازرسی:** حذف سخت برگی که ردیف `AccountSubsidiaryBinding` داشت، با نقض FK از نوع `RESTRICT` در Postgres ۵۰۰ می‌داد. رفع شد با حذف bindingهای خودش در همان تراکنش. ✅ بالابردن کفِ کیفیت، و کارت پیش‌بینی‌اش نکرده بود. (۲) حسابی که `systemKey` دارد حذف سخت نمی‌شود بلکه غیرفعال می‌شود — چون `PostingRule` گام ۴ حساب را با `systemKey` پیدا می‌کند نه `id`، و از دست رفتن بی‌صدایش از گارد نوشته‌شدهٔ کارت بدتر است. ✅ سازگار با ت۸. (۳) `GET /api/accounts?view=tree` مقدار `Organization.chartVariant` را هم برمی‌گرداند تا کلاینت برای دانستن عرض سطوح (ت۱۲) به یک endpoint دوم نیاز نداشته باشد. ✅ (۴) اعتبارسنجی متقابل کد/والد در **سمت سرور**: API خودش کد والد مورد انتظار را از کد ارسالی مشتق می‌کند (`parentCodeOf`) و اگر والد انتخابی نخواند رد می‌کند، با پیام فارسی که کد مورد انتظار را نام می‌برد. الگوی `categories` این چک را نداشت؛ حساب‌ها لازمش دارند چون ناسازگاری کد و سلسله‌مراتب ابزار گام ۵ و ۸ را می‌شکند. ✅ (۵) `GET /api/accounts` و `/api/subsidiary-types` هم `requireAdmin` گرفتند، نه فقط `POST` که کارت خواسته بود — دادهٔ مالی نباید از مسیر `GET` به اپراتوری که از redirect صفحه رد شده لو برود. ✅ (۶) یک افزودنِ درجای «نوع تفصیلی تازه» در فیلد bindingها تا حسابدار به چهار نوع seed محدود نماند. ✅

**نکتهٔ کارگر دربارهٔ سند:** قید `RESTRICT` روی `AccountSubsidiaryBinding` در هیچ کارتی نوشته نشده بود و مسیر حذف را می‌بندد. اگر جدول دیگری همین سبک FK را کپی کند همان باگ را می‌گیرد → **ارزش یک بند در قراردادهای `docs/core/DATABASE_MIGRATIONS.md`. برای retro ثبت شد.**

---

## کارت ۶ — دورهٔ مالی جلالی، به‌ازای دفتر

**agent:** `impl-feature` · **موج ۴** (پس از کارت ۴)

**مالکیت:** `apps/bazaar/app/(protected)/accounting/fiscal-year/**` · `apps/bazaar/app/api/fiscal-years/**`

**کپی از:**
- `apps/bazaar/app/(protected)/accounting/fiscal-year/page.tsx` امروزی — قالب `PageShell` و گیت نقش؛ `ComingSoon` و دادهٔ نمونه‌اش برداشته می‌شود.
- الگوی CRUD کارت ۵ / `categories` برای لیست و فرم.
- `@atlas/persian-date` — `JalaliDatePicker` و `toJalali`/`jalaliToIso`/`getJalaliYear` (`packages/core/persian-date/src/index.ts`). **تاریخ جلالی در این مخزن از هسته می‌آید، بازنویسی نمی‌شود.** bazaar از قبل `@atlas/persian-date` را در `package.json` دارد.

**آنچه این کارت هست و آنچه نیست:**
- **هست:** تعریف دورهٔ مالی به‌ازای **دفتر فعال** (`requireBookSetId` کارت ۴) با عنوان و تاریخ شروع/پایان جلالی، انتخاب دورهٔ جاری، فهرست دوره‌ها، و اعتبارسنجی **همپوشانی نداشتن** دوره‌ها در یک دفتر.
- **نیست:** بستن حساب‌های موقت، سند اختتامیه/افتتاحیه، انتقال مانده. ⚠️ آن‌ها **گام ۸** هستند و باید **برگشت‌پذیر** باشند (تلهٔ ۱۲) — یک تاریخچه، نه یک فلگ (ت۱۰). اگر در این کارت دکمهٔ «بستن دوره» بسازی که فقط `status = CLOSED` بزند، تلهٔ ۱۲ را همین‌جا در کد کاشته‌ای. عنوان صفحه در منو «دورهٔ مالی و بستن حساب‌ها» است؛ بخش «بستن حساب‌ها» یک `ComingSoon` با `expectedSprint="۲۴"` می‌ماند.

**مهم — سه چیز:**

1. **`FiscalYear` هم `organizationId` دارد هم `bookSetId`.** دومی بُعد دفتر است، اولی مرز تنانت — **کنار هم، نه به‌جای هم** (قاعدهٔ ۷ بخش ۴ سند). هر کوئری هر دو را می‌گذارد. یک دفتر می‌تواند دورهٔ ۱۴۰۵ داشته باشد و دفتر دیگر همان سازمان دورهٔ ۱۴۰۵ جداگانه — و این درست است، چون همان چیزی است که تبدیل رسمی/غیررسمی رویش سوار می‌شود.
2. **اگر سازمان هیچ دفتری ندارد، صفحه باید به `/accounting/books` راهنمایی کند**، نه خطا بدهد و نه فرم خالی نشان بدهد. دورهٔ مالی بی‌دفتر معنا ندارد.
3. **تاریخ‌ها در دیتابیس `DateTime` میلادی‌اند و در UI جلالی.** `jalaliToIso` در مرز API. سال مالی ایران معمولاً ۱ فروردین تا ۲۹/۳۰ اسفند است ولی **قابل تنظیم** بماند (دورهٔ اول یک شرکت تازه‌تأسیس کوتاه است) — تاریخ شروع و پایان ورودی کاربرند، نه مشتق از سال.

> 🔬 **تست پذیرش این کارت طبق [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md) نوشته شده و بازنویسی شد (۱۴۰۵/۰۷/۰۴).** سه قاعده که در اجرای همین کارت اجباری‌اند: **(الف)** جریان را با `browser_batch` بزن و داخل batch با `ref` کلیک کن، نه با مختصات — یک جریان ۲۰نوبتی در ۲ نوبت جا می‌شود؛ **(ب)** برای خواندن («آیا این آیتم هست؟»، «این فیلد چه مقداری دارد؟») از `read_page`/`find` استفاده کن، **هرگز** اسکرین‌شات؛ **(ج)** سقف **۲** اسکرین‌شات، همیشه `scale: 0.5`، و فقط برای ادعای بصری. **پایداری داده را با `psql` اثبات کن، نه با نگاه‌کردن به صفحه** — دقیق‌تر است و یک نوبت می‌برد. تو **تست دود** می‌زنی (صفحه بالا می‌آید، console خطا ندارد)؛ اثبات جریان کامل کارِ `impl-verify` است.

**تست پذیرش:** روی **مرورگر**، `http://localhost:3007`، در سازمان **آوین** با `faezeh@aaween.local` (دفاتری که کارت ۴ ساخته همان‌جا هستند). ورودها در بند ۵ «محیط اجرا».
1. با سازمانی که هیچ دفتری ندارد (**لوازم‌التحریر نمونه** — کارت ۴ فقط در آوین دفتر ساخت) → صفحه به «دفاتر» راهنمایی می‌کند.
2. در دفتر غیررسمی، دورهٔ «۱۴۰۵» از ۱۴۰۵/۰۱/۰۱ تا ۱۴۰۵/۱۲/۲۹ بساز → در فهرست با تاریخ **جلالی** می‌آید و `OPEN` است.
3. دورهٔ دومی بساز که با اولی همپوشانی دارد → **پیام خطای فارسی**، رد می‌شود.
4. در سوییچر هدر به دفتر رسمی برو → فهرست دوره‌ها **خالی** است (دورهٔ دفتر غیررسمی این‌جا دیده نمی‌شود). همان‌جا دورهٔ ۱۴۰۵ رسمی بساز → هر دو دفتر دورهٔ خودشان را دارند.
5. `psql -c 'select "bookSetId", title, status from "FiscalYear";'` → دو ردیف با دو `bookSetId` متفاوت.
6. هیچ دکمهٔ فعالی که دوره را ببندد وجود ندارد؛ بخش «بستن حساب‌ها» `ComingSoon` است.

**دامنهٔ کامیت:** فقط مسیرهای بالا. پیام: `feat(bazaar): دورهٔ مالی جلالی به‌ازای دفتر (فاز ۲۴ گام ۱)`
**وضعیت:** ✅ `543a0403` — `impl-feature` (Sonnet). **تنها کارگر این فاز که سقف نوبت نخورد.**

**راستی‌آزمایی مدیر (`BZR-M2`):** `card-audit.sh` پاک — هر ۱۱ فایل داخل مسیرهای کارت. **ت۱۰ مستقل چک شد و حفظ شده:** `CLOSED` در کل مسیرهای کارت فقط به‌عنوان یک **تایپ** (`types.ts`) و یک **کامنت توضیحی** ظاهر می‌شود؛ هیچ مسیر نوشتنی برای `status`/`closedAt` وجود ندارد. یعنی تلهٔ ۱۲ این‌جا کاشته نشده.

**اثبات کارگر:** `vitest` **۲۶۰/۲۶۰** سبز (۹ تست تازهٔ همپوشانی) · `tsc --noEmit` صفر خطا · دو دفتر و دو دورهٔ «۱۴۰۵» در دو دفتر مختلف با `psql` تأیید شد (یکتایی **به‌ازای دفتر**، نه به‌ازای سازمان) · همپوشانی → `409` با پیام فارسی · انتخاب دورهٔ جاری در تراکنش دقیقاً یک `isActive` می‌گذارد · `OPERATOR` → `403` روی `POST` و `PATCH`.

**انحراف گزارش‌شده:** (۱) منطق همپوشانی به یک تابع **خالص و بی‌وابستگی** استخراج شد (`lib/overlap.ts` + `overlap.test.ts`) و route ردیف‌های دفتر را می‌آورد و همان تابع را صدا می‌زند — یعنی منطق تست‌پذیر و اسکوپ واقعی دیتابیس. ✅ دقیقاً آن‌چه کارت خواسته بود. (۲) «انتخاب دورهٔ جاری» یک `PATCH {isActive:true}` اختصاصی است که **هر شکل دیگری از payload را `422` می‌کند** — یعنی مسیر نوشتن `status` از ریشه بسته است، نه فقط پیاده‌سازی‌نشده. ✅ این محکم‌ترین شکل رعایت ت۱۰. (۳) یک نشانگر «دورهٔ مالی این دفتر» در صفحه، با همان کوئری‌کی سوییچر هدر (اشتراک کش) — تقویت دوبارهٔ ت۳ در سطح صفحه. ✅ (۴) `jalaliToIso` در مرز API به‌عنوان لایهٔ دفاعی، با اینکه `JalaliDatePicker` از سمت کلاینت ISO می‌دهد. ✅

**تغییر حالت بیرون مالکیت:** دو ردیف `BookSet` در **لوازم‌التحریر نمونه** از طریق API کارت ۴ ساخته شد (طبق دستور مدیر): `9e18f997-…` («دفتر غیررسمی نمونه») و `79b7ec71-…` («دفتر رسمی نمونه»)، به‌همراه چند ردیف `FiscalYear`. سازمان آوین و آتیلیس دست نخوردند.

---

## کارت ۷ (چوره) — رفع باگ برچسب سوییچر

**agent:** `impl-chore` · **وضعیت:** ✅ `fac5bd0d`

باگی که `impl-verify` کارت ۴ روی DOM واقعی پیدا کرد: بعد از **ساختن** دفتر تازه، برچسب دکمهٔ سوییچر هدر تا یک رفرش کامل به‌روز نمی‌شد، چون `useCreateBookSet` فقط `['bazaar-book-sets']` را invalidate می‌کرد و نه `['bazaar-active-book-set']` که خودِ سوییچر مصرف می‌کند.

**رفع:** یک ثابت `ACTIVE_BOOK_SET_KEY` در `book-switcher.tsx` صادر شد (جای رشتهٔ درجا) و در **هر چهار** mutation (`useCreateBookSet`, `useUpdateBookSet`, `useSetDefaultBookSet`, `useToggleBookSetActive`) invalidate شد — چون ویرایش و تغییر پیش‌فرض و فعال/غیرفعال هم دفتر فعال را عوض می‌کنند.

**راستی‌آزمایی مدیر:** ثابت یک‌بار صادر و هر چهار mutation پوشش داده شد؛ هیچ رشتهٔ تکراری نماند. ⚠️ کارگر صادقانه گفت **متن قبل/بعد دکمه را با DOM اثبات نکرد** (فقط با ردّ شبکه: `POST` بلافاصله `GET /api/book-sets/active` تازه می‌آورد) — سازمان تستش از قبل دفتر فعال داشت و رشتهٔ برچسب لازم نبود عوض شود. **این زیرچک «اثبات نشد» ثبت می‌شود.**

---

## آنچه گام ۱ نیست — تا کسی وسوسه نشود

| چیز | کجاست |
|---|---|
| `JournalEntry`/`JournalLine`، سند دستی، ارز و نرخ و مرکز هزینه **در سطح ردیف** | گام ۲. ⚠️ تلهٔ ۱۰: ستونی که آن‌جا روی **سطر** نباشد بعداً اضافه نمی‌شود |
| `ReportDefinition` و تراز ۲/۴/۶ ستونی | گام ۳. ⚠️ تلهٔ ۱۱: اولین گزارشی که دستی نوشته شود الگوی ۱۵۰ گزارش بعدی می‌شود |
| `PostingRule` و سند خودکار فاکتور | گام ۴ — `systemKey` (ت۸) همان چیزی است که این‌جا کاشته می‌شود تا آن‌جا کد hardcode نشود |
| `CostCenter` (مدل و CRUD) | گام ۲، همراه ردیف سند — بُعد مرکز هزینه روی **ردیف** است نه سند |
| پرکردن تفصیلی شناور از مشتری/تأمین‌کننده، `Customer` (فاز ۸) | گام ۵ — اسکیما و اتصالش در گام ۱ است (ت۶) |
| خزانه و چک · ابزار تبدیل بین دفاتر · صورت‌های مالی · بستن دورهٔ برگشت‌پذیر (+ ادغام با فاز ۱۷ گام ۵) · ارزش افزوده و مؤدیان · کنسول سلامت داده | گام ۶ تا ۱۰ |
| پوستهٔ کلاسیک منو-محور با میانبر `Alt+n` | **فاز ۲۵**، نه این فاز. یک معماری اطلاعات، دو پوسته |
| فاز ۱۷ گام ۵ به‌صورت مستقل | **ساخته نمی‌شود** — بخش ۹ ردیف ۸ سند آن را در گام ۸ همین فاز ادغام کرده. فاز ۱۶ مستقل است و دست نمی‌خورد |
| محاسبهٔ راس · دفتر قسط · LIFO · کالای امانی · پخش مویرگی | تصمیم‌نشده (بخش ۲-۱۵) — در کارت نمی‌آید |

---

## کارت ۸ (چوره‌ی محیط) — فیکسچر کاربران dev: یک کاربر مستند به‌ازای هر نقش

**agent:** `impl-feature` · **موج ۵** · **تصمیم سعید ۱۴۰۵/۰۷/۰۶** — این کارت یک قاعدهٔ
قبلی را **عوض می‌کند**.

🔴 **بند ۴ «محیط اجرا» می‌گفت «هرگز رمز را در هیچ فایل مخزن ننویس». سعید صریحاً این را
برای کاربرهای dev برداشت:** «برای هر نقش یک یوزر و پسورد درست کن و در مستندات بگذار که
قابل استفاده باشه برای همه و گیج کننده نباشه». دلیلش: نبودِ رمزِ مستند **سه نشست پشت سر هم**
را گاز گرفت (`BZR-M1`، `BZR-M2` ~۵۰k، و `BZR-M3` که بدون آن نمی‌توانست بازبین کارت ۶ را
واگذار کند). ⚠️ این معافیت **فقط** برای این پنج حساب dev روی `localhost` است. هیچ ربطی به
`NEXTAUTH_SECRET` یا کلیدهای API ندارد و آن‌ها همچنان هرگز کامیت نمی‌شوند.

**مالکیت:** `packages/core/database/prisma/bazaar/seed-dev-users.ts` (تازه) ·
`packages/core/database/package.json` (فقط **یک** ردیف script) · `docs/bazaar/DEV_LOGINS.md` (تازه) ·
`docs/bazaar/features/multi-tenant-and-org-switch.md` (فقط خطوط ~۱۰۶–۱۰۹)

**مالک نیست:** `seed.ts`، `seed-prod.js`، `add-tenant.ts` — **هیچ‌کدام را دست نزن.**
🔴 `seed-prod.js` به `docker/prod/entrypoint.sh` وصل است؛ کاربر dev نباید هرگز از مسیر
production ساخته شود. اسکریپت تازه فقط دستی اجرا می‌شود و در هیچ entrypoint ای نمی‌نشیند.

**حالت امروز dev (مدیر با `psql` گرفت، دوباره کشفش نکن):**

| ایمیل | نقش | سازمان | نکته |
|---|---|---|---|
| `saeed@aaween.local` | `SUPER_ADMIN` | آوین | **نگه‌دار** (دستور سعید) |
| `faezeh@aaween.local` | `ADMIN` | آوین | **نگه‌دار** (دستور سعید) · ۳ دفتر + دوره‌های مالی |
| `admin@sample.local` | `ADMIN` | لوازم‌التحریر نمونه | **۳۶۴ سرفصل + ۲ دفتر** — تنها شاهد زندهٔ ت۱۲ |
| `op-test@bazaar.local` | `OPERATOR` | آتیلیس | تست نقش |
| `admin@bazaar.aatilis.ir` | `SUPER_ADMIN` | آتیلیس | `isActive = false` — همین بود که `BZR-M2` را گیج کرد |

`Role` سه مقدار دارد و بس: `SUPER_ADMIN` · `ADMIN` · `OPERATOR`
(`packages/core/database/prisma/bazaar/schema.prisma:12`). هش `bcryptjs`، cost **۱۰**.

**آنچه باید بکنی — و آنچه عمداً نباید:**

1. **هیچ کاربری را حذف نکن، و هیچ سازمانی را هم.** ⚠️ `admin@sample.local` مالک درخت
   ۳۶۴ردیفی است و این مخزن یک باگ تأییدشدهٔ FK از نوع `RESTRICT` روی جدول‌های حسابداری
   دارد (`RETRO-NOTES.md` بند ۳) — حذف کاربر یا `500` می‌دهد یا شاهد ت۱۲ را می‌برد.
   حذف و یکدست‌کردن نام‌ها با **پاک‌سازی دادهٔ حسابداری بعد از retro** یکجا انجام می‌شود،
   نه این‌جا. اگر وسط کار وسوسه شدی، این بند را دوباره بخوان.
2. **یک رمز واحد برای هر پنج حساب ست کن** (idempotent `upsert` روی فیلد رمز، بقیهٔ فیلدها
   دست‌نخورده). رمز را **خودت انتخاب کن**: حداقل ۱۲ کاراکتر، و چیزی که در لاگ قابل تشخیص
   باشد که dev است. **`Test1234!` را استفاده نکن** — لاگ یک تست گذشته است و کار نمی‌کند.
3. **`admin@bazaar.aatilis.ir` را `isActive = true` کن.** غیرفعال‌بودنش عمدی نبود و یک
   نشست را سوزاند.
4. **یک کاربر تازه بساز — و فقط همین یکی:** `admin-atilis@dev.local`، نقش `ADMIN`، سازمان
   **آتیلیس**. 💡 **چرا لازم است:** آتیلیس تنها سازمانی است که **صفر دفتر** دارد، و
   ادعای **(ه)** کارت ۴ («رفتار سوییچر در حالت صفر دفتر») بدون یک `ADMIN` در یک سازمان
   بدون دفتر قابل اثبات نیست — `OPERATOR` سوییچر را از اصل نمی‌بیند. لوازم‌التحریر نمونه
   دیگر این حالت را ندارد (کارگر کارت ۶ دو دفتر در آن ساخت).
5. **`featureAccounting` هر سه سازمان را `true` نگه دار** (همین حالا هست — خرابش نکن).

**`docs/bazaar/DEV_LOGINS.md` — چه چیزی در آن باشد:**
- جدول شش‌ردیفی: ایمیل · رمز · نقش · سازمان · `organizationId` · «برای چه حالتی بهترین است»
- 🔴 یک هدر هشدار در **اول** فایل: این حساب‌ها **فقط `localhost` dev**، هرگز روی هیچ سروری،
  و اسکریپتشان در هیچ entrypoint ای وصل نیست.
- قراردادهای ورود که نباید دوباره کشف شوند: provider `password` (نه `credentials`)، فیلد
  **`identifier`** (نه `email`)، کوکی `next-auth.session-token` (نه `authjs.*`)، پورت `3007`.
- دستور `curl` اثبات ورود (از بند ۵ «محیط اجرا» بردار، با رمز واقعی پرش کن).
- دستور بازتولید: نام script تازه‌ای که در `package.json` اضافه می‌کنی.
- ⚠️ **شناسه‌های سازمان را از `psql` بگیر، از این pack کپی نکن** — بند ۵ ممکن است کهنه باشد.

**`multi-tenant-and-org-switch.md` خطوط ~۱۰۶–۱۰۹:** رشتهٔ `Test1234!` را بردار و جایش یک
ارجاع به `DEV_LOGINS.md` بگذار. **هیچ خط دیگری از آن فایل را دست نزن.**

**تست پذیرش — سه مرحله، بدون مرورگر** (درس بند ۱-الف `RETRO-NOTES.md`: تست پذیرش کارگرِ
سازنده حداکثر سه مرحله):
1. اسکریپت را **دو بار** اجرا کن → بار دوم هم سبز، صفر خطا (idempotent).
2. `psql` → شش کاربر، `isActive = true` برای هر شش، و `admin-atilis@dev.local` در آتیلیس
   با نقش `ADMIN`.
3. `curl` بند ۵ «محیط اجرا» را برای **هر سه نقش** بزن (`saeed@aaween.local`،
   `admin-atilis@dev.local`، `op-test@bazaar.local`) → هر سه `set-cookie:
   next-auth.session-token=ey...`. ⚠️ شکست هم `302` می‌دهد ولی **بدون** کوکی، پس به کد
   وضعیت تنها اعتماد نکن.

**دیوارهای محیط:** بند ۱ «محیط اجرا» — هیچ `pnpm exec`/`pnpm --filter` داخل کانتینر.
اسکریپت TypeScript را با باینری مستقیم بزن، مثل خود `db:seed:bazaar`. `psql` هم با
`docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d bazaar_db`.

**کامیت:** روی `main`، **هرگز branch نساز** (چکاوت مشترک است). فقط چهار مسیر بالا،
هرگز `git add -A`. پیام:
`feat(bazaar): فیکسچر کاربران dev با ورودهای مستند به‌ازای نقش (فاز ۲۴)`

---

## کارت ۹ (بازبینی) — پنج ادعای باقی‌ماندهٔ گام ۱

**agent:** `impl-verify` · **موج ۶** · نوشتهٔ `BZR-M4` ۱۴۰۵/۰۷/۰۷

**هیچ فایلی را ادیت نمی‌کنی و هیچ کامیتی نمی‌زنی.** خروجی این کارت **متن** است.

🔴 **چهار ادعا قبلاً CONFIRMED شده‌اند — دوباره اثباتشان نکن و وقتشان را نگیر:**
کارت ۶ گام‌های **۱، ۵، ۶** و کارت ۴ ادعای **(ه)**. جدول حکم در
[`HANDOFF.md`](./HANDOFF.md) است. اگر خودت را در حال چک‌کردن یکی از این چهار دیدی، متوقف شو.

**پنج ادعای باز، به ترتیبی که باید بزنی (ارزان به گران):**

| # | ادعا | ابزار | سازمان / کاربر |
|---|---|---|---|
| ۱ | کارت ۴ **(و)** — `OPERATOR` روی `POST /api/book-sets/active` **۴۰۳** می‌گیرد | `curl` تنها | آتیلیس · `op-test@bazaar.local` |
| ۲ | کارت ۴ **(د)** — دفتر غیرفعال‌شده از سوییچر هدر می‌رود؛ اگر دفتر فعال بود به پیش‌فرض برمی‌گردد و **۵۰۰ نمی‌دهد** | `curl` + یک `find` | آوین · `faezeh@aaween.local` |
| ۳ | کارت ۶ گام **۲** — ساخت دورهٔ «۱۴۰۵» از ۱۴۰۵/۰۱/۰۱ تا ۱۴۰۵/۱۲/۲۹ با تاریخ جلالی؛ در فهرست **جلالی** و `OPEN` | مرورگر (`browser_batch` + `ref`) | آوین · `faezeh@aaween.local` |
| ۴ | کارت ۶ گام **۳** — دورهٔ همپوشان **رد** می‌شود با **پیام خطای فارسی** | همان جریان | همان |
| ۵ | کارت ۶ گام **۴** — انزوای دوره‌ها **به‌ازای دفتر** در UI: بعد از سوییچ به دفتر دیگر، دورهٔ دفتر قبلی دیده نمی‌شود | همان جریان | همان |

⚠️ **تصحیح نسبت به `HANDOFF.md`:** آن‌جا برای ادعای (و) ایمیل `operator@dev.local` نوشته
شده — **غلط است**. کاربر `OPERATOR` واقعی `op-test@bazaar.local` است
([`DEV_LOGINS.md`](../../DEV_LOGINS.md) منبع حقیقت است).

**ورود:** [`docs/bazaar/DEV_LOGINS.md`](../../DEV_LOGINS.md) — شش کاربر، رمز، قراردادها
(`identifier` نه `email` · کوکی `next-auth.session-token` · پورت `3007`) و دستور `curl`.
**رمز را کشف نکن، از آن فایل بردار.** `db` بالا و سالم است (مدیر ۱۴۰۵/۰۷/۰۷ چک کرد).

**🔴 قاعدهٔ خروجی — این مهم‌ترین بند کارت است.**
دو بازبین پشت سر هم (`BZR-M2` و `BZR-M3`) هر کدام ~۱۲۴k سوزاندند و **هیچ شاهدی ندادند**
تا وقتی به‌شان گفته شد «هیچ ابزاری صدا نزن، فقط بنویس». پس:

> **به‌محض اینکه هر ادعا را اثبات یا رد کردی، همان نوبت یک خط بنویس** — `#N` · `CONFIRMED`
> یا `REFUTED` یا `BLOCKED` · و شاهد عینی (کد وضعیت، رشتهٔ دقیق روی صفحه، خروجی `psql`).
> گزارش را برای آخر **نگه ندار**. اگر دو نوبت پشت سر هم بدون نوشتن یک خط گذشت، خودت
> متوقف شو و همان لحظه هر پنج ادعا را با وضعیت فعلی‌شان بنویس.

**بودجه:** سقف **۲۵** نوبت مرورگری (§۴ [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md)).
سقف **۲** اسکرین‌شات، همیشه `scale: 0.5`، فقط برای ادعای بصری. برای خواندن
(«این آیتم هست؟»، «این فیلد چه مقداری دارد؟») **هرگز** اسکرین‌شات — `read_page`/`find`.
جریان را با `browser_batch` بزن و **داخل batch با `ref` کلیک کن، نه با مختصات**.
پایداری داده را با `psql` اثبات کن، نه با نگاه‌کردن به صفحه.

**دو تلهٔ اندازه‌گیری‌شده که خودِ بازبین‌های قبلی در آن افتادند:**
1. 🔴 **یک هویت در یک زمان.** بازبین قبلی تب دوم باز کرد و با کاربر دیگری وارد شد — کوکی
   **هر دو تب** عوض شد. اگر باید نقش عوض کنی، **همان تب** را استفاده کن و `tabId` را در
   **هر** فراخوانی مرورگری صریح بده (§۵ج `BROWSER_TESTING.md`). هیچ‌وقت `signout` نزن.
2. **ادعای (و) مرورگر نمی‌خواهد.** یک `curl` است و یک نوبت. اول همان را بزن و خطش را
   بنویس — تا اگر بقیه گیر کرد، دست‌کم یک ادعا بسته شده باشد.

**➕ یک مشاهدهٔ اضافی که هزینه‌ای ندارد و مدیر لازمش دارد (کارت ۱۰):**
حین ادعای #۳ ناچاری `JalaliDatePicker` را برانی. **دقیقاً و لفظاً** ثبت کن: (الف) روی چه
چیزی کلیک کردی — متن سلول روز و اگر ممکن بود `aria-label` یا `data-*` همان سلول، **قبل**
از کلیک؛ (ب) بعد از کلیک، مقدار فیلد ورودی چه شد؛ (ج) بعد از submit موفق، `psql` چه
`startDate` ای نشان می‌دهد. **این را به‌عنوان یک باگ اعلام نکن** — فقط سه واقعیت را
بنویس. قضاوتش با مدیر است و نیمهٔ دیگرش در کارت ۱۰ است.
⚠️ اگر `left_click(ref)` روی تقویم به‌جای انتخاب روز **ناوبری صفحه** کرد، استثنای Radix
(§۲ قاعدهٔ ۳) اجازهٔ dispatch دستی pointer event را می‌دهد — ولی آن‌وقت **اجباراً** باید
تأیید کنی کدام سلول واقعاً فعال شد (`aria-selected` یا تغییر محتوای واقعی)، نه اینکه
«کلیک خطا نداد». نبودِ همین تأیید بود که گزارش قبلی را غیرقابل‌استناد کرد.

**حالت داده — دست نزن:** آتیلیس **۰** دفتر (فیکسچر حالت صفر)، آوین **۳**، لوازم‌التحریر
نمونه **۲** دفتر + **۳۶۴** سرفصل + **۴** دورهٔ مالی (تنها شاهد زندهٔ ت۱۲، بازسازی‌اش گران
است). **SQL پاک‌سازی بند ۵ «محیط اجرا» را اجرا نکن** — نه در شروع، نه در پایان. ردیف‌هایی
که خودت برای تست می‌سازی در **آوین** بمانند و اشکالی ندارد.

**نتیجه (`BZR-M4`، ۱۴۰۵/۰۷/۰۷):** دو ادعا بسته شد، یکی **رد** شد، دو تا معلق ماندند تا
کارت ۱۱.

| ادعا | حکم | شاهد |
|---|---|---|
| #۱ کارت۴ **(و)** | ✅ **CONFIRMED** | `POST /api/book-sets/active` با `op-test@bazaar.local` → `403` + `{"error":"دسترسی ممنوع — این عملیات نیاز به نقش مدیر دارد"}` |
| #۲ کارت۴ **(د)** | ✅ **CONFIRMED** | `PATCH {isActive:false}` → `200` (نه ۵۰۰)؛ `GET active` بعدش به پیش‌فرض برگشت؛ و `read_page` روی سوییچر **زندهٔ** هدر فقط «دفتر غیررسمی» و «دفتر سوم آزمایشی» را داشت — «دفتر رسمی ۱۴۰۵» **نبود**. (قوی‌تر از آنچه کارت خواسته بود: هم `curl` هم DOM) |
| #۳ کارت۶ گام۲ | 🔴 **REFUTED** → ✅ **CONFIRMED بعد از کارت ۱۱** | **قبل از رفع:** کلیک **واقعی** روی `ref` (نه pointer event مصنوعی) روی «شنبه فروردین ۰۱ ۱۴۰۵» → فیلد `۱۴۰۴/۱۲/۲۹`؛ فرم submit شد و `psql` → `startDate = 2026-03-20`. **بعد از رفع (`1abb60ae`) + hard reload:** همان دو کلیک → `۱۴۰۵/۰۱/۰۱` و `۱۴۰۵/۱۲/۲۹`؛ `psql` → `startDate = 2026-03-21`، `endDate = 2027-03-20` — **هر دو دقیقاً درست**؛ فهرست UI هم `۱۴۰۵/۰۱/۰۱ تا ۱۴۰۵/۱۲/۲۹ · باز · دورهٔ جاری`. 💡 **این تنها اثبات سرتاسری رفع کارت ۱۱ از مسیر واقعی کاربر است.** |
| #۴ کارت۶ گام۳ | ✅ **CONFIRMED** (هم API هم UI) | `POST /api/fiscal-years` با بازهٔ داخل دورهٔ موجود → **`409`** با پیام فارسی؛ و در UI بعد از submit فرم با بازهٔ `۱۴۰۵/۰۷/۰۱`–`۱۴۰۵/۰۷/۱۰` یک توست خطا با متن دقیق **«این بازه با دورهٔ «1405» همپوشانی دارد»** ظاهر شد و فهرست دوره‌ها بدون تغییر ماند. |
| #۵ کارت۶ گام۴ | ✅ **CONFIRMED (API)** · نیمهٔ UI **NOT PROVEN** | با دفتر فعال `THIRD-1` (صفر دوره): `GET /api/fiscal-years` → `{"success":true,"data":{"items":[]}}`. و **شاهد تقابلی** که ادعا را قوی می‌کند: قبل از سوییچ همان endpoint ردیف «1405» با `bookSetId` دفتر پیش‌فرض را می‌داد، و بعد از برگرداندن دفتر فعال **دوباره** داد — پس آرایهٔ خالی **فیلتر واقعی به‌ازای دفتر** بود، نه یک endpoint مرده. حالت با `psql` برگردانده و مستقل توسط مدیر تأیید شد. |

**جمع‌بندی: هر ۹ ادعا در سطح API/داده بسته شد.** تنها شکاف باقی: **نیمهٔ UI ادعای #۵**
(اینکه فهرست خالی در صفحه هم دیده شود). طبق §۵ب [`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md)
جریان کلیکی به **تست مرورگری جامع انتهای فاز** منتقل می‌شود، و کارت Playwright (کارت اول
فاز ۲۵) همان چیزی است که این دسته ادعا را تکرارپذیر می‌کند. **این شکاف عمداً باز ثبت
می‌شود، نه به‌عنوان «تأییدشده».**

### بند تکمیلی — مسیر دقیق #۴ و #۵ (نوشتهٔ `BZR-M4` برای بستن گام ۱)

🔴 **این دو ادعا تقریباً کاملاً با `curl` اثبات می‌شوند.** مرورگر فقط برای **یک** چیز لازم
است: اینکه پیام/فهرست واقعاً در UI **سطح می‌آید**. پلهٔ ۳ نردبان قبل از پلهٔ ۵.

**گام ۰ — حالت را بگیر (یک `psql`، و همان را در گزارش بنویس):**
```sql
select bs.id, bs.name, bs."isDefault", bs."isActive",
       fy.id, fy.title, fy."startDate", fy."endDate"
from "BookSet" bs left join "FiscalYear" fy on fy."bookSetId" = bs.id
where bs."organizationId" = 'f9cd248a-92cf-4594-9d56-eda52ffe7a48' order by bs.name;
```
دورهٔ «۱۴۰۵» با `startDate = 2026-03-21` / `endDate = 2027-03-20` باید در **یکی** از دفاتر
آوین باشد. **کدام دفتر است را یادداشت کن** — بقیهٔ مسیر به آن وابسته است.

**#۴ — رد همپوشانی:** کوکی سشن `faezeh@aaween.local` را با دستور `DEV_LOGINS.md` بگیر، بعد
در **همان دفتری** که دورهٔ ۱۴۰۵ را دارد یک دورهٔ همپوشان بساز:
`POST /api/fiscal-years` با بازهٔ داخل ۱۴۰۵ (مثلاً `2026-09-01` تا `2027-01-01`).
→ انتظار: **`409`** و یک پیام **فارسی**. **رشتهٔ دقیق پیام را در گزارش بنویس.**
سپس **یک** `read_page` روی `/accounting/fiscal-year` بعد از تلاش همپوشان در فرم، تا ثابت شود
پیام در UI هم دیده می‌شود (نه فقط در بدنهٔ API). اگر فرم را نتوانستی برانی، `curl` را
`CONFIRMED` بنویس و بند UI را صریح `PARTIAL` بنویس — **نه `CONFIRMED`**.

**#۵ — انزوای دوره‌ها به‌ازای دفتر:**
`POST /api/book-sets/active` با `bookSetId` دفتر **دیگر** → `200`.
⚠️ **تصحیح `BZR-M4` (بازبین این خطا را گرفت):** در آوین **دو** دفتر صفر-دوره وجود دارد و
یکی‌شان غیرفعال است. دفتر درست برای این تست `4bbd2694-1052-4cd5-84cf-66e8c22841ac`
(`THIRD-1`، «دفتر سوم آزمایشی»، `isActive = t`) است. دفتر `ffe185c3-…` («دفتر رسمی ۱۴۰۵»)
`isActive = f` است و **درست** `422 این دفتر غیرفعال است` می‌دهد — این نقص محصول نیست،
گارد کارت ۴ است. «همان که دوره ندارد» دفتر را یکتا مشخص نمی‌کرد.
بعد `GET /api/fiscal-years` با همان کوکی → **نباید** دورهٔ ۱۴۰۵ دفتر اول را داشته باشد
(آرایهٔ خالی یا بدون آن ردیف). این قوی‌ترین شکل ادعاست چون خودِ فیلتر `bookSetId` را می‌زند.
سپس **یک** `read_page` روی `/accounting/fiscal-year` → فهرست خالی/بدون آن دوره.

⚠️ **بعد از تمام‌شدن، دفتر فعال را به دفتر پیش‌فرض برگردان** تا حالت را برای کس دیگری خراب
نگذاری. و SQL پاک‌سازی سراسری بند ۵ را **اجرا نکن**.

⚠️ **تصحیح یک نتیجه‌گیری اشتباه دو نشست:** `BZR-M3` و `BZR-M4` هر دو از `psql` نتیجه گرفتند
«باگ به دیتابیس نرسیده». **غلط بود** — آن کوئری ردیف‌های **seed** را می‌دید که از مسیر
`value + 'T12:00:00'` (خط ۴۰) می‌آیند و **مصون**اند. مسیر UI مصون نیست. درس: «دادهٔ موجود
درست است» چیزی دربارهٔ **مسیر نوشتن** نمی‌گوید؛ ردیفی را چک کن که از همان جریان تست آمده.

💡 **و یک تأیید برای پروتکل:** این بازبین هم مثل دو بازبین قبلی در ۶۰ نوبت / ۱۲۵k هیچ
نداد، و بعد از پیام «هیچ ابزاری صدا نزن، فقط بنویس» **در صفر فراخوانی ابزار** هر پنج خط را
داد. **سه از سه.** دیگر یک حدس نیست.

**وضعیت:** ✅ سه ادعا بسته (#۱ ✅، #۲ ✅، #۳ 🔴 رد) · #۴ و #۵ در جریان بعد از کارت ۱۱

---

## کارت ۱۰ — گزارش `JalaliDatePicker`: **محتمل، نه تأییدشده** — ریشه‌یابی ایستا

**agent:** `impl-verify` (read-only) · **موج ۶، موازی با کارت ۹** · نوشتهٔ `BZR-M4`

**هیچ فایلی را ادیت نمی‌کنی، هیچ کامیتی نمی‌زنی، و 🔴 هیچ مرورگری باز نمی‌کنی.**
نیمهٔ تجربی این سؤال در کارت ۹ است و مرورگر بین نشست‌های موازی مشترک است (§۵ج
[`BROWSER_TESTING.md`](../../../core/ops/BROWSER_TESTING.md)) — اگر مرورگر باز کنی کوکی
بازبین کارت ۹ را خراب می‌کنی. این کارت **فقط خواندن کد** است.

**گزارش خامی که باید داوری شود:** یک بازبین گفت کلیک روی «فروردین ۰۱ ۱۴۰۵» در
`JalaliDatePicker` فیلد را `۱۴۰۴/۱۲/۲۹` نشان می‌دهد (یک روز عقب)، دو بار تکرار شد.

🔴 **چرا این هنوز یک باگ نیست:**
- مدیر با `psql` چک کرد: ردیف‌های موجود «۱۴۰۵» `startDate = 2026-03-21` دارند که **دقیقاً**
  ۱۴۰۵/۰۱/۰۱ است، و «۱۴۰۳» هم `2024-03-20` که درست است. **به دیتابیس نرسیده.**
- بازبین تقویم را با pointer event **مصنوعی** راند — و خودش گفت **نه سورس picker را خواند
  و نه کلیک روی سلول اشتباه را رد کرد**.
→ **این را به‌عنوان باگ اعلام نکن.** کار تو این است که بگویی آیا در **کد** چنین چیزی
ممکن است یا نه.

**سه مرحله، به همین ترتیب:**

1. **کدام تبدیل‌ها در مسیرند؟** سورس را بخوان و زنجیرهٔ «کلیک روی سلول روز → مقدار نمایشی
   فیلد → مقداری که به فرم/API می‌رود» را خط‌به‌خط دربیاور:
   `packages/core/persian-date/src/` (به‌ویژه `format.ts` و `jalaliToIso`/`toJalali`) و
   خود کامپوننت `JalaliDatePicker` (هرجا که هست — `packages/core/ui` یا
   `packages/core/persian-date`؛ پیدایش کن، حدس نزن).
2. **نمایشی است یا ذخیره‌شده؟** مشخص کن off-by-one — **اگر** وجود داشته باشد — در کدام
   حلقه می‌افتد: (الف) فقط در رشتهٔ نمایشی فیلد، (ب) در مقداری که ذخیره می‌شود، (ج) هیچ‌کدام.
   💡 **مظنون اصلی را از اول بررسی کن:** تبدیل بین `Date` محلی و UTC. `2026-03-21T00:00:00Z`
   در یک منطقهٔ زمانی با آفست مثبت (تهران `+03:30`) وقتی با متدهای **محلی** (`getDate`)
   خوانده شود همان روز است، ولی `2026-03-21T00:00:00` **محلی** که به ISO/UTC تبدیل شود
   `2026-03-20T20:30:00Z` می‌شود — و اگر جایی فقط بخش تاریخِ رشتهٔ UTC برداشته شود، **دقیقاً**
   یک روز عقب می‌افتد و **دقیقاً** ۱۴۰۴/۱۲/۲۹ می‌دهد. چک کن این الگو در مسیر هست یا نه.
   اگر هست، **خط دقیق** را بده؛ اگر نیست، صریح بگو نیست.
3. **حکم، با شماره خط.** یکی از این سه، نه بیشتر:
   - `REAL` — فایل و **شمارهٔ خط** دقیق، و اینکه نمایشی است یا ذخیره‌شده، و اینکه تحت چه
     شرطی می‌زند (منطقهٔ زمانی؟ فقط اولین روز سال؟).
   - `NOT-REPRODUCIBLE-IN-CODE` — مسیر تبدیل درست است؛ محتمل‌ترین توضیحِ گزارش چیست
     (مثلاً کلیک روی سلولِ روزِ ماه قبل که تقویم‌ها در ردیف اول نشان می‌دهند).
   - `UNDECIDABLE` — و **چه چیزی کم داری** (یک جملهٔ مشخص، نه «اطلاعات بیشتر»).

**چرا اهمیت دارد:** اگر `REAL` باشد یک `impl-chore` **روی هسته** است و **هر اپی که
`JalaliDatePicker` دارد** را می‌زند، نه فقط bazaar. اگر نباشد، با اعلامش یک باگ خیالی را
در شش اپ دنبال می‌کنیم. **هر دو خطا گران‌اند — برای همین حکم سه‌حالته است، نه دوحالته.**

**خروجی:** حداکثر **۱۵ خط** متن. سه مرحله، هر کدام چند خط، و حکم آخر با شماره خط.
یک تست `vitest` موجود یا تازه اگر چیزی را ارزان اثبات می‌کند **اجرایش کن** (پلهٔ ۱ نردبان،
ارزان‌ترین پله) — ولی فایل تازه **کامیت نکن**، فقط نتیجه را گزارش کن.

**نتیجه: حکم `REAL`** — و مدیر دو خط کلیدی را مستقل راستی‌آزمایی کرد.
خط **۸۶** `greg.toISOString().split('T')[0]` یک **تاریخ تقویمی** را از مسیر UTC عبور می‌داد.
ساعت از کتابخانه می‌آمد و روی **فیلد خالی** «الان» بود؛ در تهران (`+03:30`) هر ساعت محلی
کمتر از آفست → `toISOString()` **روز قبل**. خط **۴۰** (`value + 'T12:00:00'`) توضیح می‌دهد
چرا فیلد پرشده و ردیف‌های seed مصون بودند. راستی‌آزمایی مدیر: هر دو خط عیناً همان‌اند و
میزبان در لحظهٔ بازبینی `+0330` و ساعت `00:58` بود — **یعنی بازه فعال بود**.

**سه شاهد مستقل که همدیگر را تأیید کردند:** تحلیل ایستا (این کارت) · دو خط سورس + منطقهٔ
زمانی میزبان (مدیر) · کلیک واقعی + `psql` (کارت ۹ ادعای #۳). → کارت ۱۱.

**وضعیت:** ✅ حکم داده شد — `REAL`، با شمارهٔ خط

---

## کارت ۱۱ (چوره روی **هسته**) — off-by-one در `JalaliDatePicker`

**agent:** `impl-chore` · **موج ۷** · نوشتهٔ `BZR-M4` ۱۴۰۵/۰۷/۰۷ · **حکم کارت ۱۰: `REAL`**

🔴 **این باگ فقط bazaar نیست.** کامپوننت در `packages/core/persian-date` است، از
`packages/core/ui` هم re-export می‌شود، و **etebar در ۱۱ فرم** مصرفش می‌کند (ثبت‌نام پرسنل،
قرارداد، اقساط، هزینه، پروموشن، معرفی‌نامه، درخواست خرید). یعنی یک باگ **درستیِ داده** در
اپی که روی سرور بالاست.

**مالکیت:** `packages/core/persian-date/src/jalali-date-picker.tsx` **و بس** (+ یک فایل تست
اگر بند ۳ می‌گوید). 🔴 **هیچ فایلی در `apps/**` را دست نزن** — نه bazaar، نه etebar. مصرف‌کننده‌ها
درست‌اند؛ خودِ کامپوننت غلط است.

**ریشه — مستقل تأیید شد (کارت ۱۰ + راستی‌آزمایی مدیر). دوباره کشفش نکن:**
خط **۸۵–۸۶**: `const greg = next.toDate()` بعد `greg.toISOString().split('T')[0]`.
یک **تاریخ تقویمی** از مسیر UTC عبور داده می‌شود. در هر منطقهٔ زمانی با آفست **مثبت**
(تهران `+03:30`)، اگر ساعتِ آن `Date` کمتر از آفست باشد، `toISOString()` **روز قبل** را
می‌دهد. ساعت از کتابخانه می‌آید و روی **فیلد خالی** «الان» است — پس بین `00:00` و `03:29`
تهران هر روزی که انتخاب شود یکی عقب ذخیره می‌شود. ۱۴۰۵/۰۱/۰۱ → `2026-03-20` → نمایش
`۱۴۰۴/۱۲/۲۹`. **دقیقاً همان گزارش اولیه.**
⚠️ فیلدی که **از قبل مقدار دارد** مصون است، چون خط ۴۰ با `value + 'T12:00:00'` می‌سازدش —
و همین توضیح می‌دهد چرا ردیف‌های seed در دیتابیس درست بودند و مدیر اول گزارش را رد کرد.

**رفع — دو خط، و 🔴 `toISOString()` را نگه ندار:**
تاریخ تقویمی باید از **اجزای تقویم** فرمت شود، نه از تبدیل به UTC. مثلاً
`next.convert(gregorian).format('YYYY-MM-DD')`. تثبیت ساعت روی ۱۲ (`next.set({hour: 12})`)
هم **علامت را پنهان می‌کند** ولی همان مسیر UTC را نگه می‌دارد؛ اگر آن را انتخاب کردی دلیلش
را بنویس. **معیار درستی این است که خروجی به ساعت و منطقهٔ زمانی هیچ وابستگی نداشته باشد.**

**تست پذیرش — سه مرحله:**
1. اثبات باگ **قبل** از رفع و درستی **بعد** از رفع، با منطقهٔ زمانی **اجباری**:
   `TZ=Asia/Tehran` و ساعت محلی داخل بازهٔ خطا. خروجی هر دو حالت را در گزارش بگذار.
   💡 همین الآن (`00:58` تهران، آفست `+0330`) بازه فعال است — راستی‌آزمایی ارزان است.
2. `TZ=Asia/Tehran` و `TZ=UTC` و یک آفست **منفی** (مثل `America/New_York`) → هر سه **یک**
   خروجی بدهند. این همان چیزی است که واقعاً تست می‌شود، نه «یک مورد درست شد».
3. `tsc --noEmit` روی `packages/core/persian-date` صفر خطا.

⚠️ اگر `packages/core/persian-date` هیچ runner تستی ندارد، **یکی راه نینداز** — با یک
اسکریپت node زیر `TZ` اجباری اثبات کن و خروجی را در گزارش بیاور. راه‌اندازی زیرساخت تست
در هسته کار این کارت نیست.

**دیوارهای محیط:** بند ۱ «محیط اجرا» — هیچ `pnpm exec`/`pnpm --filter` داخل کانتینر؛
باینری را مستقیم صدا بزن. روی هاست `pnpm` به رجیستری نمی‌رسد.

**کامیت:** روی `main`، **هرگز branch نساز** (چکاوت مشترک). فقط مسیرهای بالا، هرگز
`git add -A` — ریشهٔ مخزن پوشه‌های untracked نشست‌های دیگر را دارد. `git add` و `git commit`
را در **یک** دستور بزن و بعدش `git show --name-only HEAD` را چک کن (یک کامیت موازی قبلاً
فایل‌های stage شدهٔ یک نشست دیگر را unstage کرد). پیام:
`fix(persian-date): off-by-one در JalaliDatePicker با تبدیل UTC — تاریخ تقویمی از اجزای تقویم فرمت شود`

**وضعیت:** 🔄 در جریان (`BZR-M4`)
