# استخراج مدل داده — سازمان هوشمند (`smart-org`)

> **فاز ۰ — فقط برنامه‌ریزی. هیچ کد اپلیکیشنی در این سند پیاده نشده و نباید بشود.**
>
> ورودی‌ها: [`../BRIEF.md`](../BRIEF.md) · مخزن نمونه `~/projects/aatilis_ops` (**فقط خواندن**) ·
> مخزن `~/projects/shaback` (**فقط خواندن**) · اسکیماهای خانگی
> `packages/core/database/prisma/{etebar,mizban,ai-print,bazaar,vakil-yar}/schema.prisma`.
>
> نام `smart-org` نام رمز است. نام تجاری پشت
> [`apps/payroll/config/branding.ts`](../../../apps/payroll/config/branding.ts) ایزوله می‌شود.
>
> همهٔ مسیرهایی که در این سند از `atlas-platform` نام برده شده با
> `./scripts/ops/preflight.sh` راستی‌آزمایی شده‌اند (۲۲ بررسی، ۰ خطا — بخش ۱۰).

---

## ۰. سه تصحیح به فرض‌های کارت — قبل از هر چیز بخوانید

نشست با فرض‌هایی شروع شد که مخزن نمونه آن‌ها را تأیید نمی‌کند. این سه مورد مهم‌ترین
چیزی است که این نشست برمی‌گرداند، چون هر سهٔ آن‌ها روی برنامهٔ فاز ۱ اثر مستقیم دارند.

### ۰-۱ «`داده/لیدها` و `داده/آمار`» — هر دو پوشهٔ **خالی**‌اند

```
$ ls -la ~/projects/aatilis_ops/داده/لیدها   → فقط . و ..
$ ls -la ~/projects/aatilis_ops/داده/آمار    → فقط . و ..
$ ls -la ~/projects/aatilis_ops/یادداشت‌ها/پروپوزال‌ها → فقط . و ..
```

یعنی **هیچ دادهٔ لیدی در نمونه وجود ندارد.** خود مخزن هم این را می‌داند و اعتراف کرده:
`CLAUDE.md` بند «نکات باز» می‌گوید «`اسناد/فروش/اسکریپت-پاسخ.md` و شیت کاری
(لیدها/مشتریان/اعداد روزانه) هنوز ساخته نشده‌اند».

**نتیجه:** برش «سرنخ → پروپوزال → قرارداد» را نمی‌شود از `داده/لیدها` استخراج کرد.
تنها شواهد واقعی دربارهٔ لید در نمونه دو چیزند و هر دو غیرمستقیم‌اند:

1. ردیف اعداد در `تیم/_قالب‌ها/قالب-گزارش-روزانه.md`:
   `[دفتر] تماس خروجی: __ | لید جدید: __ | پیش‌فاکتور: __ | فروش: __ تومان`
   — تنها جایی که لید **شمرده** می‌شود.
2. KPI پروفایل‌ها: `تیم/01-ادمین-کانال/پروفایل.md` →
   «لید واجد شرایط تحویل‌شده به دفتر: ۴۰».

پس در بخش ۵ این سند، موجودیت `Lead` از **پایین‌دست** (پروپوزال/پیش‌فاکتور/قرارداد که
واقعاً وجود دارند) و از این دو شمارنده بازسازی شده، نه از یک فایل لید.

### ۰-۲ «`اسناد/مشتریان/` یک CRM با ۱۲ پروندهٔ مشتری است» — نیست

۱۲ **پوشه** هست، ولی محتوای تقریباً همه‌شان اسکن و عکس و PDF است: کارت ملی، اساسنامه،
پروانه، لوگو، رزومه. در کل این درخت **دقیقاً یک فایل `.md` وجود دارد** و آن هم رکورد
مشتری نیست — `اسناد/مشتریان/شرکت گاز استان خراسان رضوی/تحلیل-حاشیه-سود-طرح-نمایشگاه.md`،
یک **سند تحویلی به مشتری** با front-matter `عنوان/طرف/تاریخ/وضعیت` (بدون `نوع`).
یعنی حتی همان یک مورد هم شاهد `Document` است، نه شاهد رکورد CRM.

فایل `داده/مشتریان.md` هم رکورد مشتری نیست — یک **فهرست مکان‌یابی دارایی** روی هارد
اکسترنال است («مسیر: `/media/saeed/Saeed_s Box/پشتیبان/وردپرس/<نام مشتری>/`»).

رکورد واقعی مشتری در نمونه **یک فایل** است و نوعش هم صریحاً اعلام شده:

`اسناد/بازاریابی/وارش/پرونده-وارش.md` — با front-matter `نوع: پرونده-مشتری`.

این تنها نمونهٔ موجود از این نوع سند است، ولی بسیار غنی است و بخش ۴-۲ شکل موجودیت
`Party` را از همین یک فایل + ستون `طرف` دفتر اسناد + بلاک «خریدار» پیش‌فاکتور
می‌سازد، نه از `اسناد/مشتریان/`.

> این تصحیح عملی هم هست: `اسناد/مشتریان/` الگویی است که در محصول باید **پیوست**
> باشد (`Attachment` با ارجاع به `Party`)، نه رکورد. و `داده/مشتریان.md` الگویی است
> که باید **اشاره‌گر به دارایی بیرونی** باشد (بخش ۴-۷).

### ۰-۳ برای همین محصول از قبل یک سند معماری در نمونه هست — و یک تصمیمش با `smart-org` در تضاد است

`اسناد/استراتژی/داشبورد-عملیات.md` (تاریخ ۱۴۰۵/۰۵/۲۳) سند معماری «داشبورد عملیات
آتیلیس» است: تصمیمات پایه، **قرارداد داده با نمونهٔ front-matter**، پشتهٔ فنی، و ۶ فاز.
حتی محل کد را هم تعیین کرده: «`apps/ops` در مونوریپوی `~/projects/atlas-platform`».

بیشترش مستقیماً به `smart-org` منتقل می‌شود (بخش ۴ این سند بند ۴ آن سند را تقریباً
عیناً برمی‌دارد). ولی **تصمیم ۲‌اش با محصول جدید در تضاد مستقیم است**:

> «**منبع حقیقت: فایل‌های مارک‌داون همین مخزن.** دیتابیس فقط ایندکس خواندنیِ
> بازساختنی است.» … «**قاعدهٔ غیرقابل‌نقض:** داشبورد هرگز داده را فقط در دیتابیس
> نمی‌نویسد.»

این قاعده برای یک ابزار تک‌کاربرهٔ آفلاین روی گیت درست است. ولی `smart-org` یک SaaS
چندمحیطی با **سند n‌طرفه** است: اگر منبع حقیقت یک فایل مارک‌داون در یک مخزن گیت باشد،
«یک فاکتور یک بار ثبت می‌شود نه دو بار» (§۸.۵ بریف) قابل پیاده‌سازی نیست — چون هر طرف
باید روی همان رکورد وضعیت بنویسد.

**پیشنهاد این سند:** منبع حقیقت **دیتابیس** است، و صادرات مارک‌داون/PDF یک **خروجی**
است نه منبع. ولی سه چیزی که آن تصمیم واقعاً می‌خرید باید صریحاً جبران شود:
تاریخچهٔ تغییر بند به بند (→ `DocumentRevision`)، قابلیت ویرایش از موبایل
(→ همان UI، نه اوبسیدین)، و «قفل فناوری ایجاد نمی‌شود» (→ صادرات کامل محیط کاری به
مارک‌داون + PDF، به‌عنوان یک قابلیت درجه‌یک، نه یک دکمهٔ فرعی).
**این تصمیم سعید است، نه من — سؤال باز ش۱.**

---

## ۱. `aatilis_ops` به‌عنوان یک مدل داده

مخزن یک بایگانی فایلی است، ولی **قراردادهای نام‌گذاری و front-matter آن، یک اسکیمای
واقعی‌اند که سال‌ها زیر بار واقعی زنده مانده.** موجودیت‌هایی که درخت فایل ایجاب می‌کند:

### ۱-۱ سند (`Document`) — قوی‌ترین شاهد کل مخزن

**شاهد اصلی:** `اسناد/حقوقی/قراردادها/دفتر-شماره-اسناد.md` — یک جدول با ۲۴ ردیف
سند رسمی واقعی و دقیقاً این ستون‌ها:

| ستون دفتر | یعنی |
|---|---|
| `شماره` | شناسهٔ خوانای یکتا، قالب `YYYYMMNNN` |
| `تاریخ` | تاریخ صدور شمسی |
| `نوع` | نوع سند — مقادیر واقعی: `پیشنهاد` · `قرارداد` · `پیوست` · `نامه` · `پیش‌فاکتور` · `گزارش` · `تسویه‌حساب` |
| `عنوان` | عنوان |
| `طرف` | طرف مقابل (متن آزاد امروز) |
| `فایل` | مسیر فایل |
| `مرتبط با` | **ارجاع به شمارهٔ سند دیگر** |

این جدول، به‌تنهایی، جدول `Document` است. دو نکتهٔ طراحی که فقط از خواندن ردیف‌های
واقعی درمی‌آید:

**الف) ستون «مرتبط با» یک `parentId` ساده نیست — یک گراف است.** در داده‌های واقعی
دو الگوی کاملاً متفاوت دیده می‌شود:

```
زنجیرهٔ مذاکره (هر ویرایش یک سند مستقل با شمارهٔ جدید):
  140506118 → 140506123 → 140506125 → 140506126 → 140506132   (قرارداد مشاوره شریف)

زنجیرهٔ تجاری (نوع‌های متفاوت روی یک معامله):
  140506124 (پیشنهاد) → 140506133 (پیش‌فاکتور) → 140506134 (پیوست گانت)
  140505113 (قرارداد)  → 140505114 (پیوست) و → 140506135 (گزارش پایان مرحله)
```

اولی «جایگزین می‌کند» است، دومی «مشتق می‌شود از». یک ستون `relatedId` هر دو را یکی
می‌کند و بعداً نمی‌شود از هم تفکیکشان کرد → در بخش ۴ با `DocumentLink` و یک
`DocumentLinkKind` مدل شده.

**ب) شمارنده عمداً ریست نمی‌شود، و دلیلش ثبت شده.** هم در دفتر و هم در
`tools/contract-number/README.md`:

> «اگر سه رقم آخر هر ماه از نو شروع شود، دو سند در دو ماه مختلف سه رقم یکسان
> می‌گیرند و اشتباه تایپی در بخش ماه، دو سند را هم‌شماره می‌کند.»

این یک تصمیم عملیاتی با دلیل است، نه سلیقه → `DocumentNumberSequence` در بخش ۴.

**ج) front-matter، شِمای واقعی سند است.** نمونه‌های راستی‌آزمایی‌شده از فایل‌های واقعی:

```yaml
# اسناد/حقوقی/قراردادها/طراحی سایت/نوین صنعت وارش/پیش‌فاکتور — نوین صنعت وارش.md
نوع: پیش‌فاکتور
شماره: 140506133
تاریخ: 1405-06-30
طرف: شرکت اندیشمندان نانو فن‌آور نوین صنعت وارش — دکتر کمال محمدی‌فرد
عنوان: خدمات طراحی، سئو و هویت چاپی نوین صنعت وارش
مبلغ_کل: 62900000
مبلغ_ماهانه: 15000000
مبلغ_سالانه_خدمات_مستمر: 180000000
وضعیت: ارسال‌شده
مرتبط_با: 140506124
```

```yaml
# اسناد/بازاریابی/وارش/پرونده-وارش.md
نوع: پرونده-مشتری
تاریخ: 1405-06-14
طرف: شرکت اندیشمندان نانو فن‌آور نوین صنعت وارش
وضعیت: پیشنهاد-ارسال-شده
سند_مرتبط: 140506124
```

```yaml
# یادداشت‌ها/۴- قالب پروپوزال.md  ← یک «قالب»، نه یک سند
نوع: پروپوزال
مشتری:
تاریخ: {{تاریخ شمسی جاری}}
وضعیت: پیش‌نویس
```

و شِمای پیشنهادی قرارداد در `اسناد/استراتژی/داشبورد-عملیات.md` بند ۴، که **اقساط را
به داخل سند می‌برد**:

```yaml
نوع: قرارداد
شماره: 140505113
مبلغ_کل: 1400000000
وضعیت: در-حال-اجرا
اقساط:
  - {مبلغ: 400000000, سررسید: 1405-05-10, وضعیت: پرداخت-شده}
  - {مبلغ: 400000000, سررسید: 1405-06-25, وضعیت: در-انتظار}
```

**جمع‌بندی الف تا ج:** سند = `{نوع, شماره, تاریخ, عنوان, طرف(ها), وضعیت, بدنهٔ مارک‌داون,
فیلدهای باز, لینک به اسناد دیگر}`. اقساط آن‌قدر تکرار می‌شوند که باید از `Json` بیرون
بیایند و جدول شوند (داشبورد BI فاز ۱ دقیقاً روی همین‌هاست).

### ۱-۲ نقش طرف، به‌ازای نوع سند متغیر است — شاهد مستقیم

بریف (D3) می‌گوید نقش طرف یک مقدار **تایپ‌شده به‌ازای نوع سند** است. مخزن تأییدش می‌کند:

| فایل | نقش طرف اول | نقش طرف دوم |
|---|---|---|
| `…/طراحی سایت/خوراک جاودان/قرارداد …md` مادهٔ ۱ | «طرف اول (**مجری** — از این پس شرکت)» | «طرف دوم (**سفارش‌دهنده** — از این پس کارفرما)» |
| `…/برنامه نویسی/کسر از حقوق/قرارداد_مشارکت_استارتاپی_مدیر_محصول.docx` | شریک/سرمایه‌گذار | مدیر محصول |
| `…/برنامه نویسی/کسر از حقوق/قرارداد_واگذاری_لایسنس_سامانه.docx` | واگذارکننده | گیرندهٔ لایسنس |
| `اسناد/منابع-انسانی/قراردادها/قرارداد نمایندگی.docx` | اعطاکنندهٔ نمایندگی | نماینده |
| `تیم/03-…/قرارداد/نامه پذیرش کارآموز — دانشگاه بیرجند.md` | شرکت | **دانشگاه** (نه مشتری، نه پیمانکار) |

پس یک جفت ثابت «صادرکننده/گیرنده» غلط است. نقش باید از `DocumentType` بیاید.

### ۱-۳ شاهد n‌طرفه بودن (بیش از دو طرف)

ردیف `140506128` دفتر: «نامه پذیرش کارآموز و اعلام تاریخ شروع دوره — فاطمه امتحانی»،
ستون طرف: «دانشگاه بیرجند — مدیریت امور آموزشی»، مرتبط با `140506127` (قرارداد کارآموزی
با خود فاطمه امتحانی). یعنی یک معاملهٔ واحد با **سه** طرف — شرکت، کارآموز، دانشگاه —
که امروز مجبور شده در دو سند دوطرفهٔ مرتبط شکسته شود، چون ابزار سه‌طرفه ندارد.
این دقیقاً همان محدودیتی است که D3 می‌خواهد بردارد.

### ۱-۴ قالب (`Template`) — از قبل یک موجودیت درجه‌یک است

قالب‌ها در نمونه **جدا از نمونه‌ها** نگه‌داری می‌شوند و این تفکیک صریح مستند شده:

- `یادداشت‌ها/README.md`: «۵ فایل قالب باید داخل همین‌جا، در بالاترین سطح `یادداشت‌ها/`
  باشند (نه در یک زیرپوشه)، چون پلاگین ساخت نوت از روی قالب باید آن‌ها را در ریشهٔ
  وُالت پیدا کند» — قالب‌ها: `۱- قالب روزانه.md`، `۲- مرور هفتگی.md`،
  `۳- مرور ماهانه و مالی.md`، `۴- قالب پروپوزال.md`.
- `تیم/_قالب‌ها/` — `برگه-مصاحبه.md` · `چک-لیست-روز-اول.md` · `قالب-برنامه-هفتگی.md` ·
  `قالب-گزارش-روزانه.md` (پیشوند `_` یعنی «این پوشه قالب است، نه نفر»).
- `CLAUDE.md`: «قرارداد نفر جدید را آماده کن → از `تیم/_قالب‌ها/` کپی بگیر و پر کن —
  **قالب را دست‌کاری نکن**».

و قالب پروپوزال حتی جای متغیرها را علامت زده:
«۸۰٪ این قالب ثابته. برای هر مشتری فقط بخش‌های 🔸 را عوض کن.» — یعنی قالب =
`{بدنهٔ ثابت + نقاط متغیر مشخص}`، نه یک فایل خالی.

`اسناد/حقوقی/قراردادها/راهنمای-تولید-قرارداد.md` هم جدول «الگوی هر نوع قرارداد» دارد
که یک سند واقعی را به‌عنوان الگوی نوعش معرفی می‌کند — یعنی الگو به **نوع پروژه** گره
خورده، که همان «رستهٔ شغلی» §۶.۵ است در مقیاس کوچک‌تر.

### ۱-۵ پرسنل و ریتم کاری

`تیم/<کد>/` ساختار ثابت دارد و در `اسناد/راهنمای-مخزن.md` مستند شده:
`پروفایل.md` · `قرارداد/` · `برنامه‌ها/` · `گزارش‌ها/` · `ارزیابی‌ها/`.
کدها عددی و ترتیبی‌اند (`01-ادمین-کانال` … `04-همکار-فنی-پاره‌وقت`) — یعنی
**کد پرسنلی** خودش یک فیلد است، نه نام پوشه.

قالب‌ها فیلدهای دقیق را می‌دهند:

- `قالب-برنامه-هفتگی.md`: «حداکثر ۳ اولویت. هر اولویت باید **عدد هدف + مهلت + خروجی
  مشخص** داشته باشد، وگرنه هنوز فکر نشده» → `Task{targetValue, dueAt, expectedOutput}`.
  این سه فیلد **ابداع من نیستند؛ از قالب واقعی‌اند.**
- `قالب-گزارش-روزانه.md`: `✅ انجام شد` · `📊 اعداد امروز` · `🚧 گیر کردم روی` ·
  `➡️ فردا` → `DailyReport{done[], metrics{}, blocker, tomorrow[]}` و قاعدهٔ مهمش:
  «گزارش خام است — کسی آن را بازنویسی نمی‌کند» → گزارش **غیرقابل ویرایش** است.
- `تیم/01-ادمین-کانال/پروفایل.md`: جدول «KPI ماهانه» با `شاخص | هدف` →
  `KpiTarget{metricKey, period, target}`.

### ۱-۶ پروژه و تعهد

`tools/project-status/README.md` یک تفکیک ثبت‌شده دارد که مستقیماً یک فیلد است:

| گروه | یعنی |
|---|---|
| `قراردادی` | مهلت بیرونی و نقطهٔ پرداخت دارد |
| `محصول` | روی نقشهٔ راه خودمان، بدون مهلت بیرونی |
| `زیرساخت` | مشترک، به‌تنهایی تحویل‌شدنی نیست |

و هشدار صریح: «**تعداد تسک باز فوریت نمی‌سازد.**» → `Project.commitmentKind` و
مرتب‌سازی پیش‌فرض بر اساس آن، نه بر حجم. خروجی‌اش
`اسناد/استراتژی/وضعیت-پروژه‌ها.md` است که ستون «قرارداد / مهلت» دارد و پروژه را به
شمارهٔ سند وصل می‌کند (`وکیل یار → قرارداد ۱۴۰۵۰۵۱۱۳`) → `Project.contractDocumentId`.

### ۱-۷ موجودیت‌هایی که `tools/` ایجاب می‌کند و در کارت نیامده بودند

| ابزار | موجودیتی که ایجاب می‌کند |
|---|---|
| `contract-number` | `DocumentNumberSequence` — شمارندهٔ سراسری بدون ریست، به‌ازای سازمان صادرکننده |
| `payroll` | «دوره‌های حقوقی متفاوت در طول قرارداد (حقوق پایه، دورهٔ آموزشی، افزایش حقوق)» → `CompensationPeriod` جدا از `EmploymentContract`. این را `apps/payroll` نمی‌پوشاند؛ آن‌جا فیش است نه دورهٔ حقوقی |
| `project-status` | `Project` + `commitmentKind` + منبع پیشرفت بیرونی (`ROADMAP.md`/`TASKS.md` یک مسیر فایل است، نه داده) |
| `md2pdf` | `DocumentRenderTemplate` — دو قالب `contract` (امضای دو طرف پای هر صفحه) و `sales`. قالب رندر **جدا** از قالب محتواست |
| `backup-sync` | `ExternalAssetRef` — الگوی «سند در گیت، رسانهٔ سنگین بیرون، با یک فایل مرجع کوچک» (`CLAUDE.md` §قاعده مسیریابی) |
| `svg2print` · `print-check` · `logo-vectorize` | `PrintArtifact` با **معیار پذیرش ماشینی** («کد خروج غیرصفر می‌دهد… هیچ فایلی بدون پاس‌شدن از این ابزار به چاپخانه نمی‌رود») |

### ۱-۸ دو قاعدهٔ محرمانگی که مدل داده را می‌سازند، نه UI را

`CLAUDE.md` §محرمانگی: «پوشهٔ `تیم/` شامل کد ملی، شماره حساب، مبالغ قرارداد و اطلاعات
سفته پرسنل است. پوشهٔ `اسناد/مشتریان/` هم مشابه است». و: «هیچ‌وقت محتوای
`تیم/*/قرارداد/` یا `اسناد/مشتریان/` را در خروجی‌های عمومی یا اسناد بازاریابی نقل نکن».

یعنی **طبقه‌بندی حساسیت یک ویژگی رکورد است، نه یک نقش.** → `Document.sensitivity` و
`Attachment.sensitivity` در بخش ۴، و `AccessLog` که دیدنِ رکورد حساس را هم ثبت کند
(نه فقط ورود) — که با «تیم ما به‌نیابت از مشتری وارد می‌شود» در §۸ بریف یکی است.

---

## ۲. مدل چندمحیطی `shaback` — آن‌طور که واقعاً هست

> **تصحیح مسیر:** `apps/shaback` در `atlas-platform` **وجود ندارد**. مخزن واقعی
> `~/projects/shaback` است (backend فست‌API پایتون + `frontend/` مستقل).
> مهاجرتش هم **متوقف است** — پس این بخش، شبک را فقط به‌عنوان **مرجع مدل** می‌خواند
> (خواستهٔ صریح کارت)، نه به‌عنوان کار در راه. بخش ۹ می‌گوید `smart-org` در عوض چه
> چیزی را باید در `packages/core` بسازد تا شبک بعداً برش دارد.

### ۲-۱ جدول‌ها (`backend/app/models/`)

| فایل | جدول | فیلدهای کلیدی |
|---|---|---|
| `models/workspace.py` | `workspaces` | `id` (uuid رشته‌ای) · `name` · `slug` **یکتا و ایندکس‌شده** · `type` (`PERSONAL`/`TEAM`/`ORGANIZATION`) · `description` · `logo_url` · `owner_id` → `users.id` · `subscription_plan_id` · `created_at`/`updated_at` |
| همان | `workspace_members` | `workspace_id` · `user_id` · `role` (`OWNER`/`ADMIN`/`MEMBER`) · `permissions` **JSONB** · `joined_at` · `UniqueConstraint(workspace_id, user_id)` |
| همان | `teams` | `workspace_id` · `name` — تیم **داخل** محیط کاری |
| همان | `team_members` | `team_id` · **`workspace_member_id`** (نه `user_id`) — یعنی عضویت تیم روی عضویت محیط کاری سوار است، نه روی کاربر |
| `models/user.py` | `users` | هویت **سراسری**: `phone` یکتا · `email` یکتا · `password_hash` nullable · `is_admin` · `onboarding_completed_at` · بدون هیچ `workspace_id` |
| همان | `user_identities` | `provider` + `provider_user_id` یکتا — چند روش ورود به یک هویت |
| `models/role.py` | `roles` · `permissions` · `user_roles` · `role_permissions` | نقش‌های **سراسری سیستم** (مدیر پلتفرم)، کاملاً جدا از نقش داخل محیط کاری |
| `models/auth_audit.py` | `login_audit_logs` | `user_id` · `phone` · `auth_method` · `ip_address` · `user_agent` · `success` · `failure_reason` |
| همان | `user_sessions` | `jti` یکتا · `auth_method` · `expires_at` · `revoked_at` · `revoked_reason` |

### ۲-۲ شکل واقعی مدل — چهار نکته‌ای که باید برداشت

1. **هویت سراسری، عضویت per-workspace.** `users` هیچ ارجاعی به محیط کاری ندارد؛
   تنها پل، `workspace_members` است با قید یکتای `(workspace_id, user_id)`. دقیقاً
   همان چیزی که §۸ بریف می‌خواهد («یک حسابدار لازم نیست در هر محیط از نو تعریف شود»).
2. **دو لایهٔ نقش، کاملاً مستقل.** نقش سیستمی در `roles`/`user_roles` (مدیر پلتفرم)،
   نقش درون‌محیطی در `workspace_members.role`. قاطی نشده‌اند.
3. **`permissions` یک JSONB روی عضویت است** — یعنی «نقش + استثناهای موردی». اطلس
   همین را با جدول انجام می‌دهد: `vakil-yar` → `PermissionGrant{membershipId, capability}`.
   **برای `smart-org` شکل `vakil-yar` بهتر است**: ۱۲ واحد × چند قابلیت، در JSONB
   نه ایندکس می‌شود نه قابل گزارش‌گیری است.
4. **مالکیت جدا از نقش است.** هم `workspaces.owner_id` هست، هم `role=OWNER`. این
   افزونگی در شبک بی‌ضرر است ولی برای `smart-org` که «راهبری قابل انتقال» دارد
   خطرناک است — در بخش ۴ فقط یک منبع حقیقت گذاشته‌ام (`Membership.role = OWNER`)،
   و «مالک» یک کوئری است نه یک ستون.

### ۲-۳ تعویض محیط کاری — چطور کار می‌کند

`frontend/store/workspaceStore.ts` (zustand):

- `GET /api/v1/workspaces/` فهرست محیط‌های کاربر را می‌آورد.
- `activeWorkspaceId` در **`localStorage`** با کلید `active_workspace_id` می‌ماند.
- `resolveActiveWorkspaceId()` ترتیب انتخاب دارد: ذخیره‌شده (اگر هنوز معتبر باشد)
  ← محیطی که کاربر مالکش است ← اولین محیط.
- `frontend/hooks/use-workspace-capabilities.ts` قابلیت را از **نوع** محیط مشتق
  می‌کند: `hasMembers = type ∈ {team, organization}` · `hasTeams = type === 'organization'`
  · `isSubscriptionExpired`.
- `frontend/components/workspace/workspace-access-guard.tsx` گارد مسیر است.
- `frontend/config/menu.config.tsx` منوی «محیط کاری» را می‌سازد
  (`/workspace/all`, `/create`, `/members`, `/teams`, `/billing`, `/wallet`).

**واژه** — در `frontend/i18n/messages/fa.json`:
`"current": "محیط کاری فعلی"` · `"switcher": "تغییر محیط کاری"` ·
`"create": "ایجاد محیط کاری جدید"` · `"noActiveWorkspace": "لطفاً یک محیط کاری فعال انتخاب کنید."`

> ⚠️ **ناسازگاری واقعی که باید موقع انتقال به core حل شود:** در همان
> `workspaceStore.ts` پیام خطا `'خطا در دریافت فضاهای کاری'` است — «فضای کاری»، نه
> «محیط کاری». یعنی واژه در خود شبک هم صددرصد یکدست نیست. `@atlas/tenant` باید
> **همهٔ** رشته‌ها را از i18n بگیرد و هیچ رشتهٔ فارسی هاردکد نداشته باشد.

### ۲-۴ سه چیزی که شبک **ندارد** و `smart-org` لازم دارد

| ندارد | چرا لازم است |
|---|---|
| لاگ دسترسی در سطح **منبع** | `login_audit_logs` فقط ورود را ثبت می‌کند. §۸ بریف می‌خواهد بداند تیم ما به‌نیابت از مشتری **چه دید** |
| مفهوم «به‌نیابت از» (impersonation) | همان بند |
| نقش per-**واحد** | ۳ نقش تخت (`OWNER/ADMIN/MEMBER`) برای ۱۲ واحد §۴ کافی نیست |

---

## ۳. قواعد خانگی اسکیما (از هدف ۳)

راستی‌آزمایی‌شده روی `packages/core/database/prisma/*/schema.prisma`:

| موضوع | وضع موجود | انتخاب برای `smart-org` |
|---|---|---|
| `generator`/`datasource` | همه دارند؛ `datasource` **عمداً بدون `url`** (Prisma 7 — آدرس در `prisma.config.<app>.ts`). `bazaar` حتی کامنتش را دارد | همان، با کامنت |
| خروجی کلاینت | `output = "../../../../../node_modules/@prisma/<app>-client"` — پنج سطح بالا | همان |
| نوع id | ناهمگون: `cuid()` در `vakil-yar`(۲۷)، `mizban`(۱۹)، `aatilis`(۱۷)، `ai-print`(۱۰)، `payroll`(۱۰) · `uuid()` در `bazaar`(۳۶)، `etebar`(۲۷) | **`cuid()`** — چون `vakil-yar` تازه‌ترین اپ سبز‌میدانیِ Next است و `String @id @default(cuid())` همان‌جاست |
| زمان | `createdAt DateTime @default(now())` · `updatedAt DateTime @updatedAt` | همان |
| enum | `SCREAMING_SNAKE`، با **کامنت فارسی روی مقدار** — `etebar` (`OLD_HIRE // استخراج قدیم`)، `mizban`، `vakil-yar` | همان — برای دامنهٔ فارسی حیاتی است |
| soft-delete | عملاً **نیست** (`deletedAt` فقط ۱ مورد در `etebar`، ۲ در `payroll`). به‌جایش `isActive`/`active`/`archivedAt` | `isActive`. **استثنا:** `Document` هرگز حذف نمی‌شود → `status = CANCELLED` |
| چندمستأجری | `bazaar` → `organizationId` روی هر جدول + `@@index([organizationId])` + `@@unique([organizationId, …])`. `vakil-yar` → `Tenant` + `Membership` + `PermissionGrant` | **هر دو**: الگوی `vakil-yar` برای هویت/نقش، الگوی `bazaar` برای ایندکس‌گذاری — **به‌جز `Document` که عمداً `workspaceId` ندارد** (بخش ۴) |
| نقش | `bazaar`: «مقادیر باید زیرمجموعهٔ `AtlasRole` در `packages/core/auth/lib/types.ts` بمانند» (راستی‌آزمایی شد: `AtlasRole` آن‌جا export شده) | `PlatformRole` زیرمجموعهٔ `AtlasRole`؛ نقش درون‌محیطی جداگانه |
| قابلیت | `vakil-yar`: `PermissionGrant.capability` عمداً `String` است «تا افزودن قابلیت جدید نیازی به migration نداشته باشد» | همان، عیناً |
| پول | `bazaar` → `Int` با کامنت `// تومان`. `etebar` → `Decimal @db.Decimal(15,0)` | **`BigInt`** — مبالغ واقعی نمونه تا `۱٬۴۰۰٬۰۰۰٬۰۰۰` تومان (قرارداد وکیل یار) و سقف جمع سالانه از `Int` رد می‌شود |
| تاریخ شمسی | `@atlas/persian-date` موجود است | ذخیره `DateTime` UTC، نمایش شمسی. **استثنا:** `DocumentNumber` شمسی است چون شماره است نه تاریخ |
| نام‌گذاری جدول | اغلب بدون `@@map` (پاسکال‌کیس Prisma). `aatilis` `@@map("activity_logs")` دارد | بدون `@@map` — اکثریت |
| پایگاه داده | `docker/postgres/init-databases.sh` هشت پایگاه می‌سازد | افزودن `smart_org_db` به همان اسکریپت |
| پورت dev | گرفته: compose ۳۰۰۲–۳۰۰۹ و ۳۰۱۱ · `next dev -p` ۳۰۱۰ (`vakil-yar`) · prod ۳۰۱۲–۳۰۱۴، ۳۰۱۶–۳۰۱۸، ۳۰۲۰ · **۳۰۱۵ رزرو مهاجرت شبک** | **۳۰۱۹** — با preflight آزاد تأیید شد. موافقم با پیشنهاد هماهنگ‌کننده |

---

## ۴. اسکیمای هسته (لایهٔ ۰ بریف §۳)

> آمادهٔ کپی. بلاک‌های `generator` و `datasource` عمداً داخلش هستند
> (`NEW_APP.md` §۲: نبودنشان یک نشست را قفل کرد).
>
> **این هستهٔ لایهٔ ۰ است، نه کل فاز ۱.** ماژول‌های واحدها (لایهٔ ۱) اسکیمای خودشان را
> دارند و به همین هسته وصل می‌شوند.

### ۴-۱ سه تصمیم ساختاری که باید قبل از خواندن اسکیما بدانید

**تصمیم ۱ — `Document` ستون `workspaceId` ندارد.** رؤیت‌پذیری از مجموعهٔ طرف‌ها
(`DocumentParty`) مشتق می‌شود. این مستقیماً D3 است و اگر نقض شود، §۸.۵ بعداً یک
مهاجرت گران می‌شود.

**تصمیم ۲ — `Party` و `Workspace` دو چیزند، و `Party.linkedWorkspaceId` پل میانشان.**
این تک‌ستون، «ارتقای پروندهٔ مشتری به محیط کاری» §۸.۵ را به یک `UPDATE` تبدیل می‌کند
به‌جای یک مهاجرت داده: تاریخچه چون به `Party` وصل بوده، خودبه‌خود می‌آید.

**تصمیم ۳ — راهبری یک ستون **و** یک تاریخچه است.** `Document.stewardWorkspaceId`
وضع فعلی است؛ `StewardshipTransfer` این را ثبت می‌کند که انتقال با درخواست و تأیید
بوده یا با تصمیم یک صورتجلسه (`basisDocumentId`) — که خواستهٔ صریح سعید در D3 است.

### ۴-۲ اسکیما

```prisma
// packages/core/database/prisma/smart-org/schema.prisma

generator client {
  provider = "prisma-client-js"
  output   = "../../../../../node_modules/@prisma/smart-org-client"
}

// Prisma 7: عمداً بدون url — آدرس در prisma.config.smart-org.ts است
datasource db {
  provider = "postgresql"
}

// ─────────────────────────────────────────────────────────
// ۱) هویت سراسری، محیط کاری، عضویت و نقش
//    مدل مرجع: ~/projects/shaback backend/app/models/{user,workspace}.py
//    شکل Prisma مرجع: prisma/vakil-yar/schema.prisma (Tenant/Membership/PermissionGrant)
// ─────────────────────────────────────────────────────────

// مقادیر باید زیرمجموعهٔ AtlasRole در packages/core/auth/lib/types.ts بمانند
enum PlatformRole {
  SUPER_ADMIN // فقط seed اولیه
  ADMIN       // مدیر سامانه
  SUPPORT     // اپراتور ما — دسترسی به‌نیابت، همیشه لاگ می‌شود
}

enum WorkspaceKind {
  PERSONAL      // کارگاه شخصی — «کارگاه دونفره» §۱ بریف
  ORGANIZATION  // سازمان
}

enum WorkspaceRole {
  OWNER    // مالک — دقیقاً یک نفر؛ «مالک» یک کوئری است، نه ستونی روی Workspace
  ADMIN    // مدیر محیط کاری
  MANAGER  // مدیر واحد — دامنه‌اش از MembershipUnit می‌آید
  MEMBER   // کارمند
  VIEWER   // فقط خواندن — حسابرس بیرونی
}

// واحدهای سازمان — §۴ بریف. مقدارها 🟡 و منتظر تأیید سعیدند (جدول §۴ هنوز تأیید نشده).
enum OrgUnit {
  MANAGEMENT   // مدیریت و استراتژی
  MARKETING    // بازاریابی
  SALES        // فروش
  LEGAL        // حقوقی
  FINANCE      // مالی
  HR           // منابع انسانی
  CUSTOMER     // مشتریان و پشتیبانی
  CONTENT      // محتوا و شبکه اجتماعی
  TECH         // فنی و عملیات
  PROCUREMENT  // خرید و تأمین
  INVENTORY    // انبار و موجودی
  PRODUCTION   // تولید — فاز ۱ فقط اتصال ERP
}

model User {
  id           String    @id @default(cuid())
  mobile       String    @unique
  fullName     String
  email        String?   @unique
  nationalCode String?
  passwordHash String?   // ورود پیش‌فرض OTP است؛ رمز fallback
  isActive     Boolean   @default(true)
  lastLoginAt  DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  memberships    Membership[]
  platformAdmin  PlatformAdmin?
  notifications  Notification[]
  accessLogs     AccessLog[]
}

model PlatformAdmin {
  id              String       @id @default(cuid())
  userId          String       @unique
  role            PlatformRole
  grantedByUserId String?
  createdAt       DateTime     @default(now())

  user User @relation(fields: [userId], references: [id])
}

model OTP {
  id        String   @id @default(cuid())
  mobile    String
  code      String
  isUsed    Boolean  @default(false)
  attempts  Int      @default(0)
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@index([mobile])
}

/// «محیط کاری» — واژهٔ کاربرپسند تثبیت‌شده (شبک: fa.json کلید workspace.*).
/// مرز داده برای هر چیزی جز Document است.
model Workspace {
  id            String        @id @default(cuid())
  name          String
  slug          String        @unique
  kind          WorkspaceKind @default(ORGANIZATION)
  logoUrl       String?
  // رستهٔ شغلی — تعیین می‌کند کدام بستهٔ قالب مرکزی روی این محیط اعمال شده (§۶.۵)
  businessCategoryId String?
  // D4 — انتساب فروش به شریک. فقط مدل، بدون UI در فاز ۱.
  partnerId        String?
  partnerAttributedAt DateTime?
  partnerNote         String?
  // D8 — on-premise از فاز ۱. یک استقرار on-prem معمولاً یک محیط کاری دارد
  // ولی همان کد است؛ این فقط برای گزارش و لایسنس است.
  deploymentKind DeploymentKind @default(SAAS)
  isActive      Boolean       @default(true)
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  businessCategory BusinessCategory? @relation(fields: [businessCategoryId], references: [id])
  partner          Partner?          @relation(fields: [partnerId], references: [id])

  memberships      Membership[]
  parties          Party[]           @relation("PartyOwner")
  linkedFromParty  Party[]           @relation("PartyLinkedWorkspace")
  documentParties  DocumentParty[]
  stewardedDocs    Document[]        @relation("DocumentSteward")
  createdDocs      Document[]        @relation("DocumentCreator")
  numberSequences  DocumentNumberSequence[]
  tasks            Task[]
  templateOverrides WorkspaceTemplateOverride[]
  aiUsageLinks     WorkspaceAiTenantLink[]
  accessLogs       AccessLog[]

  @@index([partnerId])
  @@index([businessCategoryId])
}

enum DeploymentKind {
  SAAS
  ON_PREMISE
}

model Membership {
  id          String        @id @default(cuid())
  userId      String
  workspaceId String
  role        WorkspaceRole @default(MEMBER)
  // کد پرسنلی — الگوی تیم/01..04 در aatilis_ops؛ یکتا در هر محیط کاری
  staffCode   String?
  jobTitle    String?
  isActive    Boolean       @default(true)
  joinedAt    DateTime      @default(now())

  user      User      @relation(fields: [userId], references: [id])
  workspace Workspace @relation(fields: [workspaceId], references: [id])

  units            MembershipUnit[]
  permissionGrants PermissionGrant[]
  authoredDocs     DocumentRevision[]
  ownedTasks       Task[]           @relation("TaskAssignee")
  createdTasks     Task[]           @relation("TaskCreator")
  opinions         DocumentOpinion[]
  editRequests     DocumentEditRequest[]

  @@unique([userId, workspaceId])
  @@unique([workspaceId, staffCode])
  @@index([workspaceId, role])
}

/// نقش per-واحد — چیزی که shaback ندارد (۳ نقش تخت) و ۱۲ واحد §۴ لازمش دارد.
model MembershipUnit {
  id           String  @id @default(cuid())
  membershipId String
  unit         OrgUnit
  isLead       Boolean @default(false) // مسئول واحد

  membership Membership @relation(fields: [membershipId], references: [id], onDelete: Cascade)

  @@unique([membershipId, unit])
  @@index([unit])
}

/// عمداً String است تا افزودن قابلیت نیازی به migration نداشته باشد —
/// عیناً الگوی prisma/vakil-yar/schema.prisma:207. فهرست مجاز در lib/auth/capabilities.ts.
model PermissionGrant {
  id           String   @id @default(cuid())
  membershipId String
  capability   String
  createdAt    DateTime @default(now())

  membership Membership @relation(fields: [membershipId], references: [id], onDelete: Cascade)

  @@unique([membershipId, capability])
}

// ─────────────────────────────────────────────────────────
// ۲) طرف — پروندهٔ CRM، و پلِ «ارتقا به محیط کاری» (§۸.۵)
//    شاهد: اسناد/بازاریابی/وارش/پرونده-وارش.md (نوع: پرونده-مشتری)
// ─────────────────────────────────────────────────────────

enum PartyKind {
  LEGAL_ENTITY   // شخص حقوقی
  NATURAL_PERSON // شخص حقیقی
  GOVERNMENT     // نهاد دولتی/عمومی — «شرکت گاز»، «دانشگاه بیرجند»
}

model Party {
  id               String    @id @default(cuid())
  /// محیط کاری‌ای که این پرونده را در دفتر خودش دارد. پروندهٔ CRM همیشه مالک دارد.
  ownerWorkspaceId String
  /// ← کلید §۸.۵. تا وقتی NULL است، این طرف پلهٔ ۲ یا ۳ است. لحظه‌ای که خودش
  /// محیط کاری می‌شود این پر می‌شود و **تمام تاریخچهٔ اسناد با خودش می‌آید**،
  /// چون DocumentParty به Party وصل بوده نه به Workspace.
  linkedWorkspaceId String?
  kind             PartyKind
  displayName      String
  legalName        String?   // «شرکت اندیشمندان نانو فن‌آور نوین صنعت وارش»
  registrationNo   String?   // شماره ثبت — ۸۳۴۹۲
  nationalId       String?   // شناسه ملی / کد ملی
  economicCode     String?   // کد اقتصادی — از بلاک «خریدار» پیش‌فاکتور
  address          String?
  postalCode       String?
  website          String?
  phone            String?
  email            String?
  /// کانال ارتباطی اصلی — در پروندهٔ وارش «گروه بله». قاعدهٔ CLAUDE.md:
  /// ایتا/بله/روبیکا به‌جای تلگرام/واتساپ/اینستاگرام.
  primaryChannel   String?
  primaryContactName  String?
  primaryContactPhone String?
  sensitivity      Sensitivity @default(CONFIDENTIAL)
  isActive         Boolean   @default(true)
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  ownerWorkspace   Workspace  @relation("PartyOwner", fields: [ownerWorkspaceId], references: [id])
  linkedWorkspace  Workspace? @relation("PartyLinkedWorkspace", fields: [linkedWorkspaceId], references: [id])

  documentParties DocumentParty[]
  leads           Lead[]
  attachments     Attachment[]
  dossierNotes    PartyNote[]

  @@index([ownerWorkspaceId])
  @@index([linkedWorkspaceId])
  @@unique([ownerWorkspaceId, nationalId])
}

/// «پروندهٔ داخلی — به مشتری داده نمی‌شود» (جملهٔ اول پرونده-وارش.md).
/// عمداً جدا از Document: این هرگز طرف دومی ندارد و هرگز به بیرون نمی‌رود.
model PartyNote {
  id        String      @id @default(cuid())
  partyId   String
  section   String      // شناسنامه · تحلیل فنی · ریسک‌ها · کارهای باز
  body      String      // مارک‌داون
  sensitivity Sensitivity @default(INTERNAL)
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt

  party Party @relation(fields: [partyId], references: [id], onDelete: Cascade)

  @@index([partyId])
}

enum Sensitivity {
  PUBLIC        // قابل نقل در اسناد بازاریابی
  INTERNAL      // داخل محیط کاری
  CONFIDENTIAL  // کد ملی، شماره حساب، مبلغ قرارداد — CLAUDE.md §محرمانگی
}

// ─────────────────────────────────────────────────────────
// ۳) سند n‌طرفهٔ راهبری‌شده — قلب محصول (D3 + §۸.۵)
// ─────────────────────────────────────────────────────────

/// نوع سند **مرکزی** است، نه per-workspace (§۶.۵: «همهٔ قالب‌ها مرکزی‌اند»).
/// مقادیر واقعی از دفتر-شماره-اسناد.md: پیشنهاد · قرارداد · پیوست · نامه ·
/// پیش‌فاکتور · گزارش · تسویه‌حساب — به‌علاوهٔ صورتجلسه (لازمِ انتقال راهبری).
model DocumentType {
  id        String  @id @default(cuid())
  key       String  @unique   // PROPOSAL · CONTRACT · ADDENDUM · LETTER · PRE_INVOICE · REPORT · SETTLEMENT · MINUTES · INVOICE · PARTY_DOSSIER
  nameFa    String            // پیشنهاد · قرارداد · پیوست · …
  unit      OrgUnit
  /// نقش‌های مجاز طرف‌ها در این نوع سند — D3: نقش تایپ‌شدهٔ per-type.
  /// [{ key:"CLIENT", nameFa:"کارفرما", min:1, max:1, mustApprove:true }, …]
  partyRoles Json
  /// قالب رندر PDF — دو مقدار واقعی tools/md2pdf: "contract" | "sales"
  renderTemplate String @default("sales")
  /// آیا سند شماره‌ی رسمی می‌گیرد. CLAUDE.md §۲: «هیچ سند امضاداری بدون شماره بیرون نمی‌رود»
  requiresNumber Boolean @default(true)
  isActive  Boolean @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  documents Document[]
  templates Template[]

  @@index([unit])
}

enum DocumentStatus {
  DRAFT        // پیش‌نویس
  IN_REVIEW    // در جریان — دست کم یک طرف دعوت شده
  FINALIZED    // نهایی — همهٔ طرف‌های پلهٔ ۱ APPROVED
  CANCELLED    // باطل — سند هرگز حذف نمی‌شود
  SUPERSEDED   // با یک سند جدیدتر جایگزین شده (DocumentLink SUPERSEDES)
}

model Document {
  id             String         @id @default(cuid())
  documentTypeId String
  /// ⚠️ عمداً هیچ ستون workspaceId ندارد (D3). رؤیت‌پذیری از DocumentParty می‌آید.
  /// این دو فقط «چه کسی ساخت» و «چه کسی الان راهبر است»‌اند، نه مالکیت داده.
  createdByWorkspaceId String
  stewardWorkspaceId   String
  /// شمارهٔ رسمی YYYYMMNNN — از DocumentNumberSequence. NULL تا وقتی پیش‌نویس است.
  number         String?
  title          String
  status         DocumentStatus @default(DRAFT)
  issuedOn       DateTime?      // «تاریخ» front-matter
  validUntil     DateTime?      // «اعتبار: ۱۵ روز از تاریخ صدور» — پیش‌فاکتور وارش
  /// بدنهٔ مارک‌داون نسخهٔ جاری. تاریخچه در DocumentRevision.
  body           String
  /// front-matter باز — کلیدهایی که هنوز ستون نشده‌اند.
  /// §۶.۵: «به‌مرور چیزهایی که هاردکدند متغیر می‌شوند» ⇒ این Json در جهت
  /// عکس حرکت می‌کند: فیلدی که تکرار شد، ستون یا جدول می‌شود.
  fields         Json           @default("{}")
  /// مبالغ — BigInt چون قرارداد ۱٬۴۰۰٬۰۰۰٬۰۰۰ تومانی در نمونه هست. واحد: ریال.
  totalAmount    BigInt?
  currency       String         @default("IRR")
  sensitivity    Sensitivity    @default(CONFIDENTIAL)
  /// «فهرست جای‌های خالی» — CLAUDE.md §۷: «عدد از خودت نساز… فهرستشان را بیاور
  /// تا قبل از امضا تکلیفشان روشن شود». قابلیت محصول است، نه یادداشت.
  openBlanks     Json           @default("[]")
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt
  finalizedAt    DateTime?

  documentType       DocumentType @relation(fields: [documentTypeId], references: [id])
  createdByWorkspace Workspace    @relation("DocumentCreator", fields: [createdByWorkspaceId], references: [id])
  stewardWorkspace   Workspace    @relation("DocumentSteward", fields: [stewardWorkspaceId], references: [id])

  parties       DocumentParty[]
  revisions     DocumentRevision[]
  editRequests  DocumentEditRequest[]
  opinions      DocumentOpinion[]
  transfers     StewardshipTransfer[]
  installments  Installment[]
  lineItems     DocumentLineItem[]
  attachments   Attachment[]
  linksFrom     DocumentLink[]  @relation("LinkFrom")
  linksTo       DocumentLink[]  @relation("LinkTo")
  tasks         Task[]
  basisForTransfers StewardshipTransfer[] @relation("TransferBasis")
  leadConverted Lead[]

  @@unique([createdByWorkspaceId, number])
  @@index([stewardWorkspaceId, status])
  @@index([documentTypeId, status])
  @@index([issuedOn])
}

/// پلهٔ طرف مقابل — §۸.۵ بریف، سه پله. مستقیماً یک ستون است، نه یک استنتاج.
enum PartyTier {
  PLATFORM          // پلهٔ ۱ — طرف، محیط کاری ما است
  EXTERNAL_SYSTEM   // پلهٔ ۲ — سیستم خودش را دارد؛ سند به آن ارسال می‌شود
  EXTERNAL_MINIMAL  // پلهٔ ۳ — اتصالی نمی‌خواهد؛ ما واسط حداقلی‌ایم
}

/// D3: هر طرف تنها approve/reject ندارد — می‌تواند ویرایش بخواهد یا نظر بدهد.
enum PartyDocumentState {
  PENDING            // دعوت شده، هنوز ندیده
  VIEWED             // دیده
  EDIT_REQUESTED     // درخواست ویرایش — DocumentEditRequest باز دارد
  OPINION_REGISTERED // اعلام نظر — بدون بلوکه کردن
  APPROVED           // تأیید
  REJECTED           // رد
  NOT_APPLICABLE     // پلهٔ ۳ — تأییدش در سامانه معنا ندارد
}

/// طرف‌های یک سند. n تا، نه دو تا.
/// دقیقاً یکی از workspaceId یا partyId پر است (قید در لایهٔ اپ + CHECK در migration).
model DocumentParty {
  id          String   @id @default(cuid())
  documentId  String
  workspaceId String?  // پلهٔ ۱
  partyId     String?  // پلهٔ ۲ و ۳ — و پلهٔ ۱ـهایی که هنوز ارتقا نیافته‌اند
  /// نقش در **این** سند. مقدار باید یکی از کلیدهای DocumentType.partyRoles باشد.
  /// کارفرما · مجری · سرمایه‌گذار · فروشنده · خریدار · دانشگاه · …
  roleKey     String
  tier        PartyTier
  state       PartyDocumentState @default(PENDING)
  /// آیا تأیید این طرف برای FINALIZED شدن لازم است. D3: «تأیید همهٔ طرف‌هایی که
  /// محیط کاری دارند» ⇒ پیش‌فرض true وقتی tier=PLATFORM.
  approvalRequired Boolean @default(false)
  /// کانال ارسال برای پلهٔ ۲ و ۳ — webhook | email | bale | eitaa | manual
  deliveryChannel  String?
  deliveredAt      DateTime?
  respondedAt      DateTime?
  invitedAt        DateTime @default(now())

  document  Document   @relation(fields: [documentId], references: [id], onDelete: Cascade)
  workspace Workspace? @relation(fields: [workspaceId], references: [id])
  party     Party?     @relation(fields: [partyId], references: [id])

  @@index([documentId])
  @@index([workspaceId, state])
  @@index([partyId])
}

/// «درخواست ویرایش» — D3. یک درخواست باز، سند را در IN_REVIEW نگه می‌دارد.
model DocumentEditRequest {
  id              String   @id @default(cuid())
  documentId      String
  documentPartyId String
  requestedByMembershipId String?
  /// لنگر در متن — شمارهٔ ماده/بند. مثال واقعی: «متن پیشنهادی مادهٔ ۱۴ و مادهٔ ۶
  /// جهت ویرایش ۴» (سند ۱۴۰۵۰۶۱۳۲)
  anchor          String?
  currentText     String?
  proposedText    String?
  rationale       String?
  status          EditRequestStatus @default(OPEN)
  resolvedInRevisionId String?
  createdAt       DateTime @default(now())
  resolvedAt      DateTime?

  document   Document    @relation(fields: [documentId], references: [id], onDelete: Cascade)
  requestedBy Membership? @relation(fields: [requestedByMembershipId], references: [id])

  @@index([documentId, status])
}

enum EditRequestStatus {
  OPEN
  ACCEPTED
  REJECTED
  WITHDRAWN
}

/// «اعلام نظر» — D3. عمداً جدا از EditRequest: نظر، سند را بلوکه نمی‌کند.
model DocumentOpinion {
  id              String   @id @default(cuid())
  documentId      String
  documentPartyId String
  authorMembershipId String?
  body            String
  /// موافق | مخالف | مشروط | صرفاً اطلاع
  stance          String   @default("NOTE")
  createdAt       DateTime @default(now())

  document Document    @relation(fields: [documentId], references: [id], onDelete: Cascade)
  author   Membership? @relation(fields: [authorMembershipId], references: [id])

  @@index([documentId])
}

/// انتقال راهبری — D3: «با درخواست و تأیید، یا با تصمیم یک صورتجلسه».
model StewardshipTransfer {
  id             String   @id @default(cuid())
  documentId     String
  fromWorkspaceId String
  toWorkspaceId   String
  /// REQUEST = سازمان دیگری درخواست راهبری داده و تأیید شده
  /// MEETING_DECISION = با تصمیم صورتجلسه واگذار شده
  basis          TransferBasis
  /// صورتجلسه‌ای که مبنای واگذاری است — خودش یک Document از نوع MINUTES
  basisDocumentId String?
  status         TransferStatus @default(REQUESTED)
  requestedAt    DateTime @default(now())
  decidedAt      DateTime?
  note           String?

  document      Document  @relation(fields: [documentId], references: [id], onDelete: Cascade)
  basisDocument Document? @relation("TransferBasis", fields: [basisDocumentId], references: [id])

  @@index([documentId, status])
}

enum TransferBasis {
  REQUEST
  MEETING_DECISION
}

enum TransferStatus {
  REQUESTED
  APPROVED
  REJECTED
  WITHDRAWN
}

/// تاریخچهٔ نسخه — جبران‌کنندهٔ چیزی که تصمیم «منبع حقیقت گیت» می‌خرید (بخش ۰-۳).
model DocumentRevision {
  id          String   @id @default(cuid())
  documentId  String
  revisionNo  Int
  body        String
  fields      Json     @default("{}")
  authorMembershipId String?
  /// خلاصهٔ تغییر — «ویرایش ۴: مادهٔ ۱۴ و مادهٔ ۶»
  summary     String?
  createdAt   DateTime @default(now())

  document Document    @relation(fields: [documentId], references: [id], onDelete: Cascade)
  author   Membership? @relation(fields: [authorMembershipId], references: [id])

  @@unique([documentId, revisionNo])
  @@index([documentId])
}

/// ستون «مرتبط با» دفتر اسناد — ولی تایپ‌شده، چون داده دو الگوی متفاوت دارد (بخش ۱-۱).
model DocumentLink {
  id        String           @id @default(cuid())
  fromId    String
  toId      String
  kind      DocumentLinkKind
  createdAt DateTime         @default(now())

  from Document @relation("LinkFrom", fields: [fromId], references: [id], onDelete: Cascade)
  to   Document @relation("LinkTo",   fields: [toId],   references: [id])

  @@unique([fromId, toId, kind])
  @@index([toId])
}

enum DocumentLinkKind {
  ATTACHMENT_OF // پیوست — 140505114 → 140505113
  DERIVED_FROM  // پیش‌فاکتور از پیشنهاد — 140506133 → 140506124
  SUPERSEDES    // ویرایش بعدی — 140506126 → 140506125
  REPORTS_ON    // گزارش پایان مرحله — 140506135 → 140505113
  REFERENCES    // «مستند به»
}

/// شمارندهٔ سند. شمارنده **سراسری** است و ماهانه ریست نمی‌شود — دلیلش در
/// tools/contract-number/README.md و دفتر-شماره-اسناد.md ثبت است. از ۱۱۰ شروع شد.
model DocumentNumberSequence {
  id          String   @id @default(cuid())
  workspaceId String   @unique
  /// آخرین سه‌رقمیِ مصرف‌شده. فرمت نهایی: `${jYear}${jMonth}${seq.toString().padStart(3,'0')}`
  lastSeq     Int      @default(109)
  updatedAt   DateTime @updatedAt

  workspace Workspace @relation(fields: [workspaceId], references: [id])
}

/// اقساط — از داشبورد-عملیات.md بند ۴ و «جدول اقساط» پیش‌فاکتور وارش.
/// عمداً جدول است نه Json: داشبورد BI فاز ۱ روی «سررسید بعدی / معوق / مجموع دریافتی» است.
model Installment {
  id         String            @id @default(cuid())
  documentId String
  seq        Int
  amount     BigInt            // ریال
  dueOn      DateTime
  /// «بابت» — «۵۰٪ بستهٔ گرافیک + ۴۰٪ سایت»
  reason     String?
  /// رویدادِ گرهی — «تحویل فایل چاپی کارت ویزیت». اقساط نمونه به **تحویل** گره خورده‌اند نه به تاریخ خالص.
  milestone  String?
  status     InstallmentStatus @default(PENDING)
  paidOn     DateTime?
  paidAmount BigInt?

  document Document @relation(fields: [documentId], references: [id], onDelete: Cascade)

  @@unique([documentId, seq])
  @@index([status, dueOn])
}

enum InstallmentStatus {
  PENDING   // در-انتظار
  PAID      // پرداخت-شده
  OVERDUE   // معوق
  WAIVED
}

/// ردیف‌های سند مالی — پیش‌فاکتور/فاکتور. ستون‌ها از پیش‌فاکتور وارش:
/// «قیمت اصلی» (نرخ فهرست) در برابر «قیمت توافقی» (نرخ این قرارداد) — تخفیف مشتق می‌شود.
model DocumentLineItem {
  id          String  @id @default(cuid())
  documentId  String
  seq         Int
  title       String
  description String?
  quantity    Int     @default(1)
  listPrice   BigInt?  // قیمت اصلی
  agreedPrice BigInt   // قیمت توافقی
  /// ONE_TIME (اقلام پروژه‌ای) | MONTHLY (خدمات مستمر) — تفکیک صریح پیش‌فاکتور وارش
  billing     String  @default("ONE_TIME")
  /// آیا این ردیف بیرون از بستهٔ استاندارد است — «تفکیک بسته از سفارشی»،
  /// مهم‌ترین بند راهنمای-تولید-قرارداد.md. کد ماژول: M1, M2, M4 …
  moduleCode  String?
  isCustom    Boolean @default(false)
  acceptanceCriteria String?  // «هر ماژول باید معیار پذیرش عینی داشته باشد»

  document Document @relation(fields: [documentId], references: [id], onDelete: Cascade)

  @@unique([documentId, seq])
}

/// پیوست — الگوی اسناد/مشتریان/<نام>/ (اسکن و عکس) و «اسناد دریافتی» پروندهٔ وارش.
model Attachment {
  id          String      @id @default(cuid())
  documentId  String?
  partyId     String?
  fileName    String
  mimeType    String
  sizeBytes   Int
  bucket      String
  objectKey   String
  sha256      String
  sensitivity Sensitivity @default(CONFIDENTIAL)
  /// الگوی داده/مشتریان.md — دارایی سنگینی که داخل سامانه نیست، فقط اشاره‌گر دارد
  externalRef String?
  note        String?     // «کاتالوگ ۱۴۰۲ — ۷ صفحه A4، تصویری (بدون متن)»
  createdAt   DateTime    @default(now())

  document Document? @relation(fields: [documentId], references: [id], onDelete: Cascade)
  party    Party?    @relation(fields: [partyId], references: [id], onDelete: Cascade)

  @@index([documentId])
  @@index([partyId])
}

// ─────────────────────────────────────────────────────────
// ۴) کار — از تیم/_قالب‌ها/قالب-برنامه-هفتگی.md و قالب-گزارش-روزانه.md
// ─────────────────────────────────────────────────────────

enum TaskStatus {
  OPEN        // ⬜ باز
  IN_PROGRESS // 🟡 در جریان
  BLOCKED     // ⛔ مسدود — «🚧 گیر کردم روی» گزارش روزانه
  DONE        // ✅
  DROPPED     // «کاری که حذف شد» — قالب هفتگی: دو هفته انجام نشده ⇒ حذف، نه تکرار
}

model Task {
  id          String     @id @default(cuid())
  workspaceId String
  title       String
  description String?
  unit        OrgUnit?
  status      TaskStatus @default(OPEN)
  /// سه فیلد الزامیِ قالب برنامهٔ هفتگی: «عدد هدف + مهلت + خروجی مشخص».
  /// قالب صریح می‌گوید بدون این سه، «هنوز فکر نشده».
  targetValue    String?
  dueAt          DateTime?
  expectedOutput String?
  assigneeMembershipId String?
  createdByMembershipId String?
  /// سند مرتبط — «کارهای باز» انتهای پروندهٔ وارش به همان پرونده گره خورده‌اند
  documentId  String?
  projectId   String?
  blockerNote String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  doneAt      DateTime?

  workspace Workspace   @relation(fields: [workspaceId], references: [id])
  assignee  Membership? @relation("TaskAssignee", fields: [assigneeMembershipId], references: [id])
  createdBy Membership? @relation("TaskCreator",  fields: [createdByMembershipId], references: [id])
  document  Document?   @relation(fields: [documentId], references: [id])

  @@index([workspaceId, status])
  @@index([assigneeMembershipId, status])
  @@index([dueAt])
}

// ─────────────────────────────────────────────────────────
// ۵) اعلان — شکل از prisma/etebar/schema.prisma:899، با افزودن workspaceId
// ─────────────────────────────────────────────────────────

enum NotificationPriority {
  LOW
  NORMAL
  HIGH
}

model Notification {
  id          String   @id @default(cuid())
  userId      String
  /// شبک این را ندارد و fa.json‌اش هم اعتراف کرده: «در حال حاضر تنظیمات اعلان برای
  /// تمام محیط‌های کاری یکسان است». برای smart-org از روز اول per-workspace است.
  workspaceId String?
  type        String   // DOCUMENT_INVITED · EDIT_REQUESTED · INSTALLMENT_DUE · TASK_ASSIGNED · AI_QUOTA_WARNING
  title       String
  message     String
  link        String?
  priority    NotificationPriority @default(NORMAL)
  isRead      Boolean  @default(false)
  /// کانال‌هایی که واقعاً ارسال شد — in-app | sms | bale | eitaa
  deliveredVia Json    @default("[]")
  createdAt   DateTime @default(now())
  readAt      DateTime?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, isRead])
  @@index([workspaceId, type])
}

// ─────────────────────────────────────────────────────────
// ۶) قالب مرکزی و رستهٔ شغلی — §۶.۵ بریف
// ─────────────────────────────────────────────────────────

/// قالب **مرکزی** است. هیچ کپی per-workspace وجود ندارد — فقط WorkspaceTemplateOverride
/// که یک **وصله** است نه یک کپی.
model Template {
  id             String   @id @default(cuid())
  key            String   @unique
  documentTypeId String
  nameFa         String
  /// بدنهٔ مارک‌داون با جای‌گیرها. قالب پروپوزال نمونه: «۸۰٪ ثابت،
  /// فقط بخش‌های 🔸 را عوض کن» ⇒ جای‌گیر یک مفهوم صریح است.
  body           String
  /// شِمای فیلدهای متغیر — «به‌مرور چیزهایی که هاردکدند متغیر می‌شوند» §۶.۵.
  /// [{ key:"clientName", label:"نام مشتری", type:"text", required:true }, …]
  fieldsSchema   Json     @default("[]")
  version        Int      @default(1)
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  documentType DocumentType @relation(fields: [documentTypeId], references: [id])
  versions     TemplateVersion[]
  overrides    WorkspaceTemplateOverride[]
  bundleItems  BusinessCategoryTemplate[]

  @@index([documentTypeId])
}

model TemplateVersion {
  id           String   @id @default(cuid())
  templateId   String
  version      Int
  body         String
  fieldsSchema Json     @default("[]")
  changeNote   String?
  createdAt    DateTime @default(now())

  template Template @relation(fields: [templateId], references: [id], onDelete: Cascade)

  @@unique([templateId, version])
}

/// ⚠️ عمداً **وصله**، نه کپی. فقط بخش‌های بازنویسی‌شده و مقادیر پیش‌فرض را نگه می‌دارد،
/// تا ارتقای قالب مرکزی به محیط کاری برسد (§۶.۵: «هسته را رشد می‌دهند»).
model WorkspaceTemplateOverride {
  id          String   @id @default(cuid())
  workspaceId String
  templateId  String
  /// { "sections": { "۴": "متن جایگزین …" }, "defaults": { "paymentTerms": "۴۰/۳۰/۳۰" } }
  patch       Json     @default("{}")
  /// نسخهٔ مرکزی‌ای که این وصله رویش نوشته شده — برای هشدار وقتی مرکزی جلو رفت
  baseVersion Int
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  template  Template  @relation(fields: [templateId], references: [id], onDelete: Cascade)

  @@unique([workspaceId, templateId])
}

/// «رستهٔ شغلی و نوع کسب‌وکار» §۶.۵ — بستهٔ راه‌اندازی مشتری جدید.
model BusinessCategory {
  id        String   @id @default(cuid())
  key       String   @unique  // WEB_AGENCY · NANO_INDUSTRY · LAW_FIRM · TRADITIONAL_MEDICINE
  nameFa    String
  /// صنف کلان §۴ بریف — SERVICE (خدماتی) · TRADE (بازرگانی) · MANUFACTURING (تولیدی)
  sector    String
  /// واحدهای فعال برای این رسته — §۴ می‌گوید ۱ تا ۷ برای هر سه صنف لازم‌اند
  enabledUnits Json  @default("[]")
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  templates  BusinessCategoryTemplate[]
  workspaces Workspace[]
}

model BusinessCategoryTemplate {
  id                 String @id @default(cuid())
  businessCategoryId String
  templateId         String
  sortOrder          Int    @default(0)
  /// آیا با راه‌اندازی محیط کاری، یک نمونهٔ خالی از این قالب ساخته شود
  seedOnOnboarding   Boolean @default(false)

  businessCategory BusinessCategory @relation(fields: [businessCategoryId], references: [id], onDelete: Cascade)
  template         Template         @relation(fields: [templateId], references: [id], onDelete: Cascade)

  @@unique([businessCategoryId, templateId])
}

// ─────────────────────────────────────────────────────────
// ۷) شریک (D4) — فقط مدل، بدون UI در فاز ۱
// ─────────────────────────────────────────────────────────

/// §۸ بریف: «شریف والدِ محیط‌های کاری نیست» — پس هیچ سلسله‌مراتبی اینجا نیست،
/// فقط انتساب + دامنهٔ گزارش.
model Partner {
  id           String   @id @default(cuid())
  name         String
  slug         String   @unique
  contactName  String?
  contactPhone String?
  note         String?
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  workspaces Workspace[]
}

// ─────────────────────────────────────────────────────────
// ۸) لاگ دسترسی — §۸ بریف: «تیم ما به‌نیابت از مشتری وارد می‌شود»
//    شکل پایه از prisma/etebar/schema.prisma:930 (ActivityLog)
// ─────────────────────────────────────────────────────────

model AccessLog {
  id          String   @id @default(cuid())
  userId      String
  /// محیط کاری‌ای که داده‌اش دیده شد
  workspaceId String?
  /// true یعنی اپراتور ما به‌نیابت از مشتری وارد شده بود — چیزی که shaback ندارد
  onBehalfOf  Boolean  @default(false)
  action      String   // VIEW · CREATE · UPDATE · EXPORT · IMPERSONATE_START · IMPERSONATE_END
  entity      String   // Document · Party · Membership · Attachment
  entityId    String?
  /// آیا رکوردِ دیده‌شده محرمانه بود — CLAUDE.md §محرمانگی
  sensitivity Sensitivity?
  ipAddress   String?
  userAgent   String?
  createdAt   DateTime @default(now())

  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace Workspace? @relation(fields: [workspaceId], references: [id])

  @@index([workspaceId, createdAt])
  @@index([userId, createdAt])
  @@index([entity, entityId])
  @@index([onBehalfOf, createdAt])
}

// ─────────────────────────────────────────────────────────
// ۹) پل به ai-hub — جزئیات در بخش ۷
// ─────────────────────────────────────────────────────────

/// نگاشت محیط کاری به Tenant در ai-hub. هیچ کلید مدلی در این اپ نیست (D5).
model WorkspaceAiTenantLink {
  id           String   @id @default(cuid())
  workspaceId  String   @unique
  /// شناسهٔ Tenant در پایگاه دادهٔ ai-print/ai-hub
  aiTenantId   String
  /// توکن API همان Tenant — رمزنگاری‌شده، هرگز خام برنگردد
  apiTokenEnc  String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
}

// ─────────────────────────────────────────────────────────
// ۱۰) برش فاز ۱: سرنخ → پروپوزال → قرارداد — جزئیات در بخش ۶
// ─────────────────────────────────────────────────────────

enum LeadStage {
  NEW          // لید جدید — شمارندهٔ گزارش روزانه
  CONTACTED    // تماس خروجی انجام شد
  QUALIFIED    // «لید واجد شرایط تحویل‌شده به دفتر» — KPI پروفایل ۰۱
  PROPOSED     // پیشنهاد ارسال شد
  NEGOTIATING
  WON
  LOST
}

model Lead {
  id          String    @id @default(cuid())
  workspaceId String
  partyId     String?
  /// وقتی هنوز Party ساخته نشده — لید خام از دیوار/کانال/نمایشگاه
  rawName     String?
  rawPhone    String?
  /// منبع — مقادیر واقعی نمونه: divar · eitaa_channel · rubika_channel ·
  /// referral · exhibition · inbound_call · partner
  source      String
  sourceDetail String?
  /// شریکی که این لید را آورد (D4) — ارث‌بری به Workspace موقع تبدیل
  partnerId   String?
  unit        OrgUnit   @default(MARKETING)
  stage       LeadStage @default(NEW)
  estimatedValue BigInt?
  ownerMembershipId String?
  /// سندی که این لید به آن تبدیل شد (پیشنهاد یا قرارداد)
  convertedDocumentId String?
  lostReason  String?
  note        String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  party             Party?    @relation(fields: [partyId], references: [id])
  convertedDocument Document? @relation(fields: [convertedDocumentId], references: [id])

  @@index([workspaceId, stage])
  @@index([workspaceId, source])
  @@index([partnerId])
}

/// فهرست قیمت — اسناد/فروش/لیست-قیمت.md و ۸ سند پلن کنار آن.
/// «این سند مبنای فروش است» (CLAUDE.md). مرکزی نیست: per-workspace.
model PriceListItem {
  id          String   @id @default(cuid())
  workspaceId String
  unit        OrgUnit  @default(SALES)
  /// خانوادهٔ پلن — seo · website_corporate · website_shop · social_media · hosting · print
  family      String
  planKey     String   // basic · growth · enterprise
  title       String
  description String?
  listPrice   BigInt
  billing     String   @default("ONE_TIME") // ONE_TIME | MONTHLY | YEARLY
  /// سرفصل‌های بسته — مبنای «تفکیک بسته از سفارشی»
  features    Json     @default("[]")
  /// «سقف تخفیف مجاز بدون اجازهٔ سعید» — در نمونه هنوز جای خالی است (CLAUDE.md §نکات باز)
  maxDiscountPercent Int?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([workspaceId, family, planKey])
  @@index([workspaceId, family])
}
```

### ۴-۳ قاعدهٔ رؤیت‌پذیری — چون `Document.workspaceId` وجود ندارد

هر کوئری سند باید از این تابع رد شود (پیاده‌سازی در `apps/smart-org/lib/authz/document-scope.ts`):

```
visibleWorkspaceIds(document) =
      { dp.workspaceId            | dp ∈ DocumentParty(document), dp.workspaceId ≠ NULL }
    ∪ { p.linkedWorkspaceId       | dp ∈ DocumentParty(document), p = dp.party, p.linkedWorkspaceId ≠ NULL }
    ∪ { p.ownerWorkspaceId        | dp ∈ DocumentParty(document), p = dp.party }
    ∪ { document.stewardWorkspaceId, document.createdByWorkspaceId }
```

سطر سوم همان چیزی است که «سند برای سازندهٔ پرونده هم دیده شود» را تضمین می‌کند، و
سطر دوم همان است که ارتقای پرونده به محیط کاری را **بدون هیچ مهاجرت داده** کار می‌اندازد.

> ⚠️ تلهٔ عملکرد: این قاعده یعنی «فهرست اسناد من» یک `JOIN` روی `DocumentParty` است،
> نه `WHERE workspaceId = ?`. ایندکس `@@index([workspaceId, state])` روی
> `DocumentParty` و `@@index([partyId])` برای همین گذاشته شده‌اند. اگر کند شد، راه‌حل
> یک جدول `DocumentVisibility` مشتق (materialized) است — **نه** برگرداندن
> `workspaceId` به `Document`.

---

## ۵. نگاشت سه پلهٔ §۸.۵ روی اسکیما — پله به پله

| پله | طرف مقابل | در اسکیما |
|---|---|---|
| **۱** | محیط کاری ما است | `DocumentParty{ workspaceId: <id>, partyId: null, tier: PLATFORM, approvalRequired: true }` — یک رکورد سند، دو (یا n) ردیف `DocumentParty`، هر کدام `state` مستقل. «یک فاکتور یک بار ثبت می‌شود، نه دو بار» دقیقاً همین است: هیچ کپی دومی در هیچ محیط کاری‌ای ساخته نمی‌شود. |
| **۲** | سیستم خودش را دارد، چیزی روی استکش نمی‌خواهد | `DocumentParty{ workspaceId: null, partyId: <Party>, tier: EXTERNAL_SYSTEM, deliveryChannel: "webhook", approvalRequired: false }`. ارسال یک رویداد خروجی است؛ `deliveredAt` پر می‌شود. پاسخ اگر آمد → `state` و `respondedAt` به‌روز می‌شود؛ اگر نیامد، سند در `IN_REVIEW` گیر نمی‌کند چون `approvalRequired=false`. |
| **۳** | هیچ اتصالی نمی‌خواهد | `DocumentParty{ workspaceId: null, partyId: <Party>, tier: EXTERNAL_MINIMAL, state: NOT_APPLICABLE, deliveryChannel: "manual" \| "bale" \| "email" }`. ما «واسط حداقلی» هستیم: سند را می‌سازیم، PDF می‌دهیم، پیگیری را خودمان نگه می‌داریم. تأییدش در سامانه ثبت نمی‌شود چون واقعاً در سامانه نیست. |

**سه ویژگی که این نگاشت می‌خرد و بدون آن‌ها §۸.۵ بعداً گران می‌شود:**

1. **ارتقا بدون مهاجرت.** پلهٔ ۳ → پلهٔ ۱ = `Party.linkedWorkspaceId = <new ws>` +
   `DocumentParty.tier = PLATFORM`. هیچ ردیف `Document`‌ای جابه‌جا نمی‌شود. این وضعِ
   امروزِ وارش است (بریف §۸.۵) و باید یک دکمه باشد، نه یک اسکریپت.
2. **«موارد قابل‌تأیید برایش می‌آید».** صندوق ورودی هر محیط کاری =
   `DocumentParty WHERE workspaceId = ? AND state IN (PENDING, VIEWED, EDIT_REQUESTED)`.
   یک کوئری با ایندکس آماده.
3. **نهایی‌شدن تعریف ماشینی دارد.** `FINALIZED` ⟺ هیچ `DocumentParty` با
   `approvalRequired = true` و `state ≠ APPROVED` نمانده، و هیچ `DocumentEditRequest`
   با `status = OPEN` نیست. این دقیقاً جملهٔ سعید است: «نهایی شدن با تأیید همهٔ
   طرف‌ها — برای آن‌هایی که محیط کاری دارند».

**تلهٔ پله ۲ که باید در فاز ۰ تصمیم بگیرید:** پلهٔ ۲ یعنی سند را به سیستم طرف مقابل
می‌فرستیم. آن سیستم شناسهٔ خودش را دارد. پس `DocumentParty` به یک ستون
`externalDocumentRef String?` نیاز دارد تا دفعهٔ بعد بداند این همان سند است. این در
اسکیمای بالا **نیامده** چون قالب payload توافق نشده — سؤال باز ش۵.

---

## ۶. برش سرنخ → پروپوزال → قرارداد

> یادآوری بخش ۰-۱: `داده/لیدها` خالی است. آنچه زیر می‌آید از **پایین‌دست** بازسازی
> شده — از پروپوزال/پیش‌فاکتور/قرارداد واقعی و از شمارنده‌های گزارش روزانه.

### ۶-۱ چرخه، آن‌طور که در دفتر اسناد واقعاً دیده می‌شود

```
Lead(NEW)                     ← شمارندهٔ «لید جدید» گزارش روزانه؛ منبع: دیوار/کانال/معرفی/نمایشگاه
   │ تماس خروجی
Lead(QUALIFIED)               ← KPI «لید واجد شرایط تحویل‌شده به دفتر»
   │ ساخت Party (پرونده) + سند «پرونده-مشتری»
Document(PROPOSAL, 140506124) ← «پیشنهاد است، نه قرارداد» · اعتبار ۱۵ روز
   │ DocumentLink(DERIVED_FROM)
Document(PRE_INVOICE, 140506133) ← مبلغ_کل + LineItem(listPrice vs agreedPrice) + Installment[]
   │ DocumentLink(ATTACHMENT_OF)
Document(ADDENDUM, 140506134) ← «برنامه زمان‌بندی و پرداخت (گانت)»
   │
Document(CONTRACT)            ← Party ها APPROVED ⇒ FINALIZED
   │ DocumentLink(REPORTS_ON)
Document(REPORT, 140506135)   ← «گزارش پایان مرحله اول»
```

### ۶-۲ چه چیزی در هر مرحله واقعاً ثبت می‌شود

**`Lead`** — منابع واقعی که در نمونه نام برده شده‌اند و باید مقادیر `source` باشند:
`divar` (`اسناد/بازاریابی/دیوار/`)، `eitaa_channel` (`نقشه-رشد-کانال-ایتا.md`)،
`rubika_channel` («کانال روبیکای سرمایه ماندگار»، پروفایل ۰۱)، `exhibition`
(«سرنخ‌های نمایشگاه هم امروز جایی ثبت نمی‌شود — ورودی طبیعی CRM»، پروندهٔ وارش)،
`referral`، `inbound_call`، `partner`.

> جملهٔ پروندهٔ وارش («سرنخ‌های نمایشگاه هم امروز جایی ثبت نمی‌شود») خودش **دلیل**
> وجود این موجودیت است، نوشته به قلم خود سعید، در سپتامبر.

**`Document(PROPOSAL)`** — ساختار از `یادداشت‌ها/۴- قالب پروپوزال.md` (شش بخش، دو تای
آن ثابت) و از پیشنهاد واقعی وارش. دو فیلد که قالب دارد و باید در `fieldsSchema` باشند:
`اعتبار` (۱۵ روز) و `مستند به` (جلسه/سند مبنا).

**`Document(PRE_INVOICE)`** — سنگین‌ترین سند نمونه و کامل‌ترین شاهد:
- دو ستون قیمت (`listPrice` / `agreedPrice`) و تخفیف **مشتق‌شده**، نه ذخیره‌شده.
- تفکیک `ONE_TIME` از `MONTHLY` — «دو بخش دارد که قرارداد و سازوکار پرداختشان جداست».
- اقساط گره‌خورده به **تحویل**، نه به تاریخ خالص («۸ مهر — تحویل فایل چاپی کارت ویزیت»).
- «هزینه‌های شخص ثالث» یک **جدول جدا** است، نه ردیف فاکتور → `Document.fields.thirdPartyCosts`،
  و در آن فهرست، ردیف «**شارژ کیف پول دستیار هوشمند**» — یعنی هزینهٔ AI از روز اول
  یک قلم قراردادی است، نه یک جزئیات فنی (وصل به بخش ۷).

**`Document(CONTRACT)`** — «تفکیک بسته از سفارشی» مهم‌ترین قاعده است:
`۲-۱ بستهٔ پایه · ۲-۲ ماژول‌های سفارشی (M1…M8، هرکدام با معیار پذیرش) · ۲-۳ خارج از
محدوده`. سه ستون `DocumentLineItem` مستقیماً برای همین‌اند:
`isCustom` · `moduleCode` · `acceptanceCriteria`.

### ۶-۳ داشبورد BI فاز ۱ — روی همین داده، بدون جدول جدید

بریف §۳.۵ می‌خواهد داشبورد روی **دادهٔ عمومی پوسته** باشد. با اسکیمای بالا:

| کارت | کوئری |
|---|---|
| قیف فروش | `Lead GROUP BY stage` |
| درآمد در برابر هدف | `SUM(Installment.paidAmount) WHERE paidOn IN <ماه>` |
| سررسید بعدی · معوق | `Installment WHERE status IN (PENDING, OVERDUE) ORDER BY dueOn` |
| ارزش لولهٔ فروش | `SUM(Document.totalAmount) WHERE type=PROPOSAL AND status=IN_REVIEW` |
| منتظر تأیید من | `DocumentParty WHERE workspaceId=? AND state IN (PENDING, VIEWED)` |
| نرخ تبدیل | `Lead(WON) / Lead(QUALIFIED)` |
| مصرف AI ماه | از ai-hub (بخش ۷) |

> **تلهٔ دادهٔ نمونه (🟡 بریف §۳.۵) تأیید می‌شود و جدی‌تر است از آنچه نوشته شده:**
> هر هفت کارت روی محیط کاری خالی صفر است. `BusinessCategoryTemplate.seedOnOnboarding`
> در اسکیما برای همین گذاشته شد، ولی برای **دمو** کافی نیست — یک `seed` دمو با
> ۱۵–۲۰ لید، ۵ پیشنهاد، ۲ قرارداد و اقساط نیم‌پرداخت لازم است. الگوی نمایش:
> `SampleDataNotice` در `packages/core/ui/components/common/coming-soon.tsx:179`
> (راستی‌آزمایی شد).

---

## ۷. قالب‌ها به‌عنوان موجودیت مرکزی (§۶.۵)

### ۷-۱ قاعدهٔ اصلی و چرا اسکیما آن را تضمین می‌کند

«**همهٔ قالب‌ها مرکزی‌اند و هسته را رشد می‌دهند. نه کپی به‌ازای محیط کاری.**»

در اسکیما، `Template` هیچ `workspaceId`‌ای ندارد. تنها راه سفارشی‌سازی
`WorkspaceTemplateOverride` است که عمداً فقط `patch: Json` دارد، نه `body: String`.
یعنی **نمی‌شود** یک کپی کامل ساخت حتی اگر کسی بخواهد — محدودیت در شکل جدول است، نه در
یک قاعدهٔ سند که در نشست سوم شکسته می‌شود.

> شاهد اینکه این قاعده در نمونه هم زنده است: `CLAUDE.md` →
> «از `تیم/_قالب‌ها/` کپی بگیر و پر کن — **قالب را دست‌کاری نکن**».

### ۷-۲ مسیر تکامل، همان‌طور که §۶.۵ توصیف می‌کند

«به‌مرور چیزهایی که هاردکدند متغیر می‌شوند» یعنی یک حرکت سه‌مرحله‌ای که اسکیما
مستقیماً پشتیبانی می‌کند:

```
متن هاردکد در Template.body
   ↓  (مشتری پول داد، واحد عمیق شد)
یک ردیف در Template.fieldsSchema  +  نسخهٔ جدید در TemplateVersion
   ↓  (اگر آن فیلد در همهٔ رسته‌ها تکرار شد)
یک ستون واقعی روی Document یا یک جدول جدید
```

مرحلهٔ سوم دقیقاً همان کاری است که `Installment` و `DocumentLineItem` در این سند
شده‌اند: از `Json` بیرون آمده‌اند چون آن‌قدر تکرار شدند.

### ۷-۳ بستهٔ رستهٔ شغلی

```
BusinessCategory("WEB_AGENCY", sector="SERVICE", enabledUnits=[MANAGEMENT..CUSTOMER])
   ├─ BusinessCategoryTemplate → Template("PROPOSAL_WEBSITE")        seedOnOnboarding=true
   ├─ BusinessCategoryTemplate → Template("CONTRACT_WEBSITE_SHOP")
   ├─ BusinessCategoryTemplate → Template("SOW_ADDENDUM")
   ├─ BusinessCategoryTemplate → Template("PRE_INVOICE_SERVICES")
   └─ BusinessCategoryTemplate → Template("DAILY_REPORT")            seedOnOnboarding=true
```

راه‌اندازی مشتری جدید = انتخاب یک `BusinessCategory` ⇒ `enabledUnits` منوی واحدها را
می‌سازد، و ردیف‌های `seedOnOnboarding` نمونهٔ خالی می‌سازند. «زیرساخت مشتری جدید در
کمترین زمان بالا بیاید» §۶.۵ دقیقاً همین یک انتخاب است.

**رستهٔ اول و دوم از خود نمونه درمی‌آیند** و نباید ساختگی باشند:
`WEB_AGENCY` (خودِ آتیلیس — ۸ سند پلن در `اسناد/فروش/`) و صنعتی B2B
(وارش — پیشنهاد + پیش‌فاکتور + گانت). سومی، `LAW_FIRM`، اسکیمایش در
`prisma/vakil-yar/schema.prisma` حاضر است.

### ۷-۴ قالب رندر، جدا از قالب محتوا

`tools/md2pdf` دو قالب دارد و انتخاب بینشان **قاعدهٔ حقوقی** است نه سلیقه
(`CLAUDE.md` §تولید اسناد رسمی، بند ۳):

| نوع سند | قالب | چرا |
|---|---|---|
| قرارداد، پیوست، الحاقیه | `contract` | «امضای دو طرف در پایین **هر** صفحه — الزام اسناد حقوقی» |
| پیشنهاد، پروپوزال، لیست قیمت | `sales` | بدون کادر امضا، جدول‌محور |

در اسکیما: `DocumentType.renderTemplate`. و چهار قاعدهٔ دیگر همان بخش، **اعتبارسنجی
پیش از صدور**‌اند، نه توصیه — باید در محصول به شکل لینتر سند دربیایند:
بدون «بسم الله» در بدنه · جدول شناسنامه با سربرگ خالی · بدون `---` بین بندها ·
جای خالی با نقطه‌چین نه ⬜ · رنگ برند `#3858E9`.

---

## ۸. افزونهٔ اندازه‌گیری در `ai-hub` (D5)

> **این بخش یک کار جانبی نیست — بخش بزرگی از تحویل آبان وارش است.** تعهد وارش
> «قالب‌ها و سندسازی با کمترین مصرف توکن» است (بریف §۲): «قبلاً برای پروپوزال تصویر
> را از AI می‌گرفت که گران بود و محدود می‌شد؛ حالا قالب را می‌سازیم تا AI متنی
> تنظیمش کند». یعنی `Template` (بخش ۷) + دروازهٔ سنجیده‌شدهٔ `ai-hub` (این بخش)
> **خودِ محصولِ قابل تحویل‌اند**، نه زیرساخت پشت آن. و پیش‌فاکتور واقعی وارش هم
> «شارژ کیف پول دستیار هوشمند» را به‌عنوان یک قلم هزینهٔ شخص ثالث از قبل نوشته
> (بخش ۶-۲) — پس سنجش، از روز اول یک قلم قراردادی است.

### ۸-۱ وضع موجود — چه چیزی از قبل هست

`packages/core/database/prisma/ai-print/schema.prisma` (۲۳۶ خط، راستی‌آزمایی‌شده) از
قبل دارد: `Tenant` (با `apiToken` یکتا، `defaultProvider`، `marginPercent`،
`manualUsdToTomanRate`)، `TenantProviderConfig` (کلید AES-256-GCM، `costUsdStandard`
/`costUsdPremium`)، `PricingRule`، `ExchangeRate`.

یعنی **زیربنای قیمت‌گذاری و کلید، کامل است.** چیزی که نیست: رکورد مصرف و سقف.

### ۸-۲ یک تله‌ای که باید قبل از هر چیز حل شود

`Tenant` امروز یعنی «یک سایت وردپرسی» — چون `domain`، `webhookUrl`، `webhookSecret`
دارد. اگر محیط‌های کاری `smart-org` را بدون تفکیک همان‌جا بریزید، دو مفهوم قاطی
می‌شوند و گزارش شریک (D4) از همان اول غلط درمی‌آید.

**راه‌حل: دو ستون به `Tenant`، نه یک جدول موازی** (D5 صریح می‌گوید افزونه باشد نه
سیستم موازی):

```prisma
enum TenantKind {
  WORDPRESS_SITE      // وضع امروز ai-print
  ATLAS_APP_WORKSPACE // محیط کاری یک اپ اطلس — smart-org و بعدها بقیه
}

model Tenant {
  // … ستون‌های موجود دست‌نخورده …
  kind               TenantKind @default(WORDPRESS_SITE)
  /// کلید اپ مصرف‌کننده — "smart-org" · "bazaar" · …
  appKey             String?
  /// شناسهٔ محیط کاری در پایگاه دادهٔ همان اپ
  externalWorkspaceId String?

  usageRecords UsageRecord[]
  quotas       AiQuota[]
  quotaCounters AiQuotaCounter[]

  @@unique([appKey, externalWorkspaceId])
}
```

### ۸-۳ جدول‌های جدید

```prisma
/// یک ردیف به‌ازای هر فراخوانی موفق یا ناموفق. منبع حقیقت مصرف و صورتحساب.
model UsageRecord {
  id           String   @id @default(cuid())
  tenantId     String
  /// مسیر محصولی — "proposal.draft" · "contract.clause" · "meeting.summary" ·
  /// "lead.enrich" · "report.monthly". تفکیک هزینه به‌ازای واحد سازمان.
  feature      String
  /// واحد سازمان مصرف‌کننده — برای گزارش «کدام واحد چقدر خرج کرد»
  unit         String?
  provider     String
  model        String
  modelTier    String   @default("standard")
  inputTokens  Int      @default(0)
  outputTokens Int      @default(0)
  cachedTokens Int      @default(0)
  imageCount   Int      @default(0)
  /// هزینهٔ خام ارائه‌دهنده
  costUsd      Float    @default(0)
  /// قیمت تمام‌شده برای مشتری = costUsd × نرخ × (1 + marginPercent) — ریال
  priceRial    BigInt   @default(0)
  usdRateUsed  Int      // نرخ لحظهٔ محاسبه، تا بازمحاسبه ممکن بماند
  latencyMs    Int?
  status       UsageStatus @default(OK)
  errorCode    String?
  /// کلید یکتای درخواست از سمت اپ — جلوی شمارش دوبارهٔ retry را می‌گیرد
  idempotencyKey String?
  /// ── دو ستون on-prem (بخش ۹.۵-۲) ──
  /// شناسهٔ نصب. بدون این، رکوردهای چند نصب on-prem بعد از sync قابل تفکیک نیستند.
  /// NULL = همین نصب (ابر ما).
  installationId String?
  /// زمان ارسال به ابر ما. NULL = هنوز sync نشده. اعمال سقف **هرگز** به این وابسته نیست.
  syncedAt     DateTime?
  createdAt    DateTime @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, idempotencyKey])
  @@index([tenantId, createdAt])
  @@index([tenantId, feature, createdAt])
  @@index([provider, model, createdAt])
  @@index([syncedAt])
}

enum UsageStatus {
  OK
  PROVIDER_ERROR
  QUOTA_EXCEEDED
  REJECTED
}

/// سقف مصرف. «پله‌ای» §۵ بریف — ولی خود پله‌ها هنوز تعریف نشده‌اند (سؤال ش۶).
model AiQuota {
  id          String      @id @default(cuid())
  tenantId    String
  period      QuotaPeriod @default(MONTHLY)
  /// سقف ریالی. راهنمای-تولید-قرارداد.md: «سقف مصرف ماهانه با مبلغ مشخص و
  /// غیرفعال شدن خودکار پس از آن» — پس سقف **ریالی** است، نه توکنی.
  limitRial   BigInt
  /// درصدی که در آن هشدار می‌رود (پیش‌فرض ۸۰٪)
  warnAtPercent Int    @default(80)
  /// true = بعد از سقف سرویس واقعاً قطع می‌شود. قرارداد این را تعهد کرده.
  hardStop    Boolean  @default(true)
  /// نام پله برای گزارش — "starter" · "growth" · …
  planKey     String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, period])
}

enum QuotaPeriod {
  DAILY
  MONTHLY   // ماه شمسی — مرز با @atlas/persian-date حساب می‌شود
  YEARLY
}

/// شمارندهٔ غلتان. اعمال سقف باید **یک خواندن یک ردیفی** باشد، نه SUM روی UsageRecord.
model AiQuotaCounter {
  id          String   @id @default(cuid())
  tenantId    String
  period      QuotaPeriod
  periodStart DateTime
  periodEnd   DateTime
  usedRial    BigInt   @default(0)
  usedTokens  BigInt   @default(0)
  callCount   Int      @default(0)
  warnedAt    DateTime?
  blockedAt   DateTime?
  updatedAt   DateTime @updatedAt

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, period, periodStart])
  @@index([tenantId, periodEnd])
}
```

### ۸-۴ قرارداد دروازه (`smart-org` ↔ `ai-hub`)

هیچ ماژولی در `smart-org` مستقیم مدل صدا نمی‌زند (D5). یک کلاینت در
`apps/smart-org/lib/ai/hub-client.ts` و بس.

> **قاعدهٔ on-prem که این قرارداد باید از روز اول رعایت کند:** `AI_HUB_BASE_URL` یک
> متغیر محیطی است و در نصب on-prem به `ai-hub` **همان شبکهٔ داخلی** اشاره می‌کند، نه
> به ابر ما. هیچ چیزی در این قرارداد نباید فرض کند مقصد، ابر ماست — نه دامنهٔ
> هاردکد، نه یک `/v1/central/…`، نه تأیید مجوز آنلاین. تنها جایی که اینترنت لازم
> می‌شود، خودِ ارائه‌دهندهٔ مدل است، و آن هم پشت `TenantProviderConfig` است نه اینجا.

**درخواست**

```http
POST {AI_HUB_BASE_URL}/v1/generate
Authorization: Bearer <Tenant.apiToken>          ← از WorkspaceAiTenantLink.apiTokenEnc
X-Atlas-App: smart-org
X-Atlas-Workspace: <Workspace.id>                ← همان externalWorkspaceId
Idempotency-Key: <cuid>                          ← بدون این، retry دوبار شمرده می‌شود
Content-Type: application/json

{
  "feature":  "proposal.draft",
  "unit":     "MARKETING",
  "modelTier":"standard",                         // standard | premium
  "input":    { "messages": [...] } ,
  "maxOutputTokens": 4096,
  "estimateOnly": false                           // true = فقط قیمت بده، چیزی مصرف نکن
}
```

**پاسخ ۲۰۰**

```json
{
  "requestId": "clx…",
  "output": { "text": "…" },
  "usage":  { "inputTokens": 1820, "outputTokens": 940, "costUsd": 0.0143,
              "priceRial": 21500, "provider": "gapgpt", "model": "…" },
  "quota":  { "period": "MONTHLY", "limitRial": 20000000, "usedRial": 4310000,
              "remainingRial": 15690000, "resetsAt": "2026-10-23T20:30:00Z",
              "warn": false }
}
```

**پاسخ ۴۰۲ `quota_exceeded`** — `{ "error": "quota_exceeded", "quota": {…}, "requestId": … }`.
اپ باید این را به یک پیام کاربرپسند تبدیل کند، نه یک خطای ۵۰۰.

**چهار قاعده‌ای که این قرارداد باید تضمین کند، و منبعشان قرارداد فروش است نه معماری:**

| قاعده | منبع |
|---|---|
| هر فراخوانی، **چه موفق چه ناموفق**، یک `UsageRecord` می‌سازد | بدون این، «ثبت لاگ» که معیار پذیرش قرارداد است قابل اثبات نیست |
| بعد از سقف، سرویس **خودکار غیرفعال** می‌شود | «سقف مصرف ماهانه با مبلغ مشخص و **غیرفعال شدن خودکار** پس از آن» — `راهنمای-تولید-قرارداد.md` |
| معیار پذیرش = **عملکرد فنی**، نه صحت محتوا | همان سند: «معیار پذیرش = عملکرد فنی سامانه (فراخوانی موفق، ثبت لاگ، نمایش خروجی، **اعمال سقف مصرف**)» |
| قطعی سرویس خارج = فورس ماژور، نه نقض SLA | همان سند |

> جملهٔ سوم مهم‌ترین است: **معیار پذیرش این ماژول در قرارداد فروش، از قبل نوشته شده
> و شامل «اعمال سقف مصرف» است.** یعنی `AiQuotaCounter` یک بهینه‌سازی نیست، یک تعهد
> قراردادی است.

### ۸-۵ آنچه در فاز ۱ ساخته **نمی‌شود**

پله‌ها و قیمت‌گذاری (🔴 بریف §۵) هنوز تصمیم نشده‌اند. اسکیما `AiQuota.planKey` را
`String?` گذاشته تا تعریف پله یک ردیف داده باشد نه یک migration — همان الگوی
`Subscription.planKey` در `prisma/vakil-yar/schema.prisma:221` با همان توجیه ثبت‌شده.
«مشارکت محاسباتی» (§۵ بریف) هم در فاز ۱ نیست؛ وقتی بیاید، یک `ComputeContribution`
کنار `TenantProviderConfig` می‌نشیند، نه داخل این جدول‌ها.

---

## ۹. مرز با شبک — `smart-org` می‌سازد، شبک بعداً برمی‌دارد

> **جهت این بخش عوض شد.** سعید اعلام کرد **مهاجرت شبک متوقف است**. پس `smart-org`
> منتظر هیچ پکیجی نمی‌ماند: خودش مدل چندمحیطی را **در `packages/core` و
> `packages/core/ui`** می‌سازد، جنریک روی آنچه متغیر است، و شبک وقتی مهاجرتش از سر
> گرفته شد همان را مصرف می‌کند. `~/projects/shaback` همچنان **مرجع مدل** است
> (بخش ۲) — ولی مرجع، نه منبع کد؛ backendش پایتون است.

### ۹-۱ وضعیت واقعی — راستی‌آزمایی‌شده

`docs/shaback/ROADMAP.md`: **همهٔ ردیف‌ها 🔲 شروع‌نشده‌اند**، از `P0` تا `B19`. `P0`
خودش بیرون از این مخزن است («دیپلوی master شبک به پروداکشن»؛ prod روی `872cc8e`،
HEAD `9b729c0`، ۳۲ کامیت عقب). `docs/shaback/PLAN.md` D1: backend پایتون منتقل
نمی‌شود. پورت ۳۰۱۵ رزرو می‌ماند.

و امروز `packages/core/ui` **هیچ** سوییچر محیط کاری/تنانت export نمی‌کند (تأیید شد).
یعنی امروز صفر پیاده‌سازی در core هست و سه پیاده‌سازی پراکنده بیرون از آن:
شبک (پایتون/Next، مخزن جدا)، `apps/bazaar` (`org-switcher.tsx`)، و هیچ‌کدام مشترک نیستند.

### ۹-۲ تصمیم: مالکیت لایهٔ محیط کاری با فاز ۰ `smart-org` است

قاعدهٔ ثبت‌شدهٔ سعید در این مخزن: چیز مشترک **یک بار در core** و **جنریک روی آنچه
متغیر است** — نه کپی per-app و نه stub. پس:

| مسیر | محتوا | مالک |
|---|---|---|
| `packages/core/workspace/` | مدل دامنه‌ای، تایپ‌ها، `WorkspaceAdapter`، قاعدهٔ انتخاب محیط فعال، تایپ `MembershipLike`/`RoleSet` | فاز ۰ `smart-org` |
| `packages/core/ui/components/workspace/` | سوییچر، گارد دسترسی، حالت خالی، صفحات اعضا/نقش | فاز ۰ `smart-org` |
| `packages/core/database/prisma/smart-org/` | جدول‌های `Workspace`/`Membership`/… (بخش ۴) | فاز ۰ `smart-org` |

⚠️ **جدول‌های Prisma به core نمی‌روند.** الگوی مخزن per-app schema است
(`DATABASE_MIGRATIONS.md`: «یک schema زیر `packages/core/database/prisma/<app>/`»)، و
شبک اصلاً Prisma ندارد. آنچه مشترک می‌شود **شکل** و **UI** است، نه جدول.

### ۹-۳ جنریک روی چه چیزی — چهار محور، همه از تفاوت واقعی شبک/`smart-org` درآمده

| محور متغیر | شبک (مرجع مدل) | `smart-org` | پس core باید… |
|---|---|---|---|
| **مجموعهٔ نقش** | ۳ تخت: `OWNER`/`ADMIN`/`MEMBER` | `WorkspaceRole` (۵) + `MembershipUnit` (۱۲ واحد) + `PermissionGrant` | نقش را **پارامتر** بگیرد (`RoleSet` تزریقی)، نه enum هاردکد. اگر core با ۳ نقش شبک نوشته شود، `smart-org` نمی‌تواند مصرفش کند و پیاده‌سازی سوم متولد می‌شود |
| **نوع محیط** | `PERSONAL`/`TEAM`/`ORGANIZATION`، و قابلیت از **نوع** مشتق می‌شود (`hasTeams = type==='organization'`) | `PERSONAL`/`ORGANIZATION`؛ قابلیت از **رستهٔ شغلی** و `capability` می‌آید نه از نوع | قابلیت را از یک تابع `capabilitiesOf(workspace)` تزریقی بگیرد، نه از `switch` روی نوع |
| **ماندگاری** | FastAPI + SQLAlchemy، `GET /api/v1/workspaces/` | Prisma + route handler | `WorkspaceAdapter` تنها مرز با داده باشد — دقیقاً قرارداد `FEATURE_PACKAGES.md` §۲ |
| **نگه‌داری محیط فعال** | `localStorage['active_workspace_id']` | on-prem و چند‌کاربره → کوکی سمت سرور بهتر است | راهبرد ذخیره تزریقی باشد (`storage: 'local' \| 'cookie'`) |

**قاعدهٔ انتخاب محیط فعال** را عیناً از شبک بردارید، چون در عمل جواب داده و ترتیبش
فکر‌شده است (`frontend/store/workspaceStore.ts` → `resolveActiveWorkspaceId`):
ذخیره‌شده (اگر هنوز در فهرست باشد) ← محیطی که کاربر مالکش است ← اولین محیط.

**واژه** را هم عیناً بردارید — «محیط کاری» (بخش ۲-۳) — ولی با تصحیح ناسازگاری
«فضای کاری» که خود شبک دارد. هیچ رشتهٔ فارسی در کامپوننت core هاردکد نشود.

### ۹-۴ چه چیزی در `apps/smart-org` می‌ماند

| در core | در اپ |
|---|---|
| سوییچر، گارد، حالت خالی، صفحات اعضا/نقش | `enum OrgUnit` و نگاشتش به منو — مال این محصول است |
| `WorkspaceAdapter` و تایپ‌ها | `document-scope.ts` — قاعدهٔ رؤیت‌پذیری n‌طرفه (بخش ۴-۳)، **مخصوص این محصول** |
| کلیدهای i18n محیط کاری | فهرست `capability`ها |
| — | اسکیمای Prisma، قالب‌ها، رسته‌ها |

> قاعدهٔ رؤیت‌پذیری عمداً به core نمی‌رود: «سند بدون `workspaceId`» یک تصمیم محصولیِ
> `smart-org` است (D3)، نه یک primitive. بردنش به core یعنی تحمیل مدل سند به هر اپی
> که فقط سوییچر می‌خواهد.

### ۹-۵ آنچه از `docs/shaback/` هنوز طراحی را مقید می‌کند

آن اسناد متوقف‌اند ولی دو چیزشان الزام‌آور باقی می‌ماند، چون **قرارداد لایه**‌اند نه برنامهٔ کار:

1. **`docs/core/architecture/FEATURE_PACKAGES.md`** — تصمیم تثبیت‌شدهٔ ۱۴۰۵/۰۶/۲۲،
   مستقل از اینکه شبک حرکت کند یا نه. جهت وابستگی: `core ← features ← api ← apps`، و
   «`core` هرگز از `features` یا `api` import نمی‌کند». پس کد محیط کاری که در
   `packages/core` می‌نشیند **حق ندارد** هیچ کلاینت backendی را import کند — فقط
   adapter تزریقی. این همان چیزی است که بعداً شبکِ پایتون را قابل وصل می‌کند.
2. **`docs/shaback/PACKAGES.md` §۲ ردیف B4** فهرست دقیق فایل‌هایی را دارد که شبک
   انتظار داشت به `@atlas/tenant` برود: `workspaceStore.ts`، `use-workspace-capabilities.ts`،
   `workspace-access-guard.tsx`، `subscription-locked-overlay`، صفحات
   `workspace/{all,create,edit,members,teams}`. **این فهرست، دامنهٔ کار core را
   تعریف می‌کند** — اگر `smart-org` همین سطح پوشش را بسازد، شبک بعداً واقعاً
   می‌تواند برش دارد. اگر کمتر بسازد، شبک دوباره خودش می‌نویسد.
   (ردیف `subscription-locked-overlay` برای فاز ۱ `smart-org` لازم نیست ولی
   نباید معماری‌اش را ببندد.)

> **نکتهٔ نام‌گذاری:** اگر روزی این کد به `packages/features/tenant` منتقل شد، نام
> `@atlas/tenant` قبلاً در `PACKAGES.md` رزرو شده. ولی با §۹-۲ محل امروزش
> `packages/core/workspace` است. **توصیه:** از همان اول نامش را `@atlas/workspace`
> بگذارید نه `tenant` — «محیط کاری» واژهٔ تثبیت‌شدهٔ کاربر است و `tenant` در این
> مخزن معنای دیگری هم دارد (`Tenant` در `ai-print` یعنی سایت وردپرسی، بخش ۸-۲).

### ۹-۶ دو تصحیح به اسناد موجود

- `docs/smart-org/PLAN.md` ت۷ مرجع موبایل را `apps/shaback` و `apps/vakil-yar` نوشته.
  **`apps/shaback` وجود ندارد** (`apps/` فقط: `aatilis-panel`، `ai-print`، `bazaar`،
  `etebar`، `kalapix`، `mizban`، `onboarding-uzify`، `payroll`، `vakil-yar`). مرجع
  موبایل شبک در `~/projects/shaback/frontend/` است، مخزن جدا.
- پورت: **۳۰۱۹** برای `smart-org` (preflight تأیید کرد آزاد است). ۳۰۱۵ رزرو شبک
  می‌ماند حتی با مهاجرت متوقف. + یک ردیف `smart_org_db` در
  `docker/postgres/init-databases.sh`.

---

## ۹.۵ on-premise — آنچه این مدل را ناخوشایند می‌کند (ت۸، وارش)

> فرض جدید: **وارش احتمالاً on-prem است**، و on-prem در مسیر بحرانی فاز ۰ است.
> الگوی تثبیت‌شده در مخزن وجود دارد و باید مبنا باشد: `docker-compose.etebar-onprem.yml`
> (استک کامل با ایمیج‌های `atlas/<app>:local` و `db`/`redis`/`minio` محلی) و
> `docs/mizban/deployment/deploy-kit/` (اسکریپت مدیریت لینوکس و ویندوز، مهاجرت‌های SQL
> شماره‌گذاری‌شده، بکاپ). هر دو راستی‌آزمایی شدند.

### ۹.۵-۱ سه جای مدل که on-prem واقعاً اذیت می‌کند

| # | چه چیزی | چرا اذیت می‌کند | پیشنهاد |
|---|---|---|---|
| **۱** | **دروازهٔ `ai-hub`** (بخش ۸) | نصب on-prem نمی‌تواند فرض کند ابر ما در دسترس است، **ولی همچنان باید بسنجد و سقف بگذارد** — چون تعهد قراردادی است | `ai-hub` هم on-prem نصب می‌شود؛ سنجش و سقف **محلی** است. بخش ۹.۵-۲ |
| **۲** | **قالب‌های مرکزی** (§۶.۵) | «همهٔ قالب‌ها مرکزی‌اند و هسته را رشد می‌دهند» با یک نصب جزیره‌ای در تضاد است: نصب on-prem از رشد هسته بی‌خبر می‌ماند | بخش ۹.۵-۳ |
| **۳** | **شبکهٔ اسناد بین‌سازمانی** (§۸.۵ پلهٔ ۱) | «یک فاکتور یک بار ثبت می‌شود» فرض می‌کند دو طرف روی **یک** پایگاه داده‌اند. نصب on-prem وارش و نصب ابری آتیلیس دو پایگاه داده‌اند | برای نصب on-prem، طرف مقابلِ بیرون از همان نصب **همیشه پلهٔ ۲** است (بخش ۹.۵-۴) |

### ۹.۵-۲ `ai-hub` on-prem — سنجش محلی، تسویه بعدی

`ai-print` امروز دو سرویس است: `ai-print` (Next) و `ai-print-api` (Nest، پورت ۴۰۱۰)،
هر دو در `docker-compose.dev.yml` و `docker-compose.prod.yml`. پس بسته‌بندی on-prem‌اش
همان کاری است که برای `etebar` شده — کار جدید نیست.

**قاعده‌ای که باید در فاز ۰ بسته شود: `AiQuotaCounter` هرگز به ابر ما وابسته نباشد.**
شمارنده محلی است، سقف محلی اعمال می‌شود، و `UsageRecord` به‌صورت دسته‌ای به ابر ما
sync می‌شود **وقتی و اگر** شبکه بود — برای صورتحساب و گزارش شریک (D4)، نه برای اعمال سقف.

```
نصب on-prem وارش
  smart-org ──HTTP──> ai-hub (همان شبکهٔ داخلی)
                        ├─ AiQuotaCounter   ← محلی، اعمال سقف آفلاین
                        ├─ UsageRecord      ← محلی، منبع حقیقت
                        └─ ارائه‌دهندهٔ مدل  ← تنها نقطه‌ای که اینترنت می‌خواهد
                             │
                    sync دسته‌ای (اختیاری، تأخیری) ──> ابر ما: صورتحساب + گزارش شریک
```

اثر روی اسکیمای بخش ۸: `UsageRecord` به دو ستون نیاز دارد که در آن‌جا ننوشته‌ام چون
این تصمیم بعد از نوشتنش رسید — **`syncedAt DateTime?`** و **`installationId String?`**.
بدون `installationId`، رکوردهای چند نصب on-prem بعد از sync قابل تفکیک نیستند.

**و یک تناقض واقعی که فقط سعید می‌تواند حل کند (ش۱۳):** §۵ بریف می‌گوید «اولویت با
کلیدهای ماست تا سازمان اصلاً درگیر اشتراک AI نشود». on-prem یعنی کلید ما داخل
سرور مشتری می‌نشیند. سه گزینه، هر سه هزینه دارند:

| گزینه | هزینه |
|---|---|
| کلید ما روی سرور مشتری، رمزنگاری‌شده | کلید عملاً از ساختمان ما خارج شده. `TenantProviderConfig.apiKey` از قبل AES-256-GCM است ولی رمزِ رمزگشایی هم آن‌جاست |
| proxy باریک: on-prem فقط به دروازهٔ ابری ما می‌زند، کلید پیش ما می‌ماند | همان وابستگی ابری که ت۸ می‌خواست نباشد. با قطعی اینترنت، AI می‌خوابد (بقیهٔ محصول کار می‌کند) |
| Ollama محلی برای کارهای سبک + ابر برای سنگین | «مشارکت محاسباتی» §۵ عملاً همین است. مدل ضعیف‌تر، ولی بدون وابستگی. `AGENT_FARM.md` §۷ نقش Ollama را از قبل دارد |

پیشنهاد من گزینهٔ سوم به‌عنوان پیش‌فرض on-prem و گزینهٔ دوم به‌عنوان ارتقای اختیاری
است — ولی این تصمیم تجاری است نه فنی.

### ۹.۵-۳ قالب‌های مرکزی در نصب جزیره‌ای

اسکیما از قبل آماده است و فقط یک سازوکار توزیع کم دارد: `Template` + `TemplateVersion`
+ `BusinessCategoryTemplate` **نسخه‌دار**‌اند و `WorkspaceTemplateOverride` فقط یک
وصله است. پس بستهٔ قالب می‌تواند مثل مهاجرت دیتابیس منتشر شود — دقیقاً همان الگویی که
`deploy-kit/native/db-migrations/` با فایل‌های `01_…sql` تا `07_…sql` دارد:

```
بستهٔ قالب نسخهٔ N  →  فایل seed امضاشده  →  ai-hub/رسانهٔ آفلاین  →  نصب on-prem
                                                    ↓
                        وصله‌های محیط کاری دست‌نخورده می‌مانند (baseVersion هشدار می‌دهد)
```

`WorkspaceTemplateOverride.baseVersion` که در بخش ۴ گذاشتم دقیقاً برای همین است:
بعد از به‌روزرسانی، هر وصله‌ای که روی نسخهٔ قدیمی نوشته شده علامت می‌خورد.
**تعهد آبان وارش همین است** (قالب + سندسازی)، پس این مسیر انتشار یک قابلیت فاز ۱
است، نه فاز ۲.

### ۹.۵-۴ شبکهٔ اسناد وقتی دو نصب جدا هستند

قاعدهٔ صریحی که باید در فاز ۰ بنشیند تا بعداً مهاجرت نشود:

> **پلهٔ ۱ فقط درون یک نصب معنا دارد.** طرف مقابلی که محیط کاری‌اش روی نصب دیگری
> است، از نگاه این نصب **پلهٔ ۲** است (`EXTERNAL_SYSTEM`) — حتی اگر آن نصب هم مال ما
> باشد. اتصال دو نصب، همان قرارداد پلهٔ ۲ است، نه یک حالت چهارم.

این تصمیم `PartyTier` را از سه‌مقداری خارج نمی‌کند و همین زیباست: اتصال ابر↔on-prem
هیچ کد جدیدی نمی‌خواهد، فقط `deliveryChannel="webhook"` و `externalDocumentRef` را
می‌خواهد — همان چیزی که سؤال ش۵ منتظر جوابش است. **یعنی ش۵ با فرض on-prem از یک
سؤال آینده به یک سؤال فاز ۰ ارتقا پیدا می‌کند.**

### ۹.۵-۵ چک‌لیست «هیچ وابستگی فقط‑ابری» برای اسکیمای بخش ۴

| جزء | on-prem؟ | یادداشت |
|---|---|---|
| `Workspace`/`Membership`/`Document`/`Task` | ✅ | فقط Postgres |
| `Attachment` | ✅ | MinIO محلی، از قبل در compose on-prem `etebar` هست |
| `Notification` کانال `sms`/`bale`/`eitaa` | ⚠️ | اینترنت می‌خواهد. کانال `in-app` باید همیشه کار کند و پیش‌فرض باشد |
| `Template` مرکزی | ⚠️ | بخش ۹.۵-۳ |
| `WorkspaceAiTenantLink` | ✅ با ai-hub محلی | بخش ۹.۵-۲ |
| `Partner` + گزارش شریک | ❌ | گزارش شریک ذاتاً مرکزی است — سؤال ش۸ |
| `DocumentParty` پلهٔ ۱ بین دو نصب | ❌ | با قاعدهٔ ۹.۵-۴ حل می‌شود |

---

## ۱۰. راستی‌آزمایی — خروجی `preflight.sh`

```
$ ./scripts/ops/preflight.sh --paths '…۱۶ مسیر…' \
    --new 'packages/core/database/prisma/smart-org/schema.prisma,docs/smart-org/notes/data-model-extraction.md' \
    --export 'packages/core/auth/index.ts:createAuthOptions' \
    --export 'packages/core/ui/components/common/coming-soon.tsx:ComingSoon' \
    --export 'packages/core/ui/components/common/coming-soon.tsx:SampleDataNotice' \
    --port 3019

PREFLIGHT PASS — 22 checks, 0 failures.
```

مسیرهای تأییدشده: پنج اسکیمای Prisma · `apps/payroll/config/branding.ts` ·
`apps/etebar/lib/db.ts` · `apps/mizban/lib/db.ts` · `apps/etebar/app/api/health/route.ts` ·
`packages/core/auth/index.ts` · `packages/core/ui/components/common/coming-soon.tsx` ·
`docs/core/architecture/FEATURE_PACKAGES.md` · `docs/shaback/PACKAGES.md` ·
`docs/core/DATABASE_MIGRATIONS.md` · `packages/core/database/prisma.config.mizban.ts` ·
`docker/postgres/init-databases.sh`.

---

## ۱۱. سؤال‌های باز — نتوانستم از مخزن‌ها جواب بدهم

| # | سؤال | چرا حالا لازم است |
|---|---|---|
| **ش۱** | **منبع حقیقت: دیتابیس یا فایل مارک‌داون؟** `اسناد/استراتژی/داشبورد-عملیات.md` بند ۲ یک «قاعدهٔ غیرقابل‌نقض» دارد که با سند n‌طرفهٔ §۸.۵ ناسازگار است (بخش ۰-۳). اگر دیتابیس منبع شود، ویرایش از اوبسیدینِ گوشی می‌شکند — که صریحاً دلیل آن تصمیم بود | این تصمیم هر خط اسکیما را عوض می‌کند. بعد از فاز ۱ غیرقابل‌برگشت است |
| **ش۲** | آیا `smart-org` جایگزین `apps/ops` می‌شود یا کنارش زندگی می‌کند؟ سند داشبورد محل کد را `apps/ops` تعیین کرده و ۶ فاز نوشته | اگر جایگزین است، فازهای آن سند باید به `docs/smart-org/` منتقل و سند قدیم منسوخ شود |
| **ش۳** | جدول واحدها (§۴ بریف، 🔴) — `enum OrgUnit` در اسکیما با ۱۲ مقدار نوشته شد. کدام‌ها در فاز ۱ واقعاً وجود دارند؟ | `OrgUnit` در ۵ جدول به کار رفته؛ تغییرش بعداً یک migration است |
| **ش۴** | **نقش‌های طرف در هر نوع سند** (`DocumentType.partyRoles`). از نمونه درآمد: کارفرما · مجری · سفارش‌دهنده · شریک · سرمایه‌گذار · واگذارکننده · گیرندهٔ لایسنس · نماینده · دانشگاه · خریدار · فروشنده. فهرست کامل است یا کم دارد؟ برای هر نوع سند، **کدام نقش‌ها تأییدشان الزامی است؟** | `approvalRequired` تعیین می‌کند سند کی `FINALIZED` می‌شود — قلب §۸.۵ |
| **ش۵** | **payload پلهٔ ۲ — ارتقا به سؤال فاز ۰.** «سند مستقیم به سیستم او ارسال می‌شود» — با چه قالبی؟ JSON اختصاصی ما، یا یک استاندارد (مثلاً صورت‌حساب الکترونیکی مؤدیان)؟ و آیا شناسهٔ سند در سیستم مقابل برمی‌گردد؟ | بدون جواب، `DocumentParty.externalDocumentRef` را ننوشتم. **و با فرض on-prem وارش، این دیگر یک سؤال آینده نیست:** طبق قاعدهٔ ۹.۵-۴، اتصال نصب on-prem وارش به نصب ابری آتیلیس **همین** قرارداد است. یعنی اولین مشتری پولی، اولین مصرف‌کنندهٔ پلهٔ ۲ است |
| **ش۶** | پله‌های AI و سقف هر پله (🔴 بریف §۵). `AiQuota.limitRial` نوشته شد چون قرارداد فروش «سقف با مبلغ مشخص» می‌گوید — ولی خود پله‌ها عدد ندارند | فاز ۱ باید سقف را اعمال کند؛ بدون عدد، فقط مکانیزم ساخته می‌شود نه محصول |
| **ش۷** | **درصد یا سهم شریف چقدر است و روی چه محاسبه می‌شود؟** §۸ می‌گوید «چون درصد و گزارش پول در میان است، از فاز ۱ در مدل ببینید». من فقط `Partner` + انتساب گذاشتم، **بدون** مدل کمیسیون | اگر درصد روی «درآمد وصول‌شده» باشد به `Installment.paidAmount` گره می‌خورد؛ اگر روی «مبلغ قرارداد» باشد به `Document.totalAmount`. این دو جدول متفاوتند |
| **ش۸** | فروش on-premise هم باید به شریک منتسب شود (§۸ صریح گفته). ولی یک استقرار on-prem **دیتابیس جدا** دارد و رکورد `Workspace`‌اش پیش خود مشتری است. گزارش شریک این را چطور می‌بیند؟ | `DeploymentKind` را گذاشتم ولی مسیر گزارش‌گیری از on-prem حل‌نشده است. **با فرض on-prem بودن وارش، این از «یک حالت لبه» به «حالت اصلی اولین مشتری پولی» تبدیل شد.** تنها کانال بازگشتی‌ای که تا اینجا طراحی شده، sync رکوردهای مصرف AI است (`UsageRecord.installationId`) — که فقط AI را می‌پوشاند، نه فروش را |
| **ش۹** | «مشارکت محاسباتی» (§۵) — آیا سرور مشتری فقط برای **خودش** کار می‌کند یا واقعاً به دریای مشترک اضافه می‌شود؟ حالت دوم یعنی دادهٔ یک مشتری روی سخت‌افزار مشتری دیگر پردازش می‌شود | اثر حقوقی و قراردادی دارد، نه فقط فنی. در فاز ۱ مدل نکردم |
| **ش۱۰** | **دامنه و نام پکیج محیط کاری در core.** پیشنهاد: `packages/core/workspace` + `packages/core/ui/components/workspace/`، با نام `@atlas/workspace` نه `@atlas/tenant` (چون `Tenant` در `ai-print` معنای دیگری دارد — بخش ۹-۵). و آیا دامنه باید **کل** فهرست B4 شبک را بپوشاند (شامل صفحات `members`/`teams`) یا فقط سوییچر + گارد در فاز ۰؟ | اگر کمتر از فهرست B4 ساخته شود، شبک بعداً دوباره خودش می‌نویسد و کپی دوم متولد می‌شود. اگر بیشتر ساخته شود، فاز ۰ کش می‌آید |
| **ش۱۳** | **کلید AI در نصب on-prem.** §۵ می‌گوید «اولویت با کلیدهای ماست»؛ on-prem یعنی کلید ما داخل سرور مشتری. سه گزینه با هزینه‌هایشان در بخش ۹.۵-۲ فهرست شده (کلید روی سرور مشتری · proxy باریک به ابر ما · Ollama محلی + ابر برای سنگین) | تصمیم تجاری است نه فنی، ولی اسکیما و بسته‌بندی on-prem هر دو به آن گره‌اند. وارش اولین موردش است |
| **ش۱۴** | **انتشار قالب مرکزی به نصب on-prem** (بخش ۹.۵-۳): بستهٔ seed امضاشده روی رسانهٔ آفلاین، یا pull از ابر ما وقتی شبکه بود؟ و چه کسی تصمیم می‌گیرد یک نصب on-prem ارتقا بگیرد — ما یا مشتری؟ | تعهد آبان وارش **همین** است (قالب + سندسازی). بدون مسیر انتشار، هر به‌روزرسانی قالب یک سفر به محل مشتری است |
| **ش۱۱** | دو نسخهٔ متفاوت «قرارداد منشی-کارشناس فروش» در نمونه هست (`تیم/02-…/قرارداد/` و `اسناد/منابع-انسانی/قراردادها/`) و `CLAUDE.md` می‌گوید «کدام معتبر است هنوز مشخص نشده». در محصول، **کدام رکورد نسخهٔ معتبر است** وقتی یک سند دو جا زندگی می‌کند؟ | مستقیماً سؤال `DocumentLink(SUPERSEDES)` در برابر `DocumentRevision` است — بخش ۱-۱ الف |
| **ش۱۲** | «پرسنل مشتری با گوشی» در برابر «کنسول اپراتور ما» — کدام اول؟ (🔴 بریف §۶، جدول §۱۰ ردیف ۷). D7 فقط گفت تلاش موبایل جدا نداریم، نه اینکه کدام مخاطب اول است | روی ترتیب کارت‌های فاز ۱ اثر دارد، نه روی اسکیما — ولی قبل از نوشتن pack لازم است |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۷/۰۱
