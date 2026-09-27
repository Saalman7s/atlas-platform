# PACK — bazaar / فاز ۲۴: سامانهٔ جامع حسابداری — **گام ۲: سند حسابداری**

> ورودی این pack: [`STEP-2-BRIEF.md`](./STEP-2-BRIEF.md) (سه تصمیم سعید ت۱۳/ت۱۴/ت۱۴-ب/ت۱۵) · pack گام ۱: [`PACK.md`](./PACK.md) · وضعیت زنده: [`HANDOFF.md`](./HANDOFF.md)
> spec: [`docs/bazaar/features/accounting-suite.md`](../../features/accounting-suite.md) — بخش ۲-۲ (سند و دفاتر) · ۲-۱۰ (`BookSet`) · ۲-۱۱ (ارز روی ردیف) · بخش ۴ (قواعد غیرقابل‌مذاکره ۱ تا ۷) · **§۴-۲ سیاست کلی پلتفرم «منطق ثابت، نمایش منعطف»**
> نوشتهٔ نشست معمار (`impl-architect`) به واگذاری مدیر **`BZR-M5`**، ۱۴۰۵/۰۷/۰۷.
> **مرجع کپی این گام: خودِ `apps/bazaar` — کارت‌های ۴/۵/۶ گام ۱.** الگوی route، الگوی صفحه، الگوی hook و الگوی تست خالص همه همان‌جا زنده‌اند و در هر کارت با **مسیر دقیق فایل** نام برده شده‌اند. هیچ کارتی از Metronic خام کپی نمی‌کند — چون معادلش در همین اپ هست و از Metronic دقیق‌تر است.

**شمارهٔ کارت از ۱۲ شروع می‌شود** (کارت ۱ تا ۱۱ گام ۱ است) و **شمارهٔ تصمیم از ت۱۶** (ت۱ تا ت۱۵ گرفته شده‌اند و **از نو درنمی‌آیند**).

---

## پنج قاعده که در پرامپت واگذاری هر کارت تکرار می‌شود

عیناً همان پنج قاعدهٔ [`PACK.md`](./PACK.md) (بالای فایل). خلاصهٔ آنچه بیشترین آسیب را زده:

1. **هرگز `git add -A` یا `git add .`.** مسیر صریح، کامیت روی **`main`**، بدون برنچ — چکاوت مشترک است. بعد از هر کامیت `git show --name-only HEAD`.
2. **فقط مالک مسیرهای کارت خودت هستی.** نیاز به تغییر بیرون مالکیت → `SendMessage` به مالک، نه ادیت.
3. **هیچ دستور `prisma` خامی داخل `apps/bazaar` اجرا نمی‌شود** — هر کار اسکیما از `packages/core/database` و [`DATABASE_MIGRATIONS.md`](../../../core/DATABASE_MIGRATIONS.md) می‌گذرد. `prisma db push` روی `bazaar_db` **ممنوع**.
4. **دادهٔ نمونه وارد دیتابیس نمی‌شود.**
5. **اگر می‌توانی پیاده‌سازی را محکم‌تر از کارت دربیاوری، این مطلوب است** — انحراف موجه و گزارش‌شده. انحراف بی‌گزارش نه.

## محیط اجرا

🔴 **دیوارهای pnpm داخل کانتینر، روش صدا زدن مستقیم باینری Prisma، فیکسچرهای ورود، و جدول سازمان‌ها را تکرار نمی‌کنم** — بخش «[محیط اجرا — دیوارها و فیکسچرها](./PACK.md)» در `PACK.md` (بندهای ۱ تا ۵) هنوز کاملاً معتبر است و **باید قبل از شروع هر کارت خوانده شود**. سه نکتهٔ دلتای گام ۲:

1. 🔴 **بند ۵ آن بخش یک بلوک SQL پاک‌سازی دارد که اجرا نمی‌شود.** تصمیم سعید ۱۴۰۵/۰۷/۰۷: «فعلاً هیچ — داده بماند.» **نه مدیر، نه هیچ کارگری.** سازمان **`80727180-0da7-48c8-bcf6-b1e34a90a013`** (لوازم‌التحریر نمونه) با ۳۶۴ سرفصلش **تنها شاهد زندهٔ ت۱۲** است؛ پاک‌شدنش یعنی نابودی شاهد. اگر کارتی به لوح سفید نیاز دارد، **سازمان تازه می‌سازد**.
2. **ورودها و شناسه‌ها:** [`DEV_LOGINS.md`](../../DEV_LOGINS.md) — شش کاربر، رمز، قراردادهای ورود (`provider=password`، فیلد `identifier`، کوکی `next-auth.session-token`، پورت `3007`). **رمز را کشف نکن، همان‌جاست.**
3. **بالا آوردن با نام اپ:** `docker compose -f docker-compose.dev.yml up -d bazaar` (زنجیره: core، db، redis، kalapix-api). ⚠️ در ۱۴۰۵/۰۷/۰۷ سرویس `db` **پایین** بود — فرض نکن بالاست. `kalapix` و `bazaar` را بعد از کار **متوقف نکن** (قاعدهٔ ۲ `~/projects/AGENTS.md`).

**فیکسچرها با شناسه، نه با توصیف** (سه بار در همین فاز یک توصیف مبهم وقت بازبین را گرفت):

| سازمان | `organizationId` | ورود | چرا این کارت این را می‌گیرد |
|---|---|---|---|
| لوازم‌التحریر نمونه | `80727180-0da7-48c8-bcf6-b1e34a90a013` | `admin@sample.local` (`ADMIN`) | ۳۶۴ سرفصل واقعی، عرض ۲/۴/۶ — تنها جایی که سند واقعی می‌شود ثبت کرد |
| آوین | `f9cd248a-92cf-4594-9d56-eda52ffe7a48` | `faezeh@aaween.local` (`ADMIN`) | ۳ دفتر + دورهٔ مالی — تنها جای اثبات قاعدهٔ ۷ (سند در دفتر اشتباه دیده نشود) |
| آتیلیس | `abe11c06-8810-49a5-9d5d-c67f387e4bd3` | `op-test@bazaar.local` (`OPERATOR`) | اثبات `403` و صفر دفتر |

⚠️ **`admin@bazaar.aatilis.ir` کار نمی‌کند (`isActive = false`)** — برای `OPERATOR` از `op-test@bazaar.local` استفاده کن.

---

## 🔴 خروجی تدریجی — قید مشترک هر کارت

**سقف نشست API حساب‌محور است، ساعت‌دار (`resets 4am Asia/Tehran`) و بی‌هشدار می‌زند؛ بعدش هیچ مدلی ادامه نمی‌دهد.** در همین فاز یک بازبین و یک معمار را وسط کار قطع کرد. پس در هر کارت:

- **زود و چندبار کامیت کن.** اول اسکلت (فایل‌های خالی/تایپ‌ها)، بعد هر تکهٔ تمام‌شده. آنچه روی دیسک است زنده می‌ماند؛ آنچه در context است نه.
- **هر ادعای تست پذیرش را همان لحظه که اثباتش کردی بنویس**، نه در گزارش پایانی.
- تست پذیرش هر کارت زیر عمداً **شماره‌دار و مرحله‌ای** است تا اگر وسط کار قطع شدی معلوم باشد تا کجا اثبات شده.

---

## تصمیم‌های این pack — که کارگر نباید از نو دربیاورد

ت۱ تا ت۱۵ در [`PACK.md`](./PACK.md) و [`STEP-2-BRIEF.md`](./STEP-2-BRIEF.md) **قطعی**اند. آنچه زیر می‌آید تصمیم‌های **این** نشست معمار است. ⚠️ **تقریباً همه‌شان «ستون»اند** — یعنی مشمول **تلهٔ ۱۰**: اگر در migration کارت ۱۲ نیایند، بعد از ثبت اولین سند واقعی دیگر اضافه نمی‌شوند.

**ت۱۶. `AccountNature` پنج‌مقداری می‌شود و شدتش از یک تابع واحد مشتق می‌شود.** مقادیر: `NONE` · `DEBIT` · `CREDIT` · `STRICT_DEBIT` · `STRICT_CREDIT` (برچسب فارسی: بدون کنترل · بدهکار · بستانکار · اکیداً بدهکار · اکیداً بستانکار). نگاشت migration: `DEBIT → DEBIT`، `CREDIT → CREDIT` (بدون تغییر معنا). **پیش‌فرض ستون `NONE` می‌شود، نه `DEBIT`** — ت۱۳ صریح است: «حدس ماهیت دقیقاً همان چیزی است که سؤال باز ۱ را ساخت».

🔴 **بند غیرقابل‌مذاکره:** پنج `if` پراکنده در کد نوشته نمی‌شود. یک تابع خالص `natureSeverity(nature): 'NONE' | 'WARN' | 'BLOCK'` و یک `natureDirection(nature): 'DEBIT' | 'CREDIT' | null` منبع واحد این منطق‌اند (کارت ۱۳). API و UI هر دو از همان می‌خوانند. `STRICT_*` → `BLOCK` (پاسخ `422`)، `DEBIT`/`CREDIT` → `WARN` (فقط در گزارش)، `NONE` → هیچ.

**ت۱۷. حدس ماهیت گروه‌های `62` و `91` در `iran-standard.ts` به `NONE` تبدیل می‌شود.** هدر همان فایل (خط ۱۷–۲۱) خودش نوشته این دو گروه «واقعاً مخلوطند و با کلیدواژهٔ نام حدس زده شده‌اند». ت۱۳ همین را منحل کرد: **جوابشان «بدون کنترل» است.** پس هر ردیفی که `parentCode` ش زیر درخت `62` یا `91` است `nature: 'NONE'` می‌گیرد. ⚠️ **بقیهٔ ۳۶۴ ردیف دست نمی‌خورد** — دارایی/هزینه = بدهکار و بدهی/حقوق‌مالکانه/درآمد = بستانکار قاعدهٔ قطعی حسابداری است، نه حدس.

**ت۱۸. مبلغ روی `JournalLine` و جمع‌های `JournalEntry` `BigInt` است و واحدش 🔴 **ریال** است، نه `Int` و نه تومان.** 🔴 **این یک انحراف آگاهانه از قرارداد اپ است** (`Invoice.subtotal`/`total` و همهٔ مدل‌های امروز `Int // تومان`اند). دلیل: `Int` در PostgreSQL چهاربایتی است و سقفش **۲٬۱۴۷٬۴۸۳٬۶۴۷ ریال** (یعنی فقط ~۲۱۵ میلیون تومان — از این هم بدتر از حالت تومانی) — یک سند افتتاحیهٔ شرکت متوسط از این رد می‌شود و دفتر کل جایی نیست که بشود سرریز را تحمل کرد. تلهٔ ۱۰ این را برگشت‌ناپذیر می‌کند. ⚠️ **و چیزی که واقعاً می‌شکند:** `JSON.stringify` روی `BigInt` **throw** می‌کند — پس هر route که ردیف سند برمی‌گرداند باید در مرز API به `string` تبدیل کند (کارت ۱۵ بند «مهم» ۳ راهش را می‌گوید). گشادشدن `Int → BigInt` وقتی گام ۴ فاکتور را به سند تبدیل می‌کند بی‌خطر است.

**ت۳۱. 🔴 واحد پایهٔ دفتر کل **ریال** است. تومان یک تفاوت **نمایشی** است، نه یک واحد ذخیره‌سازی.**
**تصمیم سعید، ۱۴۰۵/۰۷/۰۸ (نشست `BZR-M5`) — پاسخ به سؤال باز س۱ این pack، که با آن بسته می‌شود.**

دلیل سعید: **پایهٔ حسابداری ریال است.** خروجی‌های قانونی ایران (دفاتر رسمی، اظهارنامه،
سامانهٔ مؤدیان) همه ریالی‌اند، و اگر پایه تومان باشد هر گزارش قانونی یک ضرب‌در‌ده دارد که
بالاخره یک‌جا فراموش می‌شود.

⚠️ **این دقیقاً نمونهٔ سیاست §۴-۲ است** («منطق ثابت، نمایش منعطف» —
[`accounting-suite.md`](../../features/accounting-suite.md)): ذخیره‌سازی یک شکل دارد و
شاخه نمی‌خورد؛ اگر نصبی خواست اعداد را تومانی ببیند، **یک تقسیم‌بر‌ده در لایهٔ نمایش** است
و جایش onboarding/تنظیمات است — نه یک ستون دوم، نه یک واحد دوم در دیتابیس.

**پیامدها، و همه در کارت ۱۲ جمع‌اند:**
- کامنت فارسی هر ستون مبلغ در اسکیما **`// ریال`** می‌شود، نه `// تومان`.
- `BigInt` حالا **واجب‌تر** است نه کم‌اهمیت‌تر: سقف `Int` در ریال فقط ~۲۱۵ میلیون تومان است.
- ⚠️ **بقیهٔ bazaar تومانی می‌ماند و این تناقض نیست.** `Invoice.subtotal`/`total` و مدل‌های
  عملیاتی امروز `Int // تومان`اند و **در این pack دست نمی‌خورند**. نقطهٔ تبدیل، مرزی است که
  گام ۴ (`PostingRule`) می‌سازد — آن‌جا که فاکتور به سند تبدیل می‌شود، **`× ۱۰`** اعمال
  می‌شود. → ردیف حمل به گام ۴ در جدول پایین.
- ارز پایهٔ غیرریالی هم بعداً مسدود نیست: `currencyCode` روی **هر ردیف** است (ت۲۱)، نه روی
  سازمان. **تسعیر ارز** (سند تسعیر پایان دوره) اصطلاح درست همین کار است و در دامنهٔ ماژول
  ثبت شده — [`accounting-suite.md`](../../features/accounting-suite.md) خط ۲۴۴ — ولی گام ۲
  هیچ منطقی برایش نمی‌نویسد.

**ت۳۲. 🔴 لیترال `bigint` (`100n`) در کد این اپ ننویس — `BigInt(100)` بنویس.**
**افزودهٔ `BZR-M5` ۱۴۰۵/۰۷/۰۸، بعد از اینکه کارت ۱۳ واقعاً به آن خورد.**

`apps/bazaar/tsconfig.json` روی **`target: ES2017`** است و لیترال `bigint` از `ES2020` به
بعد است، پس `100n` خطای **`TS2737`** می‌دهد. کارت ۱۳ همه‌جا `BigInt(100)` نوشت — رفتار
زمان اجرا و تایپ **یکسان** است، فقط سینتکس فرق دارد.

**چرا `target` را بالا نبردیم** (و این را به‌عنوان یک تصمیم آگاهانه بخوان، نه تنبلی):
`ES2017` قرارداد **کل پلتفرم** است — `etebar`، `mizban` و `vakil-yar` هم دقیقاً همین را
دارند (راستی‌آزمایی‌شده). بالابردنش فقط در `bazaar` یعنی یک واگرایی per-app در جایی که
چهار اپ امروز هم‌شکل‌اند، و آن دقیقاً همان چیزی است که قاعدهٔ DRY پلتفرم علیه آن است.
سودش هم فقط سینتکس است، نه قابلیت. → اگر روزی واقعاً لازم شد، یک تصمیم **پلتفرمی** است
(هر چهار اپ با هم) و مال سعید، نه یک کارت داخل این فاز.

⚠️ **کارت‌های ۱۵ · ۱۷ · ۱۸ · ۲۰ مستقیماً این را لمس می‌کنند** چون با مبلغ `BigInt` کار
می‌کنند. اگر در متن کارتی `100n` دیدی، `BigInt(100)` بنویس و در گزارش بگو.

**ت۱۹. تعادل سند (قاعدهٔ ۱ بخش ۴) دو لایه دارد و هر دو لازم است.** سند می‌گوید «چک در سطح دیتابیس/سرویس، نه فقط در UI»:
- **سرویس:** جمع بدهکار و بستانکار داخل **همان تراکنش** محاسبه و مقایسه می‌شود؛ ناموازن → `422`.
- **دیتابیس:** `JournalEntry` دو ستون `totalDebit`/`totalCredit` دارد و migration یک **`CHECK` خام SQL** روی `totalDebit = totalCredit` می‌گذارد. Prisma `CHECK` را بیان نمی‌کند، پس این خط با دست به فایل `migration.sql` اضافه می‌شود.

چرا هر دو: تریگر سطح‌ردیف برای «جمع بچه‌ها» گران و شکننده است؛ ستون جمع + `CHECK` همان تضمین را با یک خط SQL می‌دهد، به شرطی که سرویس جمع را در همان تراکنش بازمحاسبه کند (نه از ورودی کاربر بخواند).

**ت۲۰. تفصیلی روی ردیف سند **چندبُعدی** است → جدول واسط `JournalLineSubsidiary`، نه یک ستون `subsidiaryAccountId`.** بخش ۲-۱ سند می‌گوید تفصیلی شناور «نامحدود و **چندبُعدی**» است و ت۶ گام ۱ سه جدولش را ساخت (`SubsidiaryType` · `SubsidiaryAccount` · `AccountSubsidiaryBinding` — هر سه **موجودند**، راستی‌آزمایی‌شده در `schema.prisma` خط ۱۵۴۳ تا ۱۵۹۸). یک ستون تکی روی ردیف یعنی یک بُعد، و تلهٔ ۱ («تفصیلی شناور را بعداً اضافه می‌کنیم ننویس») دقیقاً همین‌جا هزینه می‌دهد. جدول: `(journalLineId, subsidiaryTypeId, subsidiaryAccountId)` با `@@unique([journalLineId, subsidiaryTypeId])` — یک مقدار در هر بُعد.

**ت۲۱. ارز و نرخ همین حالا روی ردیف ستون می‌گیرند، ولی گام ۲ هیچ منطق تسعیر نمی‌نویسد.** قاعدهٔ ۶ بخش ۴ سند صریح است: «هر ردیف سند، نه هر سند، حامل ارز و نرخ و مرکز هزینه است» و بخش ۲-۱۱ «نرخ تاریخی روی هر ردیف نگه داشته می‌شود». ستون‌ها: `currencyCode String?` (null = ریالی، یعنی واحد پایه — ت۳۱) · `exchangeRate Decimal? @db.Decimal(20,6)` · `foreignAmount Decimal? @db.Decimal(20,4)`. **گام ۲ فقط ستون را می‌گذارد و در UI نشانش نمی‌دهد** — سند تسعیر، جمع ارزی فوتر و گزارش چندارزی کار گام‌های بعد است. این دقیقاً همان کاری است که ت۱۰ با `FiscalYear.status` کرد: ستون ارزان، منطق نه.

**ت۲۲. مرز قاعدهٔ ۴ با سه ستون گذاشته می‌شود، نه با `PostingRule`.** سند: «ماژول عملیاتی هرگز مستقیم `JournalLine` نمی‌سازد؛ فقط `PostingRule` می‌سازد» — و `PostingRule` کار **گام ۴** است. گام ۲ فقط جا باز می‌کند: `JournalEntry.sourceModule String @default("MANUAL")` · `sourceRefId String?` · `postingRuleKey String?`. **API گام ۲ همیشه و فقط `MANUAL` می‌نویسد** و هیچ ماژول عملیاتی‌ای به این جدول‌ها دسترسی نمی‌گیرد. گام ۴ همین ستون‌ها را پر می‌کند بی‌آنکه سند ثبت‌شده را دست بزند.

**ت۲۳. `JournalEntry.reversalOfId String?` همین حالا ستون می‌گیرد.** قاعدهٔ ۲ بخش ۴: «سند قطعی‌شده فقط با سند اصلاحی برمی‌گردد؛ هیچ `update` مستقیمی». بدون این ستون، سند اصلاحی به سند اصلش وصل نیست و حسابرس نمی‌فهمد چه چیزی چه چیزی را برگردانده. self-relation روی همان مدل (`reversalOf`/`reversedBy`).

**ت۲۴. `CostCenter` ستون `bookSetId` **نمی‌گیرد** — قرینهٔ دقیق ت۱.** بخش ۲-۱۰ بند ۲: «کدینگ، کالا، طرف‌حساب **و مرکز هزینه** مشترک می‌مانند. دفتر فقط رویدادهای مالی را جدا می‌کند، نه دادهٔ پایه را.» مرکز هزینه اسماً در همان جمله آمده. یکتایی: `@@unique([organizationId, code])`.

**ت۲۵. `JournalLine` هم `organizationId` و هم `bookSetId` را **غیرنرمال** حمل می‌کند.** قاعدهٔ ۷: «هر کوئری هم `organizationId` و هم `bookSetId` می‌گذارد — کنار هم، نه به‌جای هم». اگر ردیف این دو را نداشته باشد، هر گزارش دفتر معین/تفصیلی مجبور است به header جوین بزند تا مرز تنانت را اعمال کند — و اولین گزارشی که این جوین را یادش برود، ردیف سازمان دیگری را نشان می‌دهد. **هر دو در همان تراکنش از header کپی می‌شوند، هرگز از ورودی کاربر** (کارت ۱۵ بند «مهم» ۱).

**ت۲۶. کلید نسخهٔ چهارم `IRAN_STANDARD` **می‌ماند**؛ فقط برچسبش عوض می‌شود — یعنی ت۱۵ هیچ migration داده‌ای ندارد.** 🔴 **این با فرض بریف فرق دارد و از روی کد راستی‌آزمایی شد:** `Organization.chartVariant` **کلید** را ذخیره می‌کند نه برچسب را — `apps/bazaar/app/api/accounts/default-chart/route.ts` خط ۸۲: `data: { chartVariant: variant }` که `variant: ChartVariantKey` است. پس آن ۳۶۴ ردیف زیر `chartVariant = 'IRAN_STANDARD'` نشسته‌اند و رشتهٔ «استاندارد ایران (سازمان حسابرسی)» **فقط** در `CHART_VARIANT_LABELS` (`apps/bazaar/lib/accounting/types.ts` خط ۲۶) زندگی می‌کند. تغییر نام = تغییر **یک رشته**. و تغییر خودِ کلید عمداً **انجام نمی‌شود**: کلید یک شناسهٔ داخلی است که هرگز به کاربر نشان داده نمی‌شود، و عوض‌کردنش برای دلیل **نمایشی** دقیقاً همان چیزی است که §۴-۲ منع می‌کند.

**ت۲۷. پرچم ت۱۴-ب یک `Boolean` روی `Organization` است، عیناً الگوی `featureAccounting`.** `showCostCenterAsSubsidiary Boolean @default(false)` + یک ردیف در `STORE_SETTINGS_SELECT` و `StoreSettings` (`apps/bazaar/lib/store-settings.ts`). 🔴 **این پرچم فقط لایهٔ نمایش/گزارش را عوض می‌کند و هیچ اثری روی ذخیره‌سازی ندارد.** آزمون قطعی، و در کارت ۱۸ به‌عنوان تست پذیرش نوشته شده: **یک سند با `costCenterId` پر، وقتی پرچم `true` است و وقتی `false` است، در دیتابیس بایت‌به‌بایت یکسان ذخیره می‌شود.** اگر نشد، غلط پیاده‌سازی شده و کارت رد است. هیچ ردیفی در `JournalLineSubsidiary` به‌ازای مرکز هزینه ساخته نمی‌شود — **هرگز**، در هیچ حالت پرچم.

**ت۲۸. شمارهٔ سند و شمارهٔ عطف یکتا در `(bookSetId, fiscalYearId)` اند و داخل همان تراکنش تولید می‌شوند.** بخش ۲-۲: «شمارهٔ سند + شمارهٔ عطف + تاریخ جلالی + شرح + پیوست». دو ستون جدا (`number` · `referenceNumber`) چون حسابدار ایرانی این دو را جدا می‌شناسد. تولید: `max(number) + 1` داخل تراکنش با قفل ردیف — نه `count()+1` (که با حذف پیش‌نویس شماره تکراری می‌دهد). ⚠️ **پیوست (attachment) در گام ۲ نیست** — ستونش هم نیست؛ فایل‌آپلود یک زنجیرهٔ کامل (S3/MinIO) است و bazaar امروز آن را برای این ماژول ندارد. این به «حمل به گام‌های بعد» رفت.

**ت۲۹. چهار وضعیت با گذار رو به جلو، و بازگشت فقط تا پیش از `FINALIZED`.** `enum JournalEntryStatus { DRAFT, REVIEWED, APPROVED, FINALIZED }` — ترتیب استاندارد ایران (پیش‌نویس/بررسی‌شده/تأییدشده/قطعی‌شده، بخش ۲-۲). گذارهای مجاز: هر وضعیت به وضعیت مجاورش (جلو و عقب) **به‌جز** خروج از `FINALIZED` — که اصلاً وجود ندارد. `FINALIZED` یعنی هیچ `update` و هیچ `delete`؛ فقط سند اصلاحی (ت۲۳). ⚠️ **این با بستن دوره هیچ ربطی ندارد** (ت۱۰) — قطعی‌شدن یک سند ≠ بسته‌شدن یک دوره، و گام ۲ هیچ‌کدام از منطق دوم را نمی‌نویسد.

**ت۳۰. حذف فقط برای `DRAFT`، و فقط حذف نرم نیست — حذف واقعی است.** یک پیش‌نویس هرگز در دفتر روزنامه نیامده، پس ردپای حسابرسی ندارد و نگه‌داشتن ردیف مرده فقط شمارهٔ سند را می‌سوزاند. از `REVIEWED` به بعد حذف `409` می‌دهد.

---

## جدول مالکیت

| کارت | مسیرها (انحصاری) | agent | موج | وضعیت | کامیت |
|---|---|---|---|---|---|
| ۱۲ | `packages/core/database/prisma/bazaar/schema.prisma` · `packages/core/database/prisma/bazaar/migrations/20260928000000_accounting_journal_entries/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱ | ✅ | `bb0d5dab` |
| ۱۳ | `apps/bazaar/lib/accounting/nature.ts` · `apps/bazaar/lib/accounting/journal/**` (شامل تست‌های vitest) | `impl-build` | ۲ | ✅ | `06e9c8d9` · `4fa6047a` |
| ۱۴ | `apps/bazaar/app/api/cost-centers/**` · `apps/bazaar/app/(protected)/accounting/cost-centers/**` · ردیف «مراکز هزینه» در `apps/bazaar/config/menu.ts` | `impl-feature` | ۳ | ✅ | `5cd9c716` · `5d392222` |
| ۱۵ | `apps/bazaar/app/api/journal-entries/**` | `impl-build` | ۴ | ⬜ | — |
| ۱۶ | `apps/bazaar/app/(protected)/accounting/journal-entries/page.tsx` · `.../types.ts` · `.../hooks/**` · `.../components/journal-entries-list.tsx` · `.../components/journal-entry-status-badge.tsx` · `.../[id]/page.tsx` · `.../[id]/components/**` · ردیف «اسناد حسابداری» در `apps/bazaar/config/menu.ts` | `impl-feature` | ۵ | ⬜ | — |
| ۱۷ | `apps/bazaar/app/(protected)/accounting/journal-entries/new/**` · `.../[id]/edit/**` · `.../components/journal-entry-form.tsx` · `.../components/journal-line-grid.tsx` · `.../components/journal-entry-actions.tsx` · `.../lib/**` | `impl-build` | ۶ | ⬜ | — |
| ۱۸ | `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/(protected)/settings/**` · `apps/bazaar/app/api/settings/route.ts` · `.../journal-entries/components/subsidiary-display.tsx` | `impl-feature` | ۷ | ⬜ | — |
| ۱۹ | `apps/bazaar/lib/accounting/types.ts` | `impl-chore` | ۲ | ✅ | `e332e144` |
| ۲۰ | `apps/bazaar/lib/accounting/default-coding/iran-standard.ts` · `apps/bazaar/app/(protected)/accounting/chart-of-accounts/**` | `impl-feature` | ۳ | ✅ | `74ca198a` |

**موج‌ها — چه چیزی موازی است و چه چیزی نیست:**

| موج | کارت‌های موازی | چرا موج بعد صبر می‌کند |
|---|---|---|
| **۱** | ۱۲ | هر کارت دیگری به کلاینت تولیدشدهٔ Prisma با enum پنج‌مقداری و مدل‌های تازه نیاز دارد |
| **۲** | ۱۳ · ۱۹ | ۱۳ به `$Enums.AccountNature` تازه نیاز دارد · ۱۹ به هیچ‌چیز (فقط یک رشته) ولی در همین موج می‌افتد تا `types.ts` قبل از مصرف‌کننده‌هایش تثبیت شود |
| **۳** | ۱۴ · ۲۰ | هر دو به `natureSeverity`/برچسب‌های کارت ۱۳ نیاز دارند · مسیرهایشان کاملاً جداست |
| **۴** | ۱۵ | به توابع خالص کارت ۱۳ و به مدل `CostCenter` (کارت ۱۲) و API مراکز هزینه (کارت ۱۴، برای اعتبارسنجی `costCenterId`) نیاز دارد |
| **۵** | ۱۶ | به endpointهای کارت ۱۵ نیاز دارد |
| **۶** | ۱۷ | به `types.ts` و hookهای کارت ۱۶ نیاز دارد — **و چون هر دو زیر یک پوشه‌اند، موازی نمی‌شوند حتی با مالکیت فایلیِ جدا** |
| **۷** | ۱۸ | پرچم نمایش فقط وقتی معنا دارد که فرم ردیف (کارت ۱۷) وجود داشته باشد |

⚠️ **تنها پوشه‌ای که سه کارت به آن نزدیک می‌شوند:** `app/(protected)/accounting/journal-entries/`. مالکیت **فایلی** است نه پوشه‌ای، و به همین دلیل کارت ۱۶ · ۱۷ · ۱۸ عمداً در سه موج جدا افتاده‌اند. ⚠️ **دو کارت به `config/menu.ts` دست می‌زنند** (۱۴ و ۱۶) — هرکدام **دقیقاً یک ردیف خودش** را عوض می‌کند (`comingSoon: true` را برمی‌دارد) و در موج‌های جدا هستند؛ هیچ‌کدام خط دیگری را لمس نمی‌کند.

---

## کارت ۱۲ — اسکیما و migration: ماهیت پنج‌حالته، `CostCenter`، `JournalEntry`، `JournalLine`

**agent: `impl-build`** — چون این کارت تنها جایی است که **تلهٔ ۱۰** واقعاً هزینه می‌دهد: هر ستونی که این‌جا جا بیفتد بعد از ثبت اولین سند واقعی برگشت‌ناپذیر است، و migration باید هم یک enum موجود را گسترش بدهد هم یک `CHECK` خام SQL دستی بگذارد. اشتباهش گران است.

**هدف:** همهٔ ستون‌های گام ۲ در **یک** migration، بدون هیچ منطقی. این کارت هیچ فایل TypeScript اپ را عوض نمی‌کند.

**مسیرهای تحت مالکیت انحصاری:**
- `packages/core/database/prisma/bazaar/schema.prisma`
- `packages/core/database/prisma/bazaar/migrations/20260928000000_accounting_journal_entries/migration.sql`
- `apps/bazaar/prisma/schema.prisma` (کپی ثانویه — طبق `AGENTS.md` باید sync بماند)

**مرجع کپی (وجودشان راستی‌آزمایی شده):**
- سبک مدل‌نویسی و کامنت‌های فارسیِ ارجاع‌دهنده به تصمیم: همان فایل، خط **۱۴۳۰ تا ۱۵۹۸** (بلوک گام ۱ — `AccountLevel`، `AccountNature`، `FiscalYearStatus`، `BookSet`، `FiscalYear`، `Account`، `SubsidiaryType`، `SubsidiaryAccount`، `AccountSubsidiaryBinding`). **عیناً همان سبک را ادامه بده**، بلوک تازه را زیرش بگذار.
- نمونهٔ migration دست‌نویس کوچک: `packages/core/database/prisma/bazaar/migrations/20260926000100_accounting_chart_variant_is_string/migration.sql`.
- آخرین migration موجود: `20260926000100_accounting_chart_variant_is_string` — پس مهر زمانی کارت تو بعد از آن است.

**آنچه ساخته می‌شود:**

۱. **`enum AccountNature` از دو مقدار به پنج می‌رسد** (ت۱۶): `NONE` · `DEBIT` · `CREDIT` · `STRICT_DEBIT` · `STRICT_CREDIT`. پیش‌فرض ستون `Account.nature` **`NONE`** می‌شود (امروز پیش‌فرض ندارد و اجباری است — `@default(NONE)` اضافه کن). مقادیر موجود `DEBIT`/`CREDIT` دست‌نخورده باقی می‌مانند.

۲. **`model CostCenter`** (ت۱۴ + ت۲۴): `id` · `organizationId` (+ رابطه) · `code` · `name` · `parentId`/`parent`/`children` (self-relation — مرکز هزینه در عمل درختی است: «تولید ← خط ۱») · `isActive Boolean @default(true)` · `description String?` · `createdAt`/`updatedAt` · `@@unique([organizationId, code])` · `@@index([organizationId])` · `@@index([parentId])`. 🔴 **بدون `bookSetId`** — ت۲۴.

۳. **`enum JournalEntryStatus`** (ت۲۹): `DRAFT` · `REVIEWED` · `APPROVED` · `FINALIZED`.

۴. **`model JournalEntry`**: `id` · `organizationId` (+ رابطه) · `bookSetId` (+ رابطه) · `fiscalYearId` (+ رابطه) · `number String` · `referenceNumber String?` (عطف، ت۲۸) · `entryDate DateTime` · `description String` · `status JournalEntryStatus @default(DRAFT)` · `totalDebit BigInt @default(0)` · `totalCredit BigInt @default(0)` (ت۱۸ + ت۱۹) · `sourceModule String @default("MANUAL")` · `sourceRefId String?` · `postingRuleKey String?` (ت۲۲) · `reversalOfId String?` + self-relation `reversalOf`/`reversedBy` (ت۲۳) · `createdById` (+ رابطه به `User`) · `finalizedAt DateTime?` · `createdAt`/`updatedAt` · `lines JournalLine[]`.
   یکتایی: `@@unique([bookSetId, fiscalYearId, number])` و `@@unique([bookSetId, fiscalYearId, referenceNumber])` (ت۲۸).
   ایندکس: `@@index([organizationId, bookSetId])` · `@@index([fiscalYearId])` · `@@index([organizationId, bookSetId, entryDate])` (کوئری دفتر روزنامه) · `@@index([status])`.

۵. **`model JournalLine`**: `id` · `journalEntryId` (+ رابطه، `onDelete: Cascade`) · `organizationId` · `bookSetId` (**هر دو، ت۲۵**) · `lineNumber Int` · `accountId` (+ رابطه به `Account`) · `costCenterId String?` (+ رابطه، **ت۱۴**) · `debit BigInt @default(0)` · `credit BigInt @default(0)` (ت۱۸) · `description String?` · `currencyCode String?` · `exchangeRate Decimal? @db.Decimal(20, 6)` · `foreignAmount Decimal? @db.Decimal(20, 4)` (ت۲۱) · `createdAt` · `subsidiaries JournalLineSubsidiary[]`.
   یکتایی: `@@unique([journalEntryId, lineNumber])`.
   ایندکس: `@@index([organizationId, bookSetId, accountId])` (کوئری دفتر معین) · `@@index([costCenterId])` · `@@index([journalEntryId])`.

۶. **`model JournalLineSubsidiary`** (ت۲۰): `id` · `journalLineId` (+ رابطه، `onDelete: Cascade`) · `subsidiaryTypeId` (+ رابطه) · `subsidiaryAccountId` (+ رابطه) · `@@unique([journalLineId, subsidiaryTypeId])` · `@@index([subsidiaryAccountId])`.
   ⚠️ `SubsidiaryAccount` و `SubsidiaryType` هر دو **موجودند** (خط ۱۵۴۳ و ۱۵۶۴ همان فایل) — نساز، فقط رابطهٔ معکوس به آن‌ها اضافه کن.

۷. **`Organization.showCostCenterAsSubsidiary Boolean @default(false)`** (ت۲۷ / ت۱۴-ب). کنار `featureAccounting` (خط ۱۹۷) و `chartVariant` (خط ۲۰۵) بگذارش تا در یک نگاه پیدا باشد.

۸. **`CHECK` دستی در `migration.sql`** (ت۱۹) — Prisma این را تولید نمی‌کند، خودت به انتهای فایل اضافه کن:
   ```sql
   ALTER TABLE "JournalEntry"
     ADD CONSTRAINT "JournalEntry_balanced_check" CHECK ("totalDebit" = "totalCredit");
   ```
   و یک `CHECK` دوم که «هر ردیف فقط یک طرف دارد» را در سطح دیتابیس تضمین کند:
   ```sql
   ALTER TABLE "JournalLine"
     ADD CONSTRAINT "JournalLine_one_side_check"
     CHECK ("debit" >= 0 AND "credit" >= 0 AND ("debit" = 0 OR "credit" = 0));
   ```

**مهم — چیزهایی که اشتباه جواب داده می‌شوند:**

۱. 🔴 **`Account` `bookSetId` نمی‌گیرد و `CostCenter` هم نمی‌گیرد** (ت۱ و ت۲۴). اگر وسوسه شدی «برای تقارن» اضافه کنی، نکن — ابزار تبدیل بین دفاتر (گام ۷) را از روز اول بی‌معنا می‌کند.
۲. 🔴 **هیچ ستون یا منطقی برای بستن دوره اضافه نمی‌شود** (ت۱۰). `FiscalYear.status`/`closedAt` امروز هیچ مسیر نوشتنی ندارند و **همین‌طور می‌مانند**. این کارت `FiscalYear` را فقط به‌عنوان مقصد یک foreign key لمس می‌کند (رابطهٔ معکوس `journalEntries JournalEntry[]`).
۳. **`pnpm --filter` داخل کانتینر کار نمی‌کند.** generate و migrate با صدا زدن مستقیم باینری (بند ۱ «محیط اجرا» در `PACK.md`):
   ```bash
   docker exec atlas-bazaar-dev bash -c "cd /app/packages/core/database && \
     /app/node_modules/.bin/prisma migrate dev --config prisma.config.bazaar.ts \
     --name accounting_journal_entries"
   ```
۴. **پیوست (attachment) ستون نمی‌گیرد** (ت۲۸، بند پایانی) — رفته به «حمل به گام‌های بعد».
۵. **`apps/bazaar/prisma/schema.prisma` را هم sync کن** — قاعدهٔ `AGENTS.md`. فراموش‌کردنش تا اولین `prisma studio` دیده نمی‌شود.

**تست پذیرش — مرحله‌ای، روی هاست + کانتینر:**

| # | گام | شرط قبولی **مشاهده‌پذیر** | کجا |
|---|---|---|---|
| ۱ | `prisma migrate status --config prisma.config.bazaar.ts` | `Database schema is up to date!` و تعداد migration **۳۲** (امروز ۳۱ است) | کانتینر |
| ۲ | `SELECT unnest(enum_range(NULL::"AccountNature"));` | دقیقاً پنج ردیف: `NONE, DEBIT, CREDIT, STRICT_DEBIT, STRICT_CREDIT` | `psql` |
| ۳ | `SELECT count(*) FROM "Account" WHERE nature IN ('DEBIT','CREDIT');` | **۳۶۴+** — یعنی هیچ ردیف موجودی گم نشده و migration داده را نسوزانده | `psql` |
| ۴ | `\d "JournalLine"` | ستون‌های `organizationId`, `bookSetId`, `costCenterId`, `currencyCode`, `exchangeRate`, `foreignAmount` هر شش هست؛ `debit`/`credit` از نوع `bigint` | `psql` |
| ۵ | `INSERT INTO "JournalEntry" (... "totalDebit"=100, "totalCredit"=50 ...)` | **رد می‌شود** با `violates check constraint "JournalEntry_balanced_check"` | `psql` |
| ۶ | `INSERT INTO "JournalLine" (... debit=100, credit=100 ...)` | **رد می‌شود** با `JournalLine_one_side_check` | `psql` |
| ۷ | `SELECT "showCostCenterAsSubsidiary" FROM "Organization" WHERE id='80727180-0da7-48c8-bcf6-b1e34a90a013';` | `f` | `psql` |
| ۸ | `cd apps/bazaar && npx tsc --noEmit` | ⚠️ **اصلاح‌شده ۱۴۰۵/۰۷/۰۸:** **دقیقاً یک خطا**، و فقط در `app/(protected)/accounting/chart-of-accounts/components/account-form-sheet.tsx` — که مسیر **کارت ۲۰** است. معیار اصلی «صفر خطا» **غلط بود** و کارت ۱۲ نمی‌تواند پاسش کند (توضیح زیر). هر خطای دیگری در هر مسیر دیگری = شکست. | هاست |

> 🔴 **نقص شناخته‌شدهٔ خود این pack — `BZR-M5`, ۱۴۰۵/۰۷/۰۸، بعد از اجرای کارت ۱۲.**
> گشادکردن `AccountNature` به پنج مقدار (ت۱۶، اجباری برای کارت ۱۲) بلافاصله
> `lib/validation.ts` را می‌شکند، چون آن‌جا `z.enum(['DEBIT','CREDIT'])` است. آن فایل
> زیر `chart-of-accounts/**` و **مالکیت انحصاری کارت ۲۰** است، و کارت ۲۰ در موج ۳ است.
> یعنی معیار «صفر خطا» در کارت ۱۲ با ترتیب موج‌های همین pack **در تناقض بود**.
>
> **نتیجهٔ عملی، و کاری که باید بشود:** بین کامیت کارت ۱۲ و کامیت کارت ۲۰، شاخهٔ `main`
> یک خطای typecheck دارد. این پذیرفته شد (به‌جای اینکه کارگر کارت ۱۲ به مسیر کارت ۲۰
> دست بزند و مالکیت انحصاری را بشکند — **کار درست را کرد**). ولی این پنجره باید **کوتاه**
> باشد: **کارت ۲۰ اولویت دارد و بلافاصله بعد از کارت ۱۳ واگذار می‌شود.**
> ⚠️ **تا بسته‌شدن کارت ۲۰، هیچ کارگری «`tsc` سبز» را به‌عنوان معیار پذیرش خودش نگیرد** —
> یک خطای از پیش موجود در `account-form-sheet.tsx` خواهد دید که مال او نیست. معیار درست
> تا آن موقع: «هیچ خطای تازه‌ای در مسیرهای من».

⚠️ ردیف‌های ۵ و ۶ **عمداً** دادهٔ آشغال درست می‌کنند تا رد شوند — چون رد می‌شوند چیزی در دیتابیس نمی‌ماند. اگر **قبول** شدند، کارت رد است.
🔴 **هیچ ردیف موجودی پاک نمی‌شود.** بند ۱ «محیط اجرا» بالا.

**دامنهٔ کامیت:** فقط سه مسیر بالا. پیام: `feat(bazaar): اسکیمای سند حسابداری — ماهیت پنج‌حالته، مرکز هزینه، JournalEntry/JournalLine`

---

## کارت ۱۳ — منطق خالص گام ۲: شدت ماهیت، تعادل، گذار وضعیت، شماره‌گذاری

**agent: `impl-build`** — منطق الگوریتمی خالص با تست، و **منبع واحد** چیزی که سه کارت دیگر مصرفش می‌کنند. اگر شدت ماهیت این‌جا غلط مشتق شود، کارت ۱۵ و ۱۷ و ۲۰ هر سه غلط می‌شوند.

**هدف:** همهٔ قضاوت‌های گام ۲ به‌صورت **تابع خالص با تست vitest**، بدون هیچ لمس دیتابیس و بدون هیچ import از `next/*`.

**مسیرهای تحت مالکیت انحصاری:**
- `apps/bazaar/lib/accounting/nature.ts` (+ `nature.test.ts`)
- `apps/bazaar/lib/accounting/journal/**` (همهٔ فایل‌ها و تست‌ها)

**مرجع کپی (وجودشان راستی‌آزمایی شده):**
- سبک «تابع خالص + تست کنارش»: `apps/bazaar/lib/accounting/account-code.ts` و `account-code.test.ts` (کارت ۲ گام ۱).
- الگوی «تایپ enum از Prisma بگیر ولی در زمان اجرا هیچ‌چیز از کلاینت import نکن»: `apps/bazaar/lib/accounting/types.ts` خط ۸ (`import type { $Enums } from '@prisma/bazaar-client'`) — و ریشه‌اش `apps/bazaar/lib/costing/expense-stage.ts`. 🔴 **همین الگو را استفاده کن**، وگرنه تست vitest کلاینت Prisma را بار می‌کند.
- الگوی تابع خالصی که یک route مصرفش می‌کند: `apps/bazaar/app/(protected)/accounting/fiscal-year/lib/overlap.ts` + مصرفش در `apps/bazaar/app/api/fiscal-years/route.ts` (خط ۷۳).

**آنچه ساخته می‌شود:**

**`nature.ts`** (ت۱۶):
- `ACCOUNT_NATURE_LABELS: Record<AccountNature, string>` — `NONE: 'بدون کنترل'` · `DEBIT: 'بدهکار'` · `CREDIT: 'بستانکار'` · `STRICT_DEBIT: 'اکیداً بدهکار'` · `STRICT_CREDIT: 'اکیداً بستانکار'`.
- `natureSeverity(nature): 'NONE' | 'WARN' | 'BLOCK'`.
- `natureDirection(nature): 'DEBIT' | 'CREDIT' | null`.
- `checkBalanceAgainstNature({ nature, balance }): { ok: true } | { ok: false; severity: 'WARN'|'BLOCK'; message: string }` — `balance` عدد علامت‌دار (مثبت = بدهکار). مانده‌ی **صفر** همیشه `ok`.

**`journal/`** (فایل‌بندی پیشنهادی، اگر بهترش کردی بگو):
- `balance.ts` — `computeEntryTotals(lines): { totalDebit: bigint; totalCredit: bigint }` · `validateEntryBalance(lines): { ok } | { ok: false; message }`. قواعد: دست‌کم **دو** ردیف · هر ردیف دقیقاً یک طرف ناصفر · هیچ ردیفی هر دو طرف صفر نباشد · جمع‌ها برابر · جمع ناصفر (سند صفر-صفر متوازن است ولی بی‌معنا → رد).
- `status.ts` — `JOURNAL_ENTRY_STATUS_LABELS` (پیش‌نویس/بررسی‌شده/تأییدشده/قطعی‌شده) · `canTransition(from, to): boolean` (ت۲۹) · `isEditable(status): boolean` (فقط `DRAFT`, `REVIEWED`, `APPROVED`) · `isDeletable(status): boolean` (فقط `DRAFT`، ت۳۰).
- `numbering.ts` — `nextEntryNumber(existingNumbers: string[]): string` (ت۲۸: بیشینه + ۱، نه `count+1`؛ رشته‌های غیرعددی نادیده گرفته می‌شوند نه اینکه خطا بدهند).
- `reversal.ts` — `buildReversalLines(lines)`: بدهکار و بستانکار هر ردیف جابه‌جا می‌شوند، `accountId`/`costCenterId`/تفصیلی‌ها/ارز عیناً منتقل می‌شوند، `lineNumber` بازشماری می‌شود. تابع خالص است و هیچ `id` ای تولید نمی‌کند.

**مهم:**

۱. 🔴 **`natureSeverity` تنها جای این منطق است.** هیچ کارت دیگری اجازه ندارد `if (nature === 'STRICT_DEBIT')` بنویسد. اگر در بازبینی چنین خطی پیدا شد، کارت رد است.
۲. **اعداد `bigint` اند نه `number`** (ت۱۸). در تست‌ها `100n` بنویس. مقایسهٔ `bigint` با `number` در TS خطای کامپایل می‌دهد — همین خوب است، بگذار بدهد.
۳. **هیچ متن خطایی انگلیسی نیست.** پیام‌ها همان چیزی‌اند که کاربر می‌بیند: «سند متوازن نیست: بدهکار ۱۲۰٬۰۰۰ در برابر بستانکار ۱۰۰٬۰۰۰».
۴. **هیچ import از `@/lib/db` یا `next/*`.** اگر لازم شد، مرز را اشتباه کشیده‌ای.

**تست پذیرش — مرحله‌ای، روی هاست:**

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | `cd apps/bazaar && npx vitest run lib/accounting/nature.test.ts` | سبز؛ دست‌کم ۵ کیس: هر پنج مقدار enum به شدت درست نگاشت می‌شوند |
| ۲ | `npx vitest run lib/accounting/journal/` | سبز؛ دست‌کم ۱۵ کیس |
| ۳ | تست منفی مشخص: سند با یک ردیف | `validateEntryBalance` **رد** می‌کند |
| ۴ | تست منفی مشخص: ردیفی با `debit=100n, credit=100n` | **رد** می‌شود |
| ۵ | تست منفی مشخص: `canTransition('FINALIZED', 'APPROVED')` | `false` |
| ۶ | تست مشخص: `nextEntryNumber(['1','2','10'])` | `'11'` — **نه `'4'`** (این دقیقاً همان باگی است که `count+1` می‌دهد) |
| ۷ | `npx tsc --noEmit` | صفر خطا |

**دامنهٔ کامیت:** فقط دو مسیر بالا. پیام: `feat(bazaar): منطق خالص سند حسابداری — شدت ماهیت، تعادل، گذار وضعیت، شماره‌گذاری`

---

## کارت ۱۴ — مراکز هزینه: API و صفحهٔ CRUD

**agent: `impl-feature`** — CRUD متعارف که الگویش سه بار در همین اپ زنده است (دفاتر، دورهٔ مالی، سرفصل‌ها). هیچ قضاوت تازه‌ای ندارد جز درختی‌بودن، که آن هم تابعش موجود است.

**هدف:** `/accounting/cost-centers` از «به‌زودی» به CRUD واقعی تبدیل شود، تا کارت ۱۵ بتواند `costCenterId` را اعتبارسنجی کند.

**مسیرهای تحت مالکیت انحصاری:**
- `apps/bazaar/app/api/cost-centers/**`
- `apps/bazaar/app/(protected)/accounting/cost-centers/**`
- **فقط خط ۶۶** `apps/bazaar/config/menu.ts` (برداشتن `comingSoon: true, expectedSprint: '۲۴'` از ردیف «مراکز هزینه»)

**مرجع کپی (وجودشان راستی‌آزمایی شده) — ترجیح به ترتیب:**
- **route:** `apps/bazaar/app/api/fiscal-years/route.ts` (همان ساختار `requireSession` → `requireOrgId` → `requireAdmin` → zod → `P2002`). ⚠️ **ولی `requireBookSetId` را کپی نکن** — مرکز هزینه دادهٔ پایه است و دفتر نمی‌گیرد (ت۲۴). فقط `requireOrgId`.
- **صفحه و کامپوننت‌ها:** `apps/bazaar/app/(protected)/accounting/books/` (`page.tsx` · `components/book-set-list.tsx` · `components/book-set-form-sheet.tsx` · `hooks/use-book-sets.ts` · `lib/validation.ts` · `types.ts`) — نزدیک‌ترین معادل: CRUD ساده با sheet.
- **نمای درختی:** `apps/bazaar/lib/accounting/tree.ts` — `buildAccountTree` و `getDescendantIds` هر دو **generic** اند روی `{ id, parentId }` (خط ۳۰ و ۶۸، راستی‌آزمایی‌شده) و روی `CostCenter` هم کار می‌کنند. **دوباره ننویسش.**
- **صفحهٔ فعلی که جایگزین می‌شود:** `apps/bazaar/app/(protected)/accounting/cost-centers/page.tsx` + `components/cost-centers-table.tsx` (امروز `ComingSoon` + `sampleCostCenters`).

**مهم:**

۱. 🔴 **`sampleCostCenters` از `@/lib/sample-data` حذف نمی‌شود** — ت۹ گام ۱. صفحه دیگر مصرفش نمی‌کند، ولی **فایل `lib/sample-data/index.ts` مال هیچ کارتی نیست و لمس نمی‌شود**. فقط import را از صفحهٔ خودت بردار.
۲. **گارد حذف:** مرکز هزینه‌ای که ردیف سند دارد حذف نمی‌شود → `409`. در گام ۲ چون هنوز سندی نیست عملاً هرگز نمی‌افتد، ولی بنویسش — بعداً نوشتنش یعنی یک مرکز هزینهٔ حذف‌شده با ردیف‌های یتیم. الگوی گارد: `apps/bazaar/app/(protected)/accounting/chart-of-accounts/lib/account-guards.ts`.
۳. **`code` با ارقام لاتین ذخیره می‌شود** (ت۴ گام ۱). ورودی فارسی در مرز API نرمال می‌شود — `normalizeAccountCode` از `apps/bazaar/lib/accounting/account-code.ts` (خط ۴۴) دقیقاً همین کار را می‌کند و `-` را هم نگه می‌دارد. **از `normalizeBarcode` استفاده نکن.**
۴. **مرکز هزینهٔ درختی، عمق آزاد** — برخلاف `Account` (ت۵) این‌جا هیچ سطح نام‌داری نیست و `level` هم نیست.

**تست پذیرش — مرحله‌ای؛ API با `curl` روی هاست، UI در مرورگر:**

> ورود با `admin@sample.local` (سازمان `80727180-0da7-48c8-bcf6-b1e34a90a013`). روش گرفتن کوکی: [`DEV_LOGINS.md`](../../DEV_LOGINS.md) بخش «اثبات ورود با `curl`».

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | `POST /api/cost-centers` با `{code:'100', name:'اداری'}` | `201` + بدنه شامل `id` |
| ۲ | `POST` دوباره با همان `code` | `409` و پیام فارسی — نه `500` |
| ۳ | `POST` با `{code:'۱۰۱', name:'تولید'}` (ارقام فارسی) | `201`، و `psql` نشان بدهد `code = '101'` با ارقام **لاتین** |
| ۴ | `POST` با `{code:'110', name:'خط ۱', parentId:<id تولید>}` | `201` |
| ۵ | `GET /api/cost-centers` | هر سه ردیف، و «خط ۱» با `depth: 1` زیر «تولید» |
| ۶ | همان `GET` با کوکی `op-test@bazaar.local` | **`403`** |
| ۷ | همان `GET` با کوکی `faezeh@aaween.local` (سازمان آوین) | **صفر ردیف** — مرز تنانت واقعی است، نه endpoint مرده |
| ۸ | `DELETE` روی «تولید» که فرزند دارد | `409` با پیام فارسی |
| ۹ | صفحهٔ `/accounting/cost-centers` در مرورگر | جدول با سه ردیف و تورفتگی درختی؛ **هیچ overlay «به‌زودی»** |
| ۱۰ | سایدبار | ردیف «مراکز هزینه» بدون نشان «به‌زودی» |
| ۱۱ | `npx tsc --noEmit` | صفر خطا |

⚠️ ردیف ۷ **شاهد تقابلی** است و حذف نمی‌شود — گام ۱ سه بار یاد گرفت که «فهرست خالی» به‌تنهایی می‌تواند یعنی endpoint خراب است، نه فیلتر درست.
🔴 **دادهٔ تستی که ساختی را پاک نکن** — سه مرکز هزینه در سازمان نمونه دقیقاً همان چیزی است که کارت ۱۵ و ۱۷ لازم دارند. در گزارشت با `id` بنویسشان.

**دامنهٔ کامیت:** سه مسیر بالا. پیام: `feat(bazaar): مراکز هزینه — API و صفحهٔ CRUD درختی`

---

## کارت ۱۵ — API سند حسابداری: CRUD تراکنشی، تعادل، گذار وضعیت، سند اصلاحی

**agent: `impl-build`** — این گران‌ترین کارت گام ۲ است. تراکنش چندجدولی، بازمحاسبهٔ جمع داخل تراکنش، تولید شمارهٔ بدون تکرار زیر همزمانی، تغییرناپذیری سند قطعی، مرز قاعدهٔ ۷ روی دو جدول، و سریال‌سازی `BigInt`. هیچ‌کدامش «الگو را دنبال کن» نیست.

**هدف:** endpointهایی که یک سند دوطرفهٔ واقعی می‌سازند، و **هیچ راهی برای ساختن سند ناموازن یا ویرایش سند قطعی باقی نمی‌گذارند**.

**مسیرهای تحت مالکیت انحصاری:** `apps/bazaar/app/api/journal-entries/**` — و بس. این کارت هیچ فایل UI و هیچ فایل `lib/` را عوض نمی‌کند.

**مرجع کپی (وجودشان راستی‌آزمایی شده):**
- **ساختار route و مرز تنانت + دفتر:** `apps/bazaar/app/api/fiscal-years/route.ts` — الگوی کامل `requireSession` → `requireOrgId` → `getBookSetFilter`/`requireBookSetId` → zod → `P2002` → پیام فارسی. 🔴 **این دقیقاً همان قاعدهٔ ۷ است و عیناً تکرار می‌شود.**
- **کمک‌کننده‌ها (موجود، `apps/bazaar/lib/api-helpers.ts`):** `requireSession` (خط ۲۶) · `requireOrgId` (خط ۸۰) · `getBookSetFilter` (خط ۱۸۴) · `requireBookSetId` (خط ۱۹۱) · `requireAdmin` (خط ۸۸) · `jsonError` (خط ۲۲). **این فایل مال هیچ کارتی در این pack نیست — فقط import می‌شود.**
- **تراکنش چندجدولی زنده در همین اپ:** `apps/bazaar/app/api/accounts/default-chart/route.ts` (خط ۸۲ داخل یک `tx`).
- **توابع خالصی که مصرف می‌شوند:** همهٔ خروجی کارت ۱۳ (`lib/accounting/journal/**`, `lib/accounting/nature.ts`).

**Endpointها:**

| مسیر | متد | کار |
|---|---|---|
| `/api/journal-entries` | `GET` | فهرست سندهای **دفتر فعال** + فیلتر `status`، `fiscalYearId`، بازهٔ تاریخ، جست‌وجوی متنی در شرح/شماره |
| `/api/journal-entries` | `POST` | ساخت سند `DRAFT` با ردیف‌هایش، در **یک** تراکنش |
| `/api/journal-entries/[id]` | `GET` | سند + ردیف‌ها + تفصیلی‌ها + مرکز هزینه + نام حساب |
| `/api/journal-entries/[id]` | `PATCH` | ویرایش کامل (header + جایگزینی کل ردیف‌ها) — فقط اگر `isEditable(status)` |
| `/api/journal-entries/[id]` | `DELETE` | فقط `DRAFT` (ت۳۰)، وگرنه `409` |
| `/api/journal-entries/[id]/status` | `POST` | گذار وضعیت با `canTransition` |
| `/api/journal-entries/[id]/reverse` | `POST` | ساخت سند اصلاحی `DRAFT` با `reversalOfId` |

**مهم — چیزهایی که اشتباه جواب داده می‌شوند:**

۱. 🔴 **قاعدهٔ ۷ روی هر کوئری، هر دو بُعد.** `organizationId` **و** `bookSetId` در `where` هر `findMany`/`findUnique`/`update`/`delete` — کنار هم، نه به‌جای هم. برای `JournalLine` هم همین (ت۲۵). ⚠️ `findUnique({ where: { id } })` **کافی نیست** — از `findFirst({ where: { id, organizationId, bookSetId } })` استفاده کن، وگرنه با حدس زدن یک `id` سند سازمان دیگر خوانده می‌شود.
۲. 🔴 **`organizationId` و `bookSetId` روی ردیف از header کپی می‌شوند، هرگز از بدنهٔ درخواست** (ت۳ + ت۲۵). اگر کاربر در بدنه فرستاد، **نادیده گرفته می‌شود** — نه خطا، فقط نادیده.
۳. 🔴 **سریال‌سازی `BigInt`** (ت۱۸). `NextResponse.json()` روی `BigInt` **throw** می‌کند (`TypeError: Do not know how to serialize a BigInt`) و به‌صورت یک `500` بی‌ربط ظاهر می‌شود. یک نگاشت صریح در همین پوشه بنویس که `debit`/`credit`/`totalDebit`/`totalCredit` را به `string` تبدیل کند، **قبل** از `NextResponse.json`. ⚠️ `JSON.stringify` سراسری را patch نکن.
۴. **جمع‌ها از ردیف‌ها بازمحاسبه می‌شوند، نه از ورودی خوانده.** `computeEntryTotals` کارت ۱۳ داخل همان تراکنش صدا زده می‌شود و `totalDebit`/`totalCredit` از خروجی آن نوشته می‌شوند. اگر از بدنهٔ درخواست بخوانی، `CHECK` دیتابیس (ت۱۹) بی‌اثر می‌شود چون کاربر می‌تواند دو عدد برابر دروغین بفرستد.
۵. **تولید شماره داخل تراکنش با قفل.** `nextEntryNumber` کارت ۱۳ روی نتیجهٔ یک `SELECT ... FOR UPDATE` (یا `$queryRaw` معادل) اجرا می‌شود، نه روی یک `findMany` بی‌قفل. دو درخواست همزمان نباید یک شماره بگیرند. اگر ساده‌تر و محکم‌تر با گرفتن خطای `P2002` و یک retry حل می‌شود، آن هم قبول است — **ولی بنویس کدام را انتخاب کردی و چرا**.
۶. 🔴 **کنترل ماهیت (ت۱۳/ت۱۶) در `POST` و `PATCH` و در گذار به `FINALIZED` اعمال می‌شود.** برای هر حسابی که ردیف‌های این سند لمس می‌کنند، مانده‌ی **بعد از این سند** محاسبه و به `checkBalanceAgainstNature` داده می‌شود:
   - `BLOCK` → پاسخ **`422`** با نام و کد حساب در پیام فارسی. (این دقیقاً «اکیداً بدهکار → جلوگیری از ثبت سند» ت۱۳ است.)
   - `WARN` → سند **ثبت می‌شود** و هشدارها در بدنهٔ پاسخ زیر کلید `warnings: string[]` برمی‌گردند. ⚠️ **هشدار نباید ثبت را متوقف کند** — ت۱۳ می‌گوید هشدار «در گزارش» است.
   - `NONE` → هیچ.
   هیچ `if (nature === ...)` ننویس — فقط `natureSeverity`/`checkBalanceAgainstNature` کارت ۱۳ (ت۱۶).
۷. 🔴 **قاعدهٔ ۴ — مرز ماژول عملیاتی.** `sourceModule` همیشه `'MANUAL'` نوشته می‌شود و **از بدنهٔ درخواست خوانده نمی‌شود** (ت۲۲). `sourceRefId` و `postingRuleKey` در گام ۲ همیشه `null` اند. هیچ route عملیاتی (فاکتور، پرداخت، هزینه) به این endpointها وصل نمی‌شود — گام ۴ این کار را از مسیر `PostingRule` می‌کند.
۸. 🔴 **هیچ منطق بستن دوره** (ت۱۰). سند باید در یک `FiscalYear` **باز** بیفتد، ولی «باز» یعنی `status = 'OPEN'` **خوانده** می‌شود — هیچ‌جا نوشته نمی‌شود، و هیچ endpoint بستن/بازگشایی ساخته نمی‌شود.
۹. **اعتبارسنجی ارجاع‌ها:** `accountId` باید حساب **همین سازمان** و در سطح `MOIN` یا `TAFSILI` باشد (ثبت روی گروه/کل غلط حسابداری است) → `422`. `costCenterId` باید مرکز هزینهٔ همین سازمان باشد. هر `subsidiaryTypeId` روی ردیف باید در `AccountSubsidiaryBinding` آن حساب مجاز باشد، و اگر `isRequired = true` بود و نیامده بود → `422`.
۱۰. **ارز در گام ۲ نوشته نمی‌شود** (ت۲۱). ستون‌ها هستند، zod آن‌ها را نمی‌پذیرد، مقدارشان `null` می‌ماند.

**تست پذیرش — مرحله‌ای، `curl` روی هاست (هیچ مرورگری لازم نیست):**

> ورود با `admin@sample.local` (سازمان `80727180-0da7-48c8-bcf6-b1e34a90a013` — ۳۶۴ سرفصل). ⚠️ این سازمان باید دفتر و دورهٔ مالی داشته باشد؛ اگر ندارد با API کارت ۴ و ۶ بساز (**پاک نکن، اضافه کن**) و `id`ها را در گزارش بنویس.

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | `POST` سند متوازن دوردیفه (بدهکار `111001` صندوق، بستانکار یک معین درآمد) | `201`، بدنه شامل `number: "1"`، `status: "DRAFT"`، `totalDebit`/`totalCredit` **به‌صورت رشته** |
| ۲ | `psql`: `SELECT "totalDebit","totalCredit","sourceModule" FROM "JournalEntry" WHERE id=...` | برابر، و `sourceModule = 'MANUAL'` |
| ۳ | `psql`: `SELECT "organizationId","bookSetId" FROM "JournalLine" WHERE "journalEntryId"=...` | هر دو ردیف **پر** و برابر header (ت۲۵) |
| ۴ | `POST` سند **ناموازن** (بدهکار ۱۰۰٬۰۰۰ / بستانکار ۵۰٬۰۰۰) | **`422`** با پیام فارسی — و `psql` نشان بدهد **هیچ ردیف نیمه‌ساخته‌ای** نمانده (تراکنش واقعی بوده) |
| ۵ | `POST` دوم | `number: "2"` — نه `"1"` |
| ۶ | `POST` با `sourceModule: "POS"` در بدنه | `201` ولی `psql` نشان بدهد `sourceModule = 'MANUAL'` (بند ۷) |
| ۷ | `POST` با `accountId` یک حساب سطح `GROUP` | **`422`** |
| ۸ | `POST /[id]/status` با `to: "REVIEWED"` سپس `"APPROVED"` سپس `"FINALIZED"` | هر سه `200` |
| ۹ | `PATCH` روی همان سند قطعی‌شده | **`409`** |
| ۱۰ | `DELETE` روی همان سند قطعی‌شده | **`409`**؛ و `DELETE` روی یک `DRAFT` → `200` |
| ۱۱ | `POST /[id]/reverse` روی سند قطعی‌شده | `201`، سند تازه `DRAFT` با بدهکار/بستانکار **جابه‌جا** و `reversalOfId` پر |
| ۱۲ | `GET /api/journal-entries` با کوکی `faezeh@aaween.local` | **صفر ردیف** (سازمان دیگر) |
| ۱۳ | `GET /api/journal-entries/[id]` با همان کوکی و `id` سند سازمان نمونه | **`404`** — نه `200`، نه `500` |
| ۱۴ | سوییچ دفتر فعال آوین به دفتر دوم، سپس `GET` | فهرست عوض می‌شود — **شاهد تقابلی قاعدهٔ ۷** |
| ۱۵ | حسابی را در `psql` به `STRICT_CREDIT` تغییر بده، بعد سندی بزن که مانده‌اش را بدهکار کند | **`422`** با نام حساب در پیام. سپس همان حساب را به `CREDIT` برگردان و دوباره بزن → **`201`** با `warnings` ناخالی |
| ۱۶ | `GET` هر endpoint با کوکی `op-test@bazaar.local` | **`403`** |
| ۱۷ | `npx tsc --noEmit` | صفر خطا |

⚠️ ردیف ۱۵ حالت حساب را عوض می‌کند — **در پایان برش گردان** و در گزارش بنویس کدام `id` را لمس کردی. این تنها تغییر حالت مجاز بیرون از مالکیت این کارت است.
🔴 **سندهایی که ساختی را پاک نکن** — کارت ۱۶ و ۱۷ به فهرست ناخالی نیاز دارند. `id`ها را در گزارش بنویس.

**دامنهٔ کامیت:** فقط `apps/bazaar/app/api/journal-entries/**`. پیام: `feat(bazaar): API سند حسابداری — ثبت تراکنشی، تعادل، گذار وضعیت، سند اصلاحی`

---

## کارت ۱۶ — صفحهٔ اسناد حسابداری: فهرست و نمای سند

**agent: `impl-feature`** — صفحهٔ فهرست + نمای فقط‌خواندنی، الگویش سه بار در همین اپ زنده است. قضاوت تازه ندارد؛ فرمِ ثبت عمداً در کارت ۱۷ جداست.

**هدف:** `/accounting/journal-entries` از «به‌زودی» به فهرست واقعیِ دفتر فعال تبدیل شود، به‌علاوهٔ نمای یک سند با ردیف‌هایش.

**مسیرهای تحت مالکیت انحصاری (فایلی، نه پوشه‌ای):**
- `apps/bazaar/app/(protected)/accounting/journal-entries/page.tsx`
- `.../journal-entries/types.ts`
- `.../journal-entries/hooks/**`
- `.../journal-entries/components/journal-entries-list.tsx`
- `.../journal-entries/components/journal-entry-status-badge.tsx`
- `.../journal-entries/[id]/page.tsx` · `.../[id]/components/**`
- **فقط خط ۶۳** `apps/bazaar/config/menu.ts` (برداشتن `comingSoon`)

⚠️ **`components/journal-entries-table.tsx` موجود مال توست** (امروز `sampleJournalBook` را نشان می‌دهد) — حذفش کن و `journal-entries-list.tsx` را جایش بگذار. **ولی `@/lib/sample-data` را لمس نکن** (ت۹).

**مرجع کپی (وجودشان راستی‌آزمایی شده):**
- **صفحه + گارد نقش:** `apps/bazaar/app/(protected)/accounting/journal-entries/page.tsx` امروز (خط ۱۰ تا ۱۳ — الگوی `getServerSession` + `redirect('/pos')`). گارد را نگه‌دار، `ComingSoon` را بردار.
- **فهرست و فیلتر:** `apps/bazaar/app/(protected)/accounting/fiscal-year/components/fiscal-year-list.tsx` و `.../chart-of-accounts/components/account-table.tsx`.
- **hook:** `apps/bazaar/app/(protected)/accounting/fiscal-year/hooks/use-fiscal-years.ts` — الگوی کامل `useQuery`/`useMutation` با `apiFetch`/`jsonBody` از `@/lib/api-fetch` و `toast` فارسی. **عیناً همین شکل.**
- **برچسب وضعیت:** `Badge` از `@/components/ui/badge` — واریانت‌های `success`/`warning`/`info` مجازند (`AGENTS.md`). برچسب‌های فارسی از `JOURNAL_ENTRY_STATUS_LABELS` کارت ۱۳ می‌آیند، **دوباره ننویسشان**.

**مهم:**

۱. 🔴 **تاریخ‌ها جلالی‌اند.** `import { toJalali } from '@atlas/persian-date'` — هرگز `toLocaleDateString('fa-IR')`. ⚠️ و بدان که در همین فاز یک باگ off-by-one در `JalaliDatePicker` هسته پیدا و رفع شد (کامیت `1abb60ae`) — اگر تاریخی یک روز عقب دیدی، **اول بگرد ببین جای دیگری `toISOString()` روی تاریخ تقویمی هست**، نه اینکه با یک `+1` بپوشانیش.
۲. 🔴 **RTL: `ps-`/`pe-`/`ms-`/`me-`**، نه `pl-`/`pr-`.
۳. **ستون دفتر لازم نیست ولی زمینهٔ دفتر لازم است.** بخش ۲-۱۰ سند: «رابط کاربری باید همیشه و بدون ابهام نشان دهد کاربر در کدام دفتر ایستاده؛ خطای سند را در دفتر اشتباه زدم گران‌ترین خطای این ماژول است». سوییچر هدر (`components/layouts/layout-14/components/book-switcher.tsx`) این را می‌دهد و **مال تو نیست** — فقط مطمئن شو صفحهٔ تو ادعای متناقضی نمی‌کند.
۴. **مبالغ رشته‌اند نه عدد** (ت۱۸ / بند ۳ کارت ۱۵). در `types.ts` `string` تایپشان کن و برای نمایش با جداکنندهٔ هزارگان و ارقام فارسی فرمت کن. `Number()` روی آن‌ها نزن.
۵. **حالت خالی واقعی است.** سازمان بدون دفتر (آتیلیس) و دفتر بدون سند هر دو باید پیام راهنما بدهند نه جدول خالی بی‌توضیح — الگویش `apps/bazaar/app/(protected)/accounting/fiscal-year/page.tsx`.

**تست پذیرش — مرحله‌ای، مرورگر:**

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | ورود `admin@sample.local` → `/accounting/journal-entries` | فهرست سندهای کارت ۱۵ دیده می‌شود؛ **هیچ overlay «به‌زودی»** |
| ۲ | ستون تاریخ | جلالی (`۱۴۰۵/…`) — نه میلادی |
| ۳ | ستون مبلغ | با جداکنندهٔ هزارگان و ارقام فارسی |
| ۴ | ستون وضعیت | «پیش‌نویس»/«قطعی‌شده» فارسی، نه `DRAFT` |
| ۵ | فیلتر وضعیت روی «قطعی‌شده» | فقط سندهای قطعی |
| ۶ | کلیک روی یک سند → `/[id]` | ردیف‌ها با کد و نام حساب، مرکز هزینه، بدهکار/بستانکار، و **جمع فوتر برابر** |
| ۷ | ورود `faezeh@aaween.local` → همان صفحه | فهرست **متفاوت** (سندهای آوین یا خالی) — نه سندهای سازمان نمونه |
| ۸ | سوییچ دفتر در هدر (آوین) | فهرست عوض می‌شود بدون خطا |
| ۹ | ورود `op-test@bazaar.local` → همان URL | ریدایرکت به `/pos` |
| ۱۰ | سایدبار | «اسناد حسابداری» بدون نشان «به‌زودی» |
| ۱۱ | `npx tsc --noEmit` | صفر خطا |

**دامنهٔ کامیت:** مسیرهای بالا. پیام: `feat(bazaar): صفحهٔ اسناد حسابداری — فهرست دفتر فعال و نمای سند`

---

## کارت ۱۷ — فرم ثبت سند: شبکهٔ ردیف‌ها، جمع زنده، اقدام‌های وضعیت

**agent: `impl-build`** — شبکهٔ ردیف سند یک جدول ویرایش‌پذیر با جمع زنده، انتخابگر حساب از یک درخت ۳۶۴ ردیفی، ابعاد تفصیلی **وابسته به حساب انتخاب‌شده**، و قفل‌شدن بر اساس وضعیت است. هیچ معادل دقیقی در اپ ندارد و «CRUD متعارف» نیست.

**هدف:** حسابدار بتواند سند دوطرفهٔ واقعی ثبت، ویرایش و قطعی کند، و **رابط هرگز نگذارد سند ناموازن ثبت شود** — در حالی که منبع حقیقت همچنان API است.

**مسیرهای تحت مالکیت انحصاری:**
- `apps/bazaar/app/(protected)/accounting/journal-entries/new/**`
- `.../journal-entries/[id]/edit/**`
- `.../journal-entries/components/journal-entry-form.tsx`
- `.../journal-entries/components/journal-line-grid.tsx`
- `.../journal-entries/components/journal-entry-actions.tsx`
- `.../journal-entries/lib/**`

⚠️ **`types.ts` و `hooks/` مال کارت ۱۶ است.** اگر تایپ یا hook تازه لازم داشتی، `SendMessage` به مالک کارت ۱۶ — ادیت نکن. (به همین دلیل این کارت یک موج بعد از ۱۶ است.)

**مرجع کپی (وجودشان راستی‌آزمایی شده):**
- **فرم + zod + sheet:** `apps/bazaar/app/(protected)/accounting/chart-of-accounts/components/account-form-sheet.tsx` و `.../lib/validation.ts` — الگوی `useForm` + `zodResolver` + پیام فارسی.
- **انتخابگر حساب:** `apps/bazaar/app/(protected)/accounting/chart-of-accounts/components/account-tree.tsx` + `lib/search.ts` (جست‌وجو در کد و نام) — منطق جست‌وجو را **دوباره ننویس**، مصرفش کن.
- **فیلد ابعاد تفصیلی وابسته به حساب:** 🔴 `apps/bazaar/app/(protected)/accounting/chart-of-accounts/components/subsidiary-bindings-field.tsx` **از قبل هست** و همان مسئله را از سمت تعریف حساب حل کرده. بخوانش قبل از نوشتن؛ نصف کار این کارت آن‌جاست.
- **تاریخ جلالی:** `import { JalaliDatePicker } from '@atlas/persian-date'` (یا re-export موجود اپ — همان چیزی که `fiscal-year-form-sheet.tsx` استفاده می‌کند؛ از آن فایل کپی کن، حدس نزن).

**مهم:**

۱. 🔴 **اعتبارسنجی UI جایگزین API نیست، تکرار آن است.** دکمهٔ ثبت وقتی سند ناموازن است غیرفعال می‌شود، **ولی** اگر API `422` داد پیامش عیناً به کاربر نشان داده می‌شود. قاعدهٔ ۱ بخش ۴ سند: «چک در سطح دیتابیس/سرویس، **نه فقط در UI**».
۲. 🔴 **جمع زنده با `bigint` محاسبه می‌شود** (ت۱۸). ورودی کاربر رشته است → با `BigInt()` تبدیل کن، نه `parseInt`. `Number` روی مبلغ ریالی بزرگ دقت را می‌خورد (ریال یک رقم از تومان بزرگ‌تر است — ت۳۱) و جمع فوتر با جمع سرور یکی درنمی‌آید — و آن‌وقت `CHECK` دیتابیس یک `500` نامفهوم می‌دهد.
۳. **هر ردیف فقط یک طرف.** وارد کردن عدد در بدهکار، بستانکار همان ردیف را صفر می‌کند. (این هم `CHECK` دیتابیس است هم `validateEntryBalance`.)
۴. **ابعاد تفصیلی از `AccountSubsidiaryBinding` حساب انتخاب‌شده می‌آیند** (ت۲۰). حسابی که `binding` ندارد هیچ فیلد تفصیلی نشان نمی‌دهد؛ `isRequired = true` یعنی فیلد اجباری با ستارهٔ قرمز.
۵. 🔴 **مرکز هزینه یک فیلد مستقل روی ردیف است** (ت۱۴) — **نه** یکی از ابعاد تفصیلی، در هیچ حالتی. ت۱۴-ب فقط **جای نمایش** این فیلد را عوض می‌کند و کار **کارت ۱۸** است؛ در این کارت فیلد سر جای مستقل خودش است.
۶. **اقدام‌های وضعیت از `canTransition` می‌آیند** (کارت ۱۳). دکمه‌ای که مجاز نیست **نمایش داده نمی‌شود**، نه اینکه نمایش داده شود و خطا بدهد. سند `FINALIZED` فقط دکمهٔ «سند اصلاحی» دارد.
۷. **ارز در UI نیست** (ت۲۱). ستونش در دیتابیس هست، در فرم نیست.
۸. **RTL و جلالی** — همان بندهای ۱ و ۲ کارت ۱۶.

**تست پذیرش — مرحله‌ای، مرورگر (ورود `admin@sample.local`):**

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | `/accounting/journal-entries/new` | فرم با تاریخ جلالی، شرح، و شبکهٔ ردیف خالی |
| ۲ | یک ردیف: انتخاب حساب با جست‌وجوی «صندوق» | حساب `111001` پیدا می‌شود |
| ۳ | بدهکار `1000000`، سپس تایپ در بستانکار همان ردیف | بدهکار **صفر می‌شود** |
| ۴ | فقط یک ردیف بدهکار | دکمهٔ ثبت **غیرفعال** + پیام فارسی «سند متوازن نیست» |
| ۵ | ردیف دوم بستانکار `1000000` | جمع فوتر برابر، دکمه **فعال** |
| ۶ | ثبت | ریدایرکت به سند تازه، `201`، و در `psql` `totalDebit = totalCredit = 1000000` |
| ۷ | انتخاب حسابی که `AccountSubsidiaryBinding` دارد | فیلد آن بُعد تفصیلی **ظاهر می‌شود**؛ حساب بدون binding → هیچ فیلدی |
| ۸ | ردیفی با مرکز هزینه (از کارت ۱۴) | ثبت می‌شود و `psql` `costCenterId` را پر نشان می‌دهد |
| ۹ | `psql`: `SELECT count(*) FROM "JournalLineSubsidiary" WHERE ...` برای همان ردیف | **صفر** رکورد به‌ازای مرکز هزینه — مرکز هزینه هرگز تفصیلی نمی‌شود (ت۱۴/ت۲۷) |
| ۱۰ | گذار سند تا `FINALIZED` | دکمه‌های ویرایش/حذف **ناپدید** می‌شوند؛ فقط «سند اصلاحی» می‌ماند |
| ۱۱ | «سند اصلاحی» | سند `DRAFT` تازه با بدهکار/بستانکار جابه‌جا باز می‌شود |
| ۱۲ | ثبت سندی که یک حساب `STRICT_*` را خلاف ماهیت می‌کند | پیام `422` سرور **به کاربر نشان داده می‌شود**، نه یک toast عمومی «خطا» |
| ۱۳ | `npx tsc --noEmit` | صفر خطا |

**دامنهٔ کامیت:** مسیرهای بالا. پیام: `feat(bazaar): فرم ثبت سند حسابداری — شبکهٔ ردیف، جمع زنده، اقدام‌های وضعیت`

---

## کارت ۱۸ — ت۱۴-ب: پرچم «مرکز هزینه را به‌عنوان تفصیلی نشان بده»

**agent: `impl-feature`** — یک پرچم تنظیمات با الگوی موجود `featureX`، به‌علاوهٔ یک تغییر نمایشی کوچک. کار متعارف است؛ **ولی بند «مهم ۱» زیر غیرقابل‌مذاکره است و بازبین دقیقاً همان را می‌سنجد.**

**هدف:** انعطاف ت۱۴-ب، **فقط در لایهٔ نمایش**، طبق §۴-۲ سیاست کلی پلتفرم.

**مسیرهای تحت مالکیت انحصاری:**
- `apps/bazaar/lib/store-settings.ts`
- `apps/bazaar/app/(protected)/settings/**`
- `apps/bazaar/app/api/settings/route.ts`
- `.../accounting/journal-entries/components/subsidiary-display.tsx` (فایل **تازه**)

**مرجع کپی (وجودشان راستی‌آزمایی شده):**
- **الگوی پرچم:** `apps/bazaar/lib/store-settings.ts` — `featureAccounting` در سه جا هست: `interface StoreSettings` (خط ۳۲)، `STORE_SETTINGS_SELECT` (خط ۷۳)، و تایپ ردیف خام زیرش. `showCostCenterAsSubsidiary` دقیقاً همان سه جا را می‌گیرد.
- **کارت تنظیمات:** `apps/bazaar/app/(protected)/settings/components/sales-period-card.tsx` و `hook`ش `hooks/use-store-settings-form.ts`.

**آنچه ساخته می‌شود:**

۱. `showCostCenterAsSubsidiary` به `StoreSettings`، `STORE_SETTINGS_SELECT` و `GET`/`PATCH` تنظیمات اضافه می‌شود. (ستون دیتابیس را **کارت ۱۲** ساخته — تو فقط وصلش می‌کنی.)
۲. یک سوییچ در صفحهٔ تنظیمات، زیر گروه حسابداری، با متن راهنمای صریح: «فقط شیوهٔ **نمایش** را عوض می‌کند؛ نحوهٔ ذخیرهٔ اطلاعات تغییری نمی‌کند.»
۳. `subsidiary-display.tsx`: یک تابع/کامپوننت که فهرست «ابعاد تفصیلیِ نمایشیِ» یک ردیف سند را می‌سازد — ابعاد واقعی از `JournalLineSubsidiary`، **به‌علاوهٔ** یک سطر مجازی «مرکز هزینه» **فقط اگر پرچم روشن باشد**.

**مهم:**

۱. 🔴🔴 **آزمون قطعی این کارت، و شرط رد شدنش:** یک سند با `costCenterId` پر، وقتی پرچم `true` است و وقتی `false` است، **بایت‌به‌بایت یکسان** در دیتابیس ذخیره می‌شود. یعنی:
   - هیچ ردیفی در `JournalLineSubsidiary` به‌ازای مرکز هزینه ساخته نمی‌شود — **هرگز، در هیچ حالت پرچم**.
   - هیچ `SubsidiaryType` ای با کلید `COST_CENTER` ساخته نمی‌شود.
   - `JournalLine.costCenterId` تنها جای این داده می‌ماند.
   اگر پرچم شکل **داده** را عوض کرد، **غلط طراحی شده و کارت رد است** — ت۱۴-ب صریح است.
۲. **سطر مجازی باید در UI معلوم باشد که مرکز هزینه است**، نه یک تفصیلی واقعی جعلی. برچسبش «مرکز هزینه» می‌ماند.
۳. **پیش‌فرض `false`** — سه نصب موجود نباید یک‌شبه نمایششان عوض شود (همان استدلال ت۷ گام ۱).
۴. **`@atlas/entitlements` این‌جا لازم نیست.** این یک ترجیح نمایش است، نه یک گیت طرح فروشی. هیچ `if (plan === ...)` نوشته نمی‌شود (تلهٔ ۷).

**تست پذیرش — مرحله‌ای؛ این کارت تنها کارتی است که تست پذیرشش یک مقایسهٔ `psql` است:**

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | پرچم `false` → سندی با مرکز هزینه ثبت کن → `psql`: `SELECT md5(string_agg(l.id||coalesce(l."costCenterId",'')||l.debit||l.credit, '|' ORDER BY l."lineNumber")) FROM "JournalLine" l WHERE l."journalEntryId"='<id>';` | هش **الف** را یادداشت کن |
| ۲ | `SELECT count(*) FROM "JournalLineSubsidiary" s JOIN "JournalLine" l ON l.id=s."journalLineId" WHERE l."journalEntryId"='<id>';` | عدد **ب** را یادداشت کن |
| ۳ | پرچم را در تنظیمات `true` کن، صفحهٔ سند را باز کن، یک سند **تازه** با همان شکل ثبت کن | `201` |
| ۴ | همان دو کوئری روی سند تازه | هش با **الف** هم‌ساختار (فقط `id`ها فرق دارند) و عدد **دقیقاً برابر ب** |
| ۵ | نمای سند با پرچم `true` | مرکز هزینه **در بخش تفصیلی‌ها** با برچسب «مرکز هزینه» دیده می‌شود |
| ۶ | همان سند با پرچم `false` | مرکز هزینه در **ستون مستقل خودش** دیده می‌شود، و در بخش تفصیلی‌ها **نیست** |
| ۷ | `SELECT count(*) FROM "SubsidiaryType" WHERE key ILIKE '%COST%';` | **صفر** در هر دو حالت |
| ۸ | `npx tsc --noEmit` | صفر خطا |

🔴 ردیف ۴ و ۷ قلب این کارت‌اند. اگر هر کدام نیفتاد، کارت **تمام نشده** — حتی اگر UI درست به نظر برسد.

**دامنهٔ کامیت:** مسیرهای بالا. پیام: `feat(bazaar): پرچم نمایش مرکز هزینه به‌عنوان تفصیلی — فقط لایهٔ نمایش (ت۱۴-ب)`

---

## کارت ۱۹ — ت۱۵: نام نسخهٔ چهارم کدینگ

**agent: `impl-chore`** — یک رشته. **هیچ migration، هیچ منطق، هیچ تصمیم.** (ت۲۶ اثبات کرد که migration دادهٔ فرض‌شده در بریف لازم نیست.)

**هدف:** برچسب نسخهٔ چهارم کدینگ همان چیزی بشود که سعید انتخاب کرد.

**مسیر تحت مالکیت انحصاری:** `apps/bazaar/lib/accounting/types.ts` — و بس.

**آنچه عوض می‌شود:** در `CHART_VARIANT_LABELS` (خط ۲۲ تا ۲۷ همان فایل، راستی‌آزمایی‌شده):

```
IRAN_STANDARD: 'استاندارد ایران (سازمان حسابرسی)'   ← قدیم
IRAN_STANDARD: 'الگوی رایج کدینگ حسابداری ایران'    ← جدید
```

کامنت بالای بلوک (خط ۱۳ تا ۱۹) هم که «استاندارد ایران» را توضیح می‌دهد به‌روز می‌شود، با یک خط دلیل: آن نصب واقعی تدبیر عرض `1/3/5` داشت نه `2/4/6`، پس ادعای «یک استاندارد واحد» دروغ است — ت۱۵.

**مهم:**

۱. 🔴 **کلید `IRAN_STANDARD` عوض **نمی‌شود**** (ت۲۶). `Organization.chartVariant` این **کلید** را ذخیره می‌کند (`apps/bazaar/app/api/accounts/default-chart/route.ts` خط ۸۲) و `levelWidthsForVariant` روی همین رشته `switch` می‌کند (`.../chart-of-accounts/lib/level-widths.ts` خط ۱۹). عوض‌کردنش یعنی ۳۶۴ سرفصل سازمان `80727180-0da7-48c8-bcf6-b1e34a90a013` عرض کدشان را گم می‌کنند. **دست نزن.**
۲. 🔴 **هیچ فایل دیگری لمس نمی‌شود** — نه `iran-standard.ts` (مال کارت ۲۰)، نه `level-widths.ts`، نه صفحهٔ سرفصل‌ها.
۳. **نام فایل `iran-standard.ts` هم عوض نمی‌شود** — نام فایل یک شناسهٔ داخلی است، همان استدلال ت۲۶.

**تست پذیرش:**

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | `grep -rn 'استاندارد ایران (سازمان حسابرسی)' apps/bazaar/` | **صفر نتیجه** |
| ۲ | `grep -rn "IRAN_STANDARD" apps/bazaar/ \| wc -l` | همان عددی که **قبل** از تغییر بود (کلید دست‌نخورده) |
| ۳ | `/accounting/chart-of-accounts` → دیالوگ «ساخت کدینگ پیش‌فرض» | گزینهٔ چهارم «الگوی رایج کدینگ حسابداری ایران» |
| ۴ | `psql`: `SELECT "chartVariant" FROM "Organization" WHERE id='80727180-0da7-48c8-bcf6-b1e34a90a013';` | `IRAN_STANDARD` — **بدون تغییر** |
| ۵ | `npx tsc --noEmit` و `npx vitest run lib/accounting/` | صفر خطا، سبز |

**دامنهٔ کامیت:** یک فایل. پیام: `docs(bazaar): نام نسخهٔ چهارم کدینگ — «الگوی رایج کدینگ حسابداری ایران» (ت۱۵)`
(نوع `docs` عمدی است — هیچ رفتاری عوض نمی‌شود، فقط یک برچسب.)

---

## کارت ۲۰ — ماهیت پنج‌حالته در سرفصل حساب‌ها + انحلال سؤال باز ۱

**agent: `impl-feature`** — فرم و جدول موجودند و فقط یک enum دومقداری به پنج‌مقداری گشاد می‌شود. **ولی بند «مهم ۲» یک قضاوت دامنه‌ای دارد** (کدام ردیف‌های `iran-standard.ts` به `NONE` می‌روند) که با یک فیلتر ساده روی درخت حل می‌شود، نه با بازبینی ۳۶۴ ردیف یکی‌یکی.

**هدف:** حسابدار بتواند هر پنج حالت را انتخاب کند، و حدس‌های ماهیتِ اعتراف‌شدهٔ گام ۱ به «بدون کنترل» تبدیل شوند.

**مسیرهای تحت مالکیت انحصاری:**
- `apps/bazaar/lib/accounting/default-coding/iran-standard.ts`
- `apps/bazaar/app/(protected)/accounting/chart-of-accounts/**`

**آنچه عوض می‌شود:**

۱. **`lib/validation.ts` خط ۱۱** (راستی‌آزمایی‌شده): `z.enum(['DEBIT', 'CREDIT'])` → هر پنج مقدار.
۲. **`lib/validation.ts` خط ۳۱**: `nature: 'DEBIT'` در `defaultValues` → **`'NONE'`** (ت۱۶ — پیش‌فرض حدسی همان چیزی است که سؤال باز ۱ را ساخت).
۳. **`components/account-form-sheet.tsx`**: انتخابگر ماهیت پنج گزینه‌ای با برچسب‌های `ACCOUNT_NATURE_LABELS` **از کارت ۱۳** (`@/lib/accounting/nature`) — **دوباره ننویسشان**. کنار دو گزینهٔ «اکیداً»، متن راهنما: «مانده خلاف ماهیت، ثبت سند را متوقف می‌کند».
۴. **`components/account-table.tsx` و `account-tree.tsx`**: ستون ماهیت پنج حالت را نشان می‌دهد. `Badge` با `destructive` برای `STRICT_*`، `secondary` برای `DEBIT`/`CREDIT`، و خاکستری/`outline` برای `NONE`. ⚠️ **`Button` واریانت `success`/`warning` ندارد** (`AGENTS.md`) — ولی `Badge` دارد، و این‌جا `Badge` است.
۵. **`default-coding/iran-standard.ts`** (ت۱۷): هر ردیفی که زیر درخت گروه `62` یا گروه `91` است `nature: 'NONE'` می‌گیرد — یعنی خودِ `62` و `91` به‌علاوهٔ هر ردیفی که `code` ش با `62` یا `91` شروع می‌شود. بقیهٔ ردیف‌ها **دست‌نخورده**. کامنت هدر فایل (خط ۱۷ تا ۲۱) که امروز می‌گوید «حدس زده شده‌اند — بازبینی یک حسابدار توصیه می‌شود» به‌روز می‌شود: **این توصیه اجرا شد، جوابش «بدون کنترل» بود** (ت۱۳، تصمیم سعید ۱۴۰۵/۰۷/۰۷).

**مهم:**

۱. 🔴 **این کارت سؤال باز ۱ قدیمی را می‌بندد.** اگر در سندی دیدی که هنوز باز است، ببندش — ت۱۳ منحلش کرده. **دوباره بازش نکن و دنبال جواب «درست» برای ۶۲ و ۹۱ نگرد؛ جواب درستی وجود ندارد و همین دلیل وجود `NONE` است.**
۲. 🔴 **ردیف‌های سرفصل **موجود در دیتابیس** لمس نمی‌شوند.** تغییر `iran-standard.ts` فقط روی کدینگ‌هایی اثر دارد که **از این به بعد** ساخته می‌شوند. آن ۳۶۴ ردیف سازمان `80727180-…` همان‌طور می‌مانند و **هیچ `UPDATE` ای رویشان زده نمی‌شود** — آن‌ها شاهد زندهٔ ت۱۲ اند. (اگر حسابدار بخواهد، از فرم خودش عوضشان می‌کند.)
۳. **هیچ منطق شدتی این‌جا نوشته نمی‌شود** (ت۱۶). اعمال `BLOCK`/`WARN` کار کارت ۱۵ است؛ این کارت فقط **نمایش و انتخاب** است.
۴. **`TSV` مبدأ دست نمی‌خورد** — `docs/core/research/accounting/data/tadbir-chart-of-accounts.tsv` عمداً وفادار به مبدأ می‌ماند (هدر همان فایل، خط ۷).

**تست پذیرش — مرحله‌ای:**

| # | گام | شرط قبولی **مشاهده‌پذیر** |
|---|---|---|
| ۱ | `npx vitest run lib/accounting/default-coding/` | سبز (تست موجود کارت ۲ نباید بشکند) |
| ۲ | `grep -c "nature: 'NONE'" lib/accounting/default-coding/iran-standard.ts` | عددی برابر تعداد ردیف‌های زیر `62` و `91` — **نه صفر، نه ۳۶۴** |
| ۳ | `grep -c "nature:" lib/accounting/default-coding/iran-standard.ts` | **۳۶۴** — هیچ ردیفی گم نشده |
| ۴ | ورود `admin@sample.local` → `/accounting/chart-of-accounts` → «حساب جدید» | انتخابگر ماهیت **پنج** گزینه دارد، و پیش‌فرض **«بدون کنترل»** است |
| ۵ | ساخت حسابی با «اکیداً بدهکار» | `201`، و `psql` `nature = 'STRICT_DEBIT'` |
| ۶ | جدول و درخت سرفصل‌ها | ستون ماهیت برای آن حساب «اکیداً بدهکار» با `Badge` قرمز |
| ۷ | `psql`: `SELECT count(*) FROM "Account" WHERE "organizationId"='80727180-0da7-48c8-bcf6-b1e34a90a013';` | **۳۶۴ + تعداد حساب‌هایی که خودت ساختی** — هیچ ردیف قدیمی پاک یا عوض نشده |
| ۸ | `npx tsc --noEmit` | صفر خطا |

**دامنهٔ کامیت:** دو مسیر بالا. پیام: `feat(bazaar): ماهیت پنج‌حالتهٔ حساب در سرفصل‌ها + انحلال حدس ماهیت گروه ۶۲ و ۹۱`

---

## تله‌ها — چیزهایی که در همین کشف پیدا شد و کارگر غلط جواب می‌دهد

۱. 🔴 **`Int` سقف دارد و دفتر کل جای سرریز نیست — و در ریال بدتر است.** کل اپ `Int // تومان` است و کپی‌کردن همان قرارداد روی `JournalLine` **طبیعی‌ترین کار ممکن** است — و دو بار غلط: هم نوع، هم واحد. سقف `2,147,483,647` **ریال** یعنی فقط ~۲۱۵ میلیون تومان، که یک سند افتتاحیهٔ معمولی هم ردش می‌کند. ت۱۸ + ت۳۱، و بعد از اولین سند واقعی برگشت‌ناپذیر.

۲. 🔴 **`NextResponse.json` روی `BigInt` `throw` می‌کند** و به‌شکل یک `500` بی‌ربط ظاهر می‌شود — نه یک پیام خوانا. هر کسی که ت۱۸ را پیاده کند و این را نداند، نیم‌ساعت دنبال باگ در Prisma می‌گردد. کارت ۱۵ بند «مهم ۳».

۳. 🔴 **`Organization.chartVariant` کلید را ذخیره می‌کند نه برچسب را** — پس ت۱۵ **هیچ migration داده‌ای ندارد**، برخلاف آنچه بریف فرض کرده بود. شاهد: `apps/bazaar/app/api/accounts/default-chart/route.ts` خط ۸۲ (`data: { chartVariant: variant }`) و `lib/accounting/types.ts` خط ۲۶. اگر کسی «migration دادهٔ کوچک» را جدی بگیرد و `UPDATE "Organization" SET "chartVariant" = 'الگوی رایج…'` بزند، `levelWidthsForVariant` دیگر `IRAN_STANDARD` را نمی‌شناسد و **عرض کد ۳۶۴ سرفصل به `1/2/4` سقوط می‌کند**. ت۲۶.

۴. **`buildAccountTree` و `getDescendantIds` از قبل generic اند** (`lib/accounting/tree.ts` خط ۳۰ و ۶۸، روی `{ id, parentId }`). کارگر کارت ۱۴ به‌راحتی یک نسخهٔ دوم برای `CostCenter` می‌نویسد. ننویس.

۵. **`subsidiary-bindings-field.tsx` از قبل هست** و نصف کار کارت ۱۷ را کرده. کارگری که نبیندش شبکهٔ تفصیلی را از صفر می‌نویسد.

۶. 🔴 **«۳۶۴ ردیف موجود» و «۳۶۴ ردیف در `iran-standard.ts`» دو چیز جدا هستند.** اولی ردیف دیتابیس در سازمان `80727180-…` است (**لمس نمی‌شود**)، دومی داده‌ی مبدأ در کد است (**کارت ۲۰ بخشی‌اش را عوض می‌کند**). تغییر کد روی دیتابیس اثر **ندارد** و نباید داشته باشد. هر کارگری که این دو را یکی بگیرد یا یک `UPDATE` غیرمجاز می‌زند، یا نتیجه می‌گیرد کارتش کار نکرده.

۷. **`findUnique({ where: { id } })` مرز تنانت ندارد.** الگوی گام ۱ `findFirst` با هر سه شرط است. با یک `id` حدس‌زده، `findUnique` سند سازمان دیگر را برمی‌گرداند. کارت ۱۵ بند «مهم ۱».

۸. **«دادهٔ موجود درست است» هیچ چیزی دربارهٔ مسیر نوشتن نمی‌گوید** — درس گران‌ترین باگ همین فاز (`HANDOFF.md`). دو نشست مدیر از `psql` نتیجه گرفتند باگ `JalaliDatePicker` واقعی نیست، چون ردیف‌های **seed** را نگاه می‌کردند که از مسیر دیگری آمده بودند. **ردیفی را چک کن که از همان جریانی آمده که داری بازبینی می‌کنی.**

۹. **`pnpm --filter`/`pnpm exec` داخل کانتینر `node_modules` مشترک هاست را پاک می‌کند** و تنها چیزی که جلویش را گرفته نبودِ TTY است. `chown` روی `/app` هم **نزن** — آن گارد را برمی‌دارد. بند ۱ و ۱-ب «محیط اجرا» `PACK.md`.

۱۰. **`admin@bazaar.aatilis.ir` `isActive = false` است.** برای `OPERATOR` از `op-test@bazaar.local` استفاده کن. `operator@dev.local` **وجود ندارد**.

---

## حمل به گام‌های بعد — تا بین نشست‌ها گم نشود

| ردیف | مقصد | چرا این‌جا ثبت شد |
|---|---|---|
| 🔴 **انتقال چک‌های در گردش ابتدای دوره** | **pack گام ۶ (خزانه و چک) و pack گام ۸ (بستن دوره) — یک بند صریح در هر دو** | در تدبیر این **جدا** از انتقال مانده‌ها منتقل می‌شود، یک گام مستقل در بستن/افتتاح دوره. در مدل **تک‌دیتابیسی** ما (که مانده‌ها را طبیعتاً می‌بیند) این کار به‌راحتی فراموش می‌شود، چون چک در گردش **نه مانده است نه سند بسته**. اگر فراموش شود، اولین دورهٔ دوم هر نصب واقعی چک‌هایش را گم می‌کند. → [`STEP-2-BRIEF.md`](./STEP-2-BRIEF.md) بند «➕» |
| **پیوست فایل روی سند** | گام بعدیِ سند (یا هر گامی که اولین آپلود bazaar را می‌آورد) | بخش ۲-۲ سند پیوست را جزو سند شمرده، ولی bazaar امروز هیچ زنجیرهٔ آپلودی برای این ماژول ندارد (S3/MinIO). ت۲۸ عمداً ستونش را هم نگذاشت تا یک ستون مردهٔ بی‌مصرف نماند — **و این تنها استثنای آگاهانهٔ تلهٔ ۱۰ در این pack است**، چون شکل نهایی پیوست (تک‌فایل؟ جدول جدا؟) هنوز معلوم نیست و ستون غلط بدتر از ستون نبوده است. |
| **سند اختتامیه و افتتاحیهٔ خودکار + برگشت‌پذیری بستن** | گام ۸ | ت۱۰ — «بستن یک تاریخچه است نه یک فلگ». `FiscalYear.status`/`closedAt` امروز هیچ مسیر نوشتنی ندارند و گام ۲ هم نساخت. |
| 🔴 **تبدیل تومان → ریال در مرز `PostingRule`** | **گام ۴ — یک بند صریح** | ت۳۱: دفتر کل **ریال** است ولی `Invoice`/`Payment` و بقیهٔ مدل‌های عملیاتی `Int // تومان`اند و دست‌نخورده ماندند. هر جا گام ۴ یک سند عملیاتی را به `JournalLine` تبدیل می‌کند، **`× ۱۰`** لازم است. اگر فراموش شود، دفتر کل با ضریب ده غلط می‌شود و **هیچ تستی نمی‌گیردش** چون سند متعادل باقی می‌ماند (هر دو طرف یک‌سان غلط‌اند). |
| **`PostingRule` و وصل‌شدن ماژول‌های عملیاتی** | گام ۴ | قاعدهٔ ۴. ستون‌های `sourceModule`/`sourceRefId`/`postingRuleKey` در کارت ۱۲ آماده شدند و گام ۲ فقط `MANUAL` می‌نویسد (ت۲۲). |
| **ارز، نرخ، تسعیر، جمع ارزی فوتر** | گامی که بخش ۲-۱۱ را می‌گیرد | ستون‌ها در کارت ۱۲ آمدند (ت۲۱) ولی هیچ منطقی ندارند و در UI نیستند. |
| **دفتر روزنامه/کل/معین/تفصیلی و تراز ۲/۴/۶ ستونی** | گام گزارش‌ها | ایندکس‌های کارت ۱۲ (`[organizationId, bookSetId, entryDate]` و `[organizationId, bookSetId, accountId]`) دقیقاً برای همین کوئری‌ها گذاشته شدند. §۴-۱: گزارش یک **موجودیت** است نه یک صفحه — `ReportDefinition`، نه ۱۵۰ صفحهٔ دست‌نویس. |
| **کارت Playwright (کارت اول فاز ۲۵)** | فاز ۲۵ | `bazaar/accounting-ledger` در دفتر پختگی **L2 local** است و تنها چیزی که L3 را می‌بندد یک تست پذیرش تکرارپذیر است. تست‌های پذیرش کلیکی این pack (کارت ۱۶/۱۷/۱۸) نامزدهای مستقیم آن کارت‌اند. |

---

## 🔴 وضعیت زندهٔ فیکسچر dev — بعد از موج ۳ عوض شد، بخوانش

**به‌روزرسانی `BZR-M5` ۱۴۰۵/۰۷/۰۸.** سندهای قبلی می‌گویند سازمان لوازم‌التحریر نمونه
(`80727180-0da7-48c8-bcf6-b1e34a90a013`) **۳۶۴ سرفصل** دارد. **الآن ۳۶۵ دارد.** اگر
انتظار ۳۶۴ داشتی و ۳۶۵ دیدی، چیزی خراب نشده — این را بخوان:

| ردیف | شناسه | از کجا آمد | تکلیفش |
|---|---|---|---|
| حساب `99` «گروه تست اکیداً بدهکار» (`STRICT_DEBIT`) | `a1effdd7-25bc-4919-bf2c-c836fbf9addc` | تست پذیرش ردیف ۵ **کارت ۲۰** — اثبات اینکه `STRICT_DEBIT` واقعاً تا دیتابیس می‌رسد | **عمداً مانده.** شاهد زندهٔ ت۱۶ است. |
| مرکز هزینه `100` «اداری» | `287eb3bc` | تست پذیرش **کارت ۱۴** | **عمداً مانده** — کارت ۱۵ و ۱۷ به `costCenterId` واقعی نیاز دارند |
| مرکز هزینه `101` «تولید» | `8d272761` | همان | همان |
| مرکز هزینه `110` «خط ۱» (فرزند «تولید») | `95e7cc3c` | همان — اثبات درخت و گارد حذف والد | همان |

🔴 **۳۶۴ ردیف اصلی دست‌نخورده‌اند** — راستی‌آزمایی مدیر: تنها ردیف با `createdAt` امروز
همان `99` است؛ بقیه مهر ۱۴۰۵/۰۷/۰۴ دارند. پس **شاهد بودن ت۱۲ سر جایش است**، فقط عدد
سرشماری یکی بیشتر شده.

→ **هیچ‌کدام از این چهار ردیف را پاک نکن.** اگر کارتی به «دقیقاً ۳۶۴» نیاز داشت، شرطش را
`WHERE "createdAt" < '2026-09-27'` بگذار، نه `count(*) = 364`.

---

## خرده‌کارهای باز — که فراموش می‌شوند

| کار | مسیر | چرا الان انجام نشد |
|---|---|---|
| کامنت با **نام قدیمی** کدینگ | `apps/bazaar/lib/accounting/account-code.ts` خط ۱۷ — «نسخهٔ «استاندارد ایران» (تدبیر / سازمان حسابرسی)» | ت۱۵ نام را عوض کرد و کارت ۱۹ `types.ts` را بست، ولی این خط **بیرون مالکیت کارت ۱۹ و بیرون مالکیت کارت ۲۰** است. یک **کامنت** است نه منطق، پس چیزی نمی‌شکند — ولی اگر جا بماند نام کنارگذاشته‌شده در کد زنده می‌ماند. → یک کارت `impl-chore` یک‌خطی، هر وقت کارت دیگری به آن فایل خورد. |

---

## آنچه گام ۲ نیست — تا کسی وسوسه نشود

- **`PostingRule`** (گام ۴) · **`BankAccount`/`Cheque`/`ChequeEvent`** (گام ۶) · **بستن دوره و اختتامیه/افتتاحیه** (گام ۸) · **`TaxRate`/`EInvoiceSubmission`** · **`FixedAsset`** · **`ReportDefinition`** و دفاتر و تراز · **`Customer`** (فاز ۸) · **ابزار تبدیل بین دفاتر** (گام ۷) · **CRUD تفصیلی شناور** (گام ۵ — ت۶ گام ۱).
- **هیچ ماژول عملیاتی‌ای (POS، فاکتور، پرداخت، هزینه) در گام ۲ به سند وصل نمی‌شود** — قاعدهٔ ۴.
- **هیچ سند تازه‌ای در `docs/core/` ساخته نمی‌شود.** سیاست §۴-۲ همان‌جا در [`accounting-suite.md`](../../features/accounting-suite.md) می‌ماند (تصمیم سعید ۱۴۰۵/۰۷/۰۷) — فقط به آن ارجاع بده، کپی‌اش نکن.

---

## سؤال باز — ✅ بسته شد

**س۱ — واحد پول دفتر کل: تومان یا ریال؟** ✅ **جواب: ریال.** تصمیم سعید ۱۴۰۵/۰۷/۰۸ →
**ت۳۱** بالا، که جزئیات و پیامدهایش را دارد. این pack دیگر سؤال باز ندارد؛ کارت ۱۲
آمادهٔ واگذاری است.
