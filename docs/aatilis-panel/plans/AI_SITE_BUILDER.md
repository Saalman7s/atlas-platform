# پلن مهاجرت — سایت‌ساز هوش مصنوعی (wp-builder)

> **مبدأ:** `/home/saeed/projects/wp-builder` (کیت راه‌اندازی سایت «گروه مالی آرکا»)
> **مقصد:** `packages/aatilis/ai-site` + `packages/aatilis/wp-cli` + `apps/aatilis-panel`
> **تاریخ تدوین:** ۱۴۰۵/۰۶/۱۲
> **فرایند پایه:** [`../../core/playbook/MIGRATE_EXISTING.md`](../../core/playbook/MIGRATE_EXISTING.md)
>
> ⚠️ **معماری سایت‌ساز AI از قبل تصمیم‌گیری و مستند شده** در
> [`../../onboarding-uzify/architecture/OVERVIEW.md`](../../onboarding-uzify/architecture/OVERVIEW.md)
> (بخش‌های «لایهٔ AI کجا زندگی می‌کند» تا «تأمین‌کنندهٔ مدل»).
> **این سند معماری جدید نمی‌سازد** — فقط می‌گوید دارایی‌های `wp-builder` چطور داخل آن
> معماریِ از قبل تصمیم‌گرفته‌شده می‌نشینند.

---

## ۰. شکافی که باید صادقانه نامیده شود

| | |
|---|---|
| **آنچه هست** | یک provisioner قطعی و idempotent برای **یک** سایت مشتری (گروه مالی آرکا): `provision.sh` ۱۹۰ خطی + `site.config.json` ۶۶ خطی + کتابخانهٔ Elementor JSON |
| **آنچه می‌خواهیم** | سایت‌ساز سبک wix — کاربر کسب‌وکارش را توصیف می‌کند، AI سایت را بالا می‌آورد |
| **فاصله** | سه پله، نه یک پله (بخش ۳) |

این شکاف عیب پروژهٔ مبدأ نیست — پروژه دقیقاً همان کاری را که برایش تعریف شده بود
درست انجام داده و در `CLAUDE.md` خودش نوشته: «در فاز بعد به‌عنوان یک پکیج طراحی در
aatilis-panel استفاده شود». ولی **برآورد کار باید بر پایهٔ فاصلهٔ واقعی بسته شود، نه
بر پایهٔ «کد آماده است، فقط منتقلش کن»**.

---

## ۱. اندازه‌گیری مبدأ — ۳۰۲MB، ولی ارزش در جای دیگری است

| بخش | اندازه | سرنوشت |
|---|---|---|
| `provision.sh` | ۱۹۰ خط bash | **پورت می‌شود** → `packages/aatilis/wp-cli` |
| `site.config.json` | ۶۶ خط | **الگوی schema می‌شود** → ورودی JSON مدل (بخش ۴) |
| `packages/library/arka-pages/*.json` | ۱۰ صفحهٔ Elementor | **دارایی اصلی** → اولین قالب کتابخانه |
| `packages/library/woodmart-base-config/*.json` | هدر، فوتر، پاپ‌آپ، تنظیمات قالب | **دارایی اصلی** |
| `packages/library/woodmart-base-config/README.md` | **۳۹۱ خط دانش سخت‌به‌دست‌آمده** | **به کد و تست تبدیل می‌شود** (بخش ۵) |
| `packages/arka/` (mu-plugin + brand.css) | کوچک | الگوی «تزریق برند» → پارامتریک می‌شود |
| `content/*.html` | ۵ صفحه | مختص آرکا — فقط به‌عنوان نمونهٔ محتوا |
| `assets/duplicator/*.zip` | بخش عمدهٔ ۳۰۲MB | ⚠️ **منتقل نمی‌شود** — بخش ۷ |
| `assets/social-logos/`, `assets/brand/` | چند مگابایت | لوگوهای شبکه‌های ایرانی **منتقل می‌شوند** (بخش ۵.۶) |
| `SESSION_HANDOFF.md` | ۱۴۹ خط | فایل موقت بین‌سشنی — منتقل نمی‌شود، فقط نکات باقی‌مانده‌اش استخراج شود |

> **دارایی واقعی این پروژه کد نیست، دانش و دیتاست:** ۱۴ فایل JSON قالب + ۳۹۱ خط
> تلهٔ ثبت‌شدهٔ Elementor/WoodMart که هرکدام با ساعت‌ها دیباگ واقعی به‌دست آمده‌اند.

---

## ۲. آنچه از قبل در اطلس هست و **نباید** دوباره ساخته شود

این مهم‌ترین بخش این سند است. پنل امروز چیزهایی دارد که `wp-builder` با Docker محلی
شبیه‌سازی می‌کرد:

| نیاز `wp-builder` | معادل تست‌شدهٔ موجود در پنل |
|---|---|
| بالا آوردن وردپرس با Docker | `lib/site-provision.ts` — provisioning واقعی روی aaPanel، **end-to-end تست‌شده** (AAT-03) |
| اجرای `wp` cli | `lib/ssh-client.ts` + `executeSSHCommand` — همان مسیری که فایل‌منیجر و backup با آن کار می‌کنند |
| نصب قالب/افزونه | `AaPanelClient` متدهای `WpTheme`/`WpPlugin` |
| بکاپ قبل از تغییر پرخطر | `services/backup-service.ts` — backup و restore واقعی تست‌شده (AAT-04) |
| انتقال نهایی با Duplicator Pro | مسیر ۳ (Migration) در uzify — همان `backup-service` در جهت معکوس |
| مدیریت فایل سایت | فایل‌منیجر کامل با Monaco (AAT-02) |
| پرداخت و فاکتور | `@aatilis/zibal` + `DesignOrder` |

> **پس `docker-compose.yml`، `provision.sh` به‌عنوان اسکریپت، و مسیر Duplicator هیچ‌کدام
> منتقل نمی‌شوند.** فقط *منطق* داخل `provision.sh` (ترتیب دستورهای WP-CLI و پارامترها)
> پورت می‌شود.

---

## ۳. سه پله — و اینکه AI پلهٔ سوم است، نه اول

معماری تصمیم‌گرفته‌شدهٔ uzify می‌گوید: **«قالب انتخاب می‌شود، تولید نمی‌شود»** و
**«خروجی مدل = JSON با schema، نه دستور شل»**. این دو تصمیم، پله‌بندی زیر را تحمیل می‌کنند:

```
پله ۳ — AI:   brief کسب‌وکار ──▶ SiteSpec (JSON با Zod) + محتوای فارسی + انتخاب قالب
                                              │
پله ۲ — Applier: SiteSpec ──▶ allowlist دستورهای WP-CLI روی SSH ──▶ سایت واقعی
                                              │
پله ۱ — Library: قالب‌ها به‌صورت داده (Elementor JSON + تنظیمات + هدر/فوتر)
```

**پله‌های ۱ و ۲ کل ارزش `wp-builder` را جذب می‌کنند و هیچ AI ای لازم ندارند.** پله ۲ به
تنهایی یعنی «کاربر قالب را انتخاب می‌کند و سایتش در چند دقیقه بالا می‌آید» — که
همین الان یک محصول قابل فروش است (`DesignPackage` موجود).

پله ۳ فقط ورودی پله ۲ را تولید می‌کند. اگر پله‌های ۱ و ۲ درست ساخته شوند، پله ۳
کوچک است؛ اگر برعکس شروع شود، AI چیزی برای اعمال کردن ندارد.

---

## ۴. ✅ تصمیم بسته شد: مسیر الف — Elementor + WoodMart

> این بخش قبلاً 🔴 بود. در ۱۴۰۵/۰۶/۱۲ بسته شد. **باز نکنید.**

**لایسنس هر دو محصول unlimited است** (سعید)، پس تعارضی که این بخش را مسدود کرده بود
وجود ندارد: نصب روی سایت مشتری و دادن به‌روزرسانی مجاز است.

| | معماری uzify می‌گفت | تصمیم نهایی |
|---|---|---|
| قالب | «۳ تا ۵ قالب بلاک فارسی‌پسند و RTL» | **Elementor + WoodMart** — چون کتابخانهٔ آرکا امروز موجود، تست‌شده و فارسی است |

**ولی شرط معماری سر جایش می‌ماند و در فاز ۱ رعایت شد:** لایهٔ applier باید در برابر
نوع قالب agnostic بماند — `SiteSpec` هیچ مفهوم Elementor در خودش ندارد و مترجمِ
«SiteSpec → Elementor» یک adapter قابل‌تعویض است. اگر روزی به قالب بلاک رفتیم، فقط
adapter عوض می‌شود نه کل زنجیره.

> این شرط را در فاز ۲ هم نگه دار: هر بار وسوسه شدی مفهوم Elementor را وارد `SiteSpec`
> کنی، یعنی داری مرز را می‌شکنی.

---

## ۵. ۳۹۱ خط دانش که باید به کد و تست تبدیل شود، نه README

`packages/library/woodmart-base-config/README.md` پنج تلهٔ قطعی ثبت کرده که هرکدام با
دیباگ واقعی به‌دست آمده‌اند. **در پورت، هرکدام باید یک تابع کتابخانه‌ای + یک تست شوند**،
وگرنه دفعهٔ بعد دوباره کشف می‌شوند:

| # | تله | تبدیل به |
|---|---|---|
| ۱ | `wp post meta update --format=json` مقدار `_elementor_data` را به آرایهٔ سریالایزشدهٔ PHP تبدیل می‌کند، نه رشتهٔ JSON — سایت درست رندر می‌شود ولی export/دیباگ بعدی می‌شکند | `updateElementorData()` که **هرگز** `--format=json` نمی‌زند + تست روی خروجی خام دیتابیس |
| ۲ | `json_encode` بدون `JSON_UNESCAPED_UNICODE \| JSON_UNESCAPED_SLASHES` متن فارسی را escape می‌کند | همان تابع، فلگ‌ها ثابت + تست با رشتهٔ فارسی |
| ۳ | فیلدهای تصویر هم `id` دارند هم `url` و **`id` برنده می‌شود** — جایگزینی `url` بی‌اثر است | `replaceMedia()` که `id` را هم به‌روز می‌کند + تست |
| ۴ | ویرایش بازگشتی درخت `_elementor_data` حین mutate باعث stack overflow می‌شود (واقعاً رخ داد) | الگوی دو-گذره: اول pass فقط-خواندنی برای یافتن مسیر، بعد جایگزینی مستقیم با اندیس + تست روی درخت تودرتو |
| ۵ | ویجت `wd_infobox` هیچ کنترل لینکی ندارد؛ باید در `container` با `html_tag:"a"` پیچیده شود | `wrapWithLink()` + تست |

**اضافه بر این‌ها، سه ویجت HTML خام** (ویدئوی هیرو، آیکون‌های شبکه‌های اجتماعی ایرانی)
که README خودش گفته «اولین کاندیدهای تبدیل به کامپوننت استاندارد»اند. آیکون‌های
روبیکا/ایتا/بله/سروش/گپ در `assets/social-logos/` **باید منتقل شوند** — ویجت بومی
`wd_social_buttons` پلتفرم‌های ایرانی را پشتیبانی نمی‌کند و این SVGها جای دیگری نیستند.

---

## ۶. ✅ لایسنس — حل شد، و یک زیرساخت آماده هم دارد

**لایسنس Elementor Pro و WoodMart از نوع unlimited است.** عرضهٔ عمومی مسدود نیست.

و یک نکتهٔ عملیاتی که باید در فاز ۲ استفاده شود: سعید از قبل روی سرور
**`updates.uzify.ir`** را راه انداخته — به‌روزرسانی افزونه‌های تجاری **یک بار** آنجا
دانلود می‌شود و بقیهٔ سایت‌ها از همان تغذیه می‌کنند، نه اینکه هر سایت جدا دانلود کند.

**پس applier فاز ۲ نباید افزونهٔ تجاری را از منبع رسمی دانلود کند.** باید از همان
کانال داخلی بگیرد. جزئیات این سازوکار و برنامهٔ جذبش در سند خواهر:
[`WP_LOCALIZATION.md`](./WP_LOCALIZATION.md) بخش ۷.۴.

---

## ۷. آنچه عمداً منتقل نمی‌شود

| مورد | چرا |
|---|---|
| `assets/duplicator/*.zip` (~۲۸۰MB) | اسنپ‌شات سایت آرکاست، نه دارایی محصول. اگر لازم شد جای درستش MinIO است نه گیت |
| `docker-compose.yml` + `provision.sh` به‌عنوان اسکریپت | پنل provisioning واقعی روی aaPanel دارد (بخش ۲) |
| `content/*.html` | محتوای مختص آرکا |
| `SESSION_HANDOFF.md` | فایل موقت بین‌سشنی؛ خودش نوشته «وقتی تمام شد پاکش کن» |
| `packages/library/woodmart-lawyer-demo/raw/` | خروجی خام دمو، انگلیسی. اگر لازم شد از خود وودمارت دوباره درمی‌آید |

### ✅ بررسی شد — اسکریپت‌های موقت از دست رفتند، ولی چیزی از محصول کم نشد

در فاز ۰ چک شد: کانتینر `arka_wp` هنوز بالاست ولی `/tmp/build_service_pages.php` و
`/tmp/wrap_with_link.php` **دیگر نیستند** (کانتینر بین آن نشست و حالا بازساخته شده).

**ولی این بلاکر نیست** — چون *خروجی* آن اسکریپت‌ها حفظ شده است: هر پنج صفحهٔ خدمات
به‌صورت JSON نهایی در `packages/library/arka-pages/` هستند
(`accounting-services` · `tax-services` · `financial-consulting` ·
`business-financial-solutions` · `arka-academy`). کتابخانه به خروجی نیاز دارد، نه به
اسکریپت سازنده. آنچه واقعاً از دست رفت، منطق *تولید* آن صفحات از صفر است — که در مسیر
جدید (SiteSpec + applier) اصلاً بازتولید نمی‌شود.

> درس برای دفعهٔ بعد: هر اسکریپتی که خروجی ماندگار تولید می‌کند، **قبل از پایان نشست**
> باید از کانتینر بیرون بیاید. `/tmp` کانتینر جایی برای نگه‌داری نیست.

---

## ۸. معماری هدف

```
packages/aatilis/
├── wp-cli/                    🆕 لایهٔ allowlist دستورهای WP-CLI روی SSH
│   ├── src/commands/          # فقط: post, option, menu, theme, plugin, media
│   ├── src/elementor/         # پنج تابع بخش ۵ + تست‌هایشان
│   └── src/escape.ts          # هیچ رشتهٔ مدل مستقیم وارد شل نمی‌شود
│
└── ai-site/                   🆕 پشت feature flag AATILIS_AI_SITE_ENABLED
    ├── src/templates/         # پله ۱ — کتابخانهٔ قالب به‌صورت داده
    │   └── arka-corporate/    # اولین قالب، از wp-builder
    ├── src/spec/              # SiteSpec + schema های Zod
    ├── src/apply/             # پله ۲ — SiteSpec → WP-CLI (adapter المنتور)
    └── src/generate/          # پله ۳ — brief → SiteSpec (متن، provider + fallback)

apps/aatilis-panel/            ✏️ UI ویزارد + mount پکیج پشت flag
packages/core/database/prisma/aatilis/  ✏️ مدل‌های بخش ۹
```

---

## ۹. گپ اسکیما

`DesignPackage` امروز مدلِ **سفارش خدمت انسانی** است (`deliveryDays`, `revisions`,
`adminNotes`, `dueDate`) — نه مدل قالب خودکار. برای پله‌های ۱ تا ۳ لازم است:

```prisma
model SiteTemplate {           // 🆕 پله ۱ — قالب به‌عنوان داده
  slug           String  @unique      // "arka-corporate"
  name           String
  businessTypes  String[]             // برای انتخاب توسط AI
  themeSlug      String               // "woodmart"
  requiredPlugins String[]
  previewUrl     String?
  storageKey     String               // بستهٔ JSON در MinIO
  isActive       Boolean @default(true)
}

model SiteBuild {              // 🆕 پله ۲ — هر اجرای ساخت
  siteId         String
  templateId     String
  spec           Json                 // SiteSpec اعتبارسنجی‌شده
  status         BuildStatus          // QUEUED|RUNNING|SUCCEEDED|FAILED
  appliedSteps   Json                 // چه دستورهایی واقعاً اجرا شد — برای rollback
  error          String? @db.Text
}

model AiConversation { ... }   // 🆕 از قبل در معماری uzify تصمیم‌گیری شده
model AiMessage      { ... }   //     scope شده به siteId
```

> `appliedSteps` اختیاری نیست: قانون معماری uzify می‌گوید هر عمل نویسنده باید تأیید
> بگیرد و عملیات پرخطر backup خودکار داشته باشد. بدون ثبت اینکه چه اجرا شده، نه تأیید
> معنا دارد نه بازگشت.

---

## ۹.۵ وضعیت فاز ۰ — ✅ انجام شد (۱۴۰۵/۰۶/۱۲)

`packages/aatilis/wp-cli` ساخته و تست شد.
تأیید مستقل: `pnpm --filter @aatilis/wp-cli build` و `test` هر دو پاک، **۴۸ تست**.

> 🔴 **این پکیج هنوز کامیت نشده** — بخش «کار فوری» پایین.

### پنج تله → پنج تست

هر تله‌ای که در بخش ۵ فهرست شده بود، حالا یک تابع و یک تست دارد که اگر تله برگردد
قرمز می‌شود:

| # | تله | تابع | چطور گرفته می‌شود |
|---|---|---|---|
| ۱ | `--format=json` ساختار `_elementor_data` را می‌شکند | `update-elementor-data.ts` | assert می‌کند دستور **هرگز** `--format=json` ندارد، و payload ذخیره‌شده با `[{` شروع می‌شود نه `a:` |
| ۲ | escape شدن یونیکد و اسلش | `encode.ts` | متن فارسی خام می‌ماند، `\/` تولید نمی‌شود |
| ۳ | `id` تصویر بر `url` می‌چربد | `replace-media.ts` | یک تست عمداً روش ساده‌لوحانه (فقط `url`) را شبیه‌سازی می‌کند و نشان می‌دهد `id` کهنه می‌ماند |
| ۴ | mutate حین پیمایش بازگشتی → stack overflow | `tree.ts` | درخت واقعی ۴ سطحی + یک درخت مصنوعی **۵۰٬۰۰۰ سطحی** که الگوی قدیمی را می‌ترکاند |
| ۵ | `wd_infobox` کنترل لینک ندارد | `wrap-with-link.ts` | هر پنج کارت خدمات واقعی را دوباره می‌پیچد و با `services.json` تولیدی **برابری ساختاری کامل** می‌گیرد |

به‌علاوه `escape.test.ts` (رفت‌وبرگشت واقعی bash، شامل یک اثبات اجرای تزریق) و
`commands.test.ts` برای شش سازندهٔ دستور مجاز.

### نکات معماری که تثبیت شد

- **fixtureها دادهٔ تولیدی واقعی‌اند** — از `arka-pages/services.json` و `about.json`
  کپی شده‌اند، نه نمونهٔ ساختگی. تست‌ها روی شکل واقعی Elementor اجرا می‌شوند.
- **`CommandRunner` نقطهٔ تزریق است** (`src/runner.ts`) — پکیج اصلاً به SSH/`ssh2`
  دست نمی‌زند؛ پنل `executeSSHCommand` موجود خودش را به آن adapt می‌کند. یعنی این
  پکیج بدون هیچ زیرساختی قابل تست است، و همان چیزی است که ۴۸ تست را ممکن کرد.

---

## ۹.۶ وضعیت فاز ۱ — ✅ انجام شد

`packages/aatilis/ai-site` ساخته و تست شد. تأیید مستقل:
`pnpm install`، `pnpm --filter @aatilis/ai-site build`، `pnpm --filter @aatilis/ai-site test`
هر سه پاک — **۲۴ تست**، شامل 🎯 **آزمون طلایی** روی هر ۱۴ فایل (۱۰ صفحه +
هدر/فوتر/پاپ‌آپ/تنظیمات قالب).

### چطور کار می‌کند

- **استخراج، نه بازنویسی دستی.** `scripts/extract-arka-template.mjs` (ابزار توسعهٔ
  یک‌باره، در ران‌تایم پکیج نیست) هر ۱۴ فایل JSON مبدأ را برنامه‌ای می‌گردد و هر مقدار
  قابل‌پارامتری (رنگ برند، لینک/تلفن/شبکهٔ اجتماعی، رسانه، متن) را با یک placeholder
  `{{path.to.value}}` جایگزین می‌کند؛ مقدار اصلی را عیناً (کپی برنامه‌ای، نه تایپ
  دستی فارسی) در دادهٔ spec تولیدشده ذخیره می‌کند. این یعنی برابری `applyTemplate ===
  فایل اصلی` به‌ساخت تضمین است، نه به شانس تایپ درست فارسی.
- **`SiteSpec` (`src/spec/schema.ts`, Zod)** هیچ مفهوم Elementor ندارد — فقط
  `brand`/`contact`/`social`/`pages`/`menu`/`media`/`content`. `content` یک
  bag عمومی `content[fileKey][fN]` است (کلید موضعی، نه نام معنایی دستی) —
  دلیلش در همان فایل مستند است.
- **`applyElementorTree` (`src/apply/elementor-adapter.ts`)** دو ابزار را ترکیب
  می‌کند: موتور جایگزینی generic خودش (`substitute`, برای رنگ/متن/لینک — روی هر
  شکل JSON کار می‌کند، نه فقط `_elementor_data`) + **`replaceMediaInTree` از
  `@aatilis/wp-cli`** برای رسانه (تلهٔ «id بر url می‌چربد» را دقیقاً همین‌جا حل
  می‌کند). `encodeElementorData` همان تابع استاندارد سریالایز است که آزمون طلایی
  رویش مقایسه می‌کند.
- **`wrapWithLink`/`findNodePath`/`getNodeAtPath` از wp-cli** در
  `src/apply/service-links.ts` به‌کار رفته‌اند (با تست مجزا) — نه در مسیر آزمون
  طلایی، چون کارت‌های خدمات آرکا همین الان به‌صورت ایستا در قالب wrap شده‌اند و
  فقط href‌شان پارامتری است. `attachServiceLinks` برای فاز بعد/قالب بعدی است: جایی
  که تعداد کارت خدمت به کسب‌وکار بستگی دارد، نه ثابت ۵ تاست.

### چند پارامتر استخراج شد

| نوع | تعداد |
|---|---|
| متن (عنوان/زیرنویس/بدنه/دکمه/...) | ۵۱۱ |
| رسانه (id+url) | ۲۷ |
| لینک (صفحهٔ داخلی/تلفن/شبکهٔ اجتماعی) | ۴۳ |
| رنگ برند | ۳۴ |
| **جمع** | **۶۱۵** |

### چه چیزی عمداً hardcoded ماند

- **`#FFFFFF`** (۱۶۶ مورد) — اکثراً استفادهٔ ساختاری (متن سفید روی پس‌زمینهٔ تیره)
  نه برند؛ پارامتری‌کردنش بدون تفکیک معنایی گمراه‌کننده بود.
  **`#B8935F`** (سایهٔ هاور طلایی، ۱۱ مورد) در `site.config.json` تعریف نشده —
  یک shade مشتق‌شده که در فاز ۲ باید یا مدل شود یا از رنگ اصلی محاسبه شود.
  چند رنگ تزیینی یک‌باره (`#0a0a0a`, `#1E2E4A`, `#F9F9F9`, ...) هم hardcoded ماندند.
- **سه ویجت HTML خام** (ویدئوی هیرو، آیکون‌های SVG شبکه‌های اجتماعی فوتر/پاپ‌آپ) —
  دقیقاً همان‌هایی که README مبدأ «کاندیدهای تبدیل به کامپوننت استاندارد» خوانده
  بود؛ کاملاً hardcoded ماندند (URL ویدئوی هیرو هم — با اینکه همان ویدئو جای دیگری
  به‌عنوان `media.intro` پارامتری شده، این یک نسخهٔ دوم/مستقل داخل HTML خام است و
  اگر `media.intro` عوض شود این یکی به‌صورت خودکار sync نمی‌شود).
- **هدر و تنظیمات قالب وودمارت**: فقط فیلدهای هویتی واقعی (لوگو، اینفوباکس تلفن،
  `menu_id`، رنگ/فونت اصلی و ثانویه، کپی‌رایت) پارامتری شدند؛ صدها سوییچ/اسلایدر
  ساختاری وودمارت (ارتفاع هدر، رفتار sticky، منوی موبایل، رنگ حاشیهٔ RGBA، …)
  عمداً بیرون از scope ماندند — این‌ها پیکربندی قالب‌اند، نه هویت کسب‌وکار.
- **لینک اعتبار فوتر** (`https://aatilis.ir`, «طراحی و توسعه توسط آتیلیس») عمداً
  hardcoded ماند — اعتبار آژانس، نه پارامتر کسب‌وکار.
- **`copyrights`** تنظیمات قالب یک رشتهٔ یکپارچه پارامتری شد (نه تجزیه به
  نام‌برند/سال/جمله)؛ فاز بعد اگر خواست سال را جدا کند باید تجزیه‌اش کند.
- **دو مسیر ثبت رسانه** برای همان تصویر گاهی هم‌زمان دیده شد (یک ویجت با
  attachment id واقعی، ویجت دیگر با `id:""` و فقط URL) — این دو در `spec.media`
  یکی نشدند (کلید جدا گرفتند)، چون deduplicate کردنشان نیازمند شناخت معنایی
  فراتر از فاز ۱ بود.
- **`title`/`role` صفحات در `arkaSpec.pages`** فعلاً از کلید صفحه ساخته می‌شوند
  (مثلاً `home`→`"home"`) نه عنوان واقعی فارسی — چون هیچ placeholder ای به آن‌ها
  ارجاع نمی‌داد، برای آزمون طلایی بی‌اثر بود؛ فاز ۲/۳ (UI و AI) باید این‌ها را با
  عنوان واقعی پر کند.

---

## ۹.۷ وضعیت فاز ۲ — ✅ انجام شد (۱۴۰۵/۰۶/۱۵)

اسکیما (`SiteTemplate`/`SiteBuild`/`BuildStatus`، migration
`20260904081358_add_site_template_and_build`)، بارگذاری قالب در MinIO
(`packages/aatilis/ai-site/scripts/seed-arka-template.ts` با `@atlas/s3`)،
applier زنده (`src/apply/site-builder.ts` + `wp-commands.ts`)، اتصال
`CommandRunner` به `executeSSHCommand` پنل (`apps/aatilis-panel/lib/wp-cli.ts`)،
و UI انتخاب قالب (`dashboard/sites/[id]/build`) — همه ساخته و **روی aaPanel
لپ‌تاپ با یک سایت واقعی تست شدند**: `arka-test-p2.aatilis.ir` از UI پنل ساخته
شد، قالب انتخاب شد، و صفحهٔ اصلی + پنج صفحهٔ خدمات + منو + فوتر واقعاً در
مرورگر (نه فقط JSON) درست رندر شدند — معیار ت۷.

### پنج مشکل واقعی محیط که فقط با تست زنده پیدا شدند

هیچ‌کدام از این‌ها با تست/typecheck قابل کشف نبودند — دقیقاً همان تلهٔ ت۷.

| # | مشکل | علامت | راه‌حل |
|---|---|---|---|
| ۱ | `/usr/local/bin/wp` روی aaPanel لپ‌تاپ مجوز اجرا نداشت (`-rw-r--r--`) | هر دستور `wp` با `Permission denied` رد می‌شد | `chmod +x` — مشکل محیط، نه کد (با تأیید کاربر رفع شد) |
| ۲ | مسیر پیش‌فرض staging افزونهٔ تجاری (`/root/premium`) برای کاربر `www` قابل traverse نبود (`/root` mode ۵۵۰) | خطای گمراه‌کنندهٔ wp-cli: «Invalid slug provided» به‌جای خطای permission | پیش‌فرض `stagedZipAssetSource` به `/www/premium` (۷۵۵، قابل traverse) تغییر کرد |
| ۳ | نصب/فعال‌سازی `elementor-pro` به ionCube Loader نیاز دارد که روی این سرور نصب نیست | `Script error: the ionCube Loader for PHP needs to be installed` | بررسی شد که **هیچ ویجتی در این قالب** به Elementor Pro نیاز ندارد (همه `wd_*` بومی وودمارت یا Elementor رایگان)؛ از `requiredPlugins` حذف شد |
| ۴ | ساخت دوباره (retry) صفحات/منو را idempotent نمی‌ساخت | صفحات با پسوند `-2` تکراری ساخته می‌شدند، آیتم‌های منو دوبار اضافه می‌شدند | `findPostIdBySlug`/`findMenuIdByName`+`clearMenuItems`/`isThemeInstalled`/`isPluginInstalled` در `wp-commands.ts` — همه‌چیز find-or-skip |
| ۵ | `wp rewrite flush --hard` هشدار «Regenerating a .htaccess file requires special configuration» می‌داد و `.htaccess` را خالی می‌گذاشت | هر URL با پرمالینک زیبا (`/about/`, `/accounting-services/`) با ۴۰۴ **سطح وب‌سرور** رد می‌شد (حتی قبل از رسیدن به PHP) — با اینکه `AllowOverride All` درست تنظیم بود | `ensureWordPressHtaccess()` بلوک استاندارد mod_rewrite وردپرس را مستقیم می‌نویسد (محتوای ۱۰۰٪ ثابت، هیچ ورودی مدل/کاربر در آن نیست) |

### تصمیم‌های معماری این فاز

- **applier در `packages/aatilis/ai-site` می‌ماند، نه پنل** — `site-builder.ts`
  دانش WoodMart/Elementor (نام گزینه‌های `whb_header_<ID>`/`xts-woodmart-options`،
  الگوی دوفازی footer/popup) را نگه می‌دارد؛ پنل فقط `CommandRunner` را وصل
  می‌کند (`lib/wp-cli.ts`، ~۲۰ خط).
- **مشکل دوفازی footer/popup**: `xts-woodmart-options` مقادیر `footer_html_block`/
  `popup_html_block` را به‌صورت **ID پست مبدأ** hardcode دارد. چون این دو
  `cms_block` روی سایت جدید با ID تازه ساخته می‌شوند، applier اول آن‌ها را
  می‌سازد، بعد قبل از نوشتن theme-settings مقدارشان را با ID واقعی پچ می‌کند.
  `default_header` (`whb_header_713597`) این مشکل را ندارد چون آن یک option
  key ثابت است، نه چیزی که وردپرس per-install تخصیص بدهد.
  توضیح کامل در کامنت بالای `site-builder.ts`.
- **`woodmart-child` از `requiredPlugins` (باگ فاز ۱) به `themeSlug` +
  `parentThemeSlug: 'woodmart'` منتقل شد** — چایلدتم، پلاگین نیست؛ `wp plugin
  install` رویش fail می‌شد.
- **عنوان واقعی صفحات** (`arkaSpec.pages[key].title`) پر شد — ۵ صفحهٔ ناوبری
  از عنوان‌های ساده (مثل provision.sh مبدأ) و ۵ صفحهٔ خدمات از H1 واقعی هر
  صفحه (استخراج‌شده از `services.json`/هر صفحه، نه دستی تایپ‌شده).
- **UI فاز ۲ فقط `arkaSpec` ثابت را اجرا می‌کند** (`loadTemplateAssets` در
  `app/api/ai-site/builds/route.ts`) — فاز ۳ (AI: brief → SiteSpec) هنوز نیست؛
  این یک hardcode آگاهانهٔ MVP است، نه فراموشی.
- **پیشرفت ساخت لحظه‌ای (per-step) در دیتابیس نوشته نمی‌شود** —
  `appliedSteps` فقط در پایان کل فرایند (موفق یا ناموفق) یک‌جا ذخیره می‌شود؛
  UI هر ۳ ثانیه poll می‌کند ولی تا پایان کامل هیچ‌چیز نمی‌بیند. برای ساختی که
  دقیقه‌ها طول می‌کشد، بهبود بعدی روشن است: نوشتن step-by-step (نیاز به
  callback از `buildSite` به caller).
- **دو `SiteTemplate` که این فاز عمداً پیاده نکرد**: `AiConversation`/`AiMessage`
  (فاز ۴) و pipeline بومی‌سازی افزونهٔ تجاری (`updates.uzify.ir`، هنوز TODO —
  `stagedZipAssetSource` یک stopgap دستی است، نه اتصال واقعی).

---

## محیط تست زنده — تأییدشده در دسترس (۱۴۰۵/۰۶/۱۲)

**هیچ فازی دیگر نباید با «محیط تست نداریم» عقب بیفتد.** چهار گزینه موجود است؛
ترتیب اولویت:

| # | محیط | برای چه | نکته |
|---|---|---|---|
| ۱ | **aaPanel روی لپ‌تاپ سعید** | ✅ **پیش‌فرض همهٔ تست‌ها** | سریع، محلی، بدون ریسک؛ همان API که پنل با آن حرف می‌زند |
| ۲ | سرور aaPanel واقعی | تأیید نهایی پیش از عرضه | همان که AAT-03/AAT-04 رویش end-to-end تست شدند |
| ۳ | کانتینر `arka_wp` | ⚠️ **فقط خواندنی** | سایت زندهٔ مشتری است — چیزی رویش ننویس |
| ۴ | بلاک `wordpress` در `docker-compose.dev.yml` (پورت `8090`) | تست مخزن به‌روزرسانی | برای سایت‌ساز باید zip پولی رویش نصب شود |

> برای هر جریانی که در آن کاربر «سایتش بالا می‌آید»، معیار قبولی **باز شدن واقعی
> صفحه در مرورگر** است، نه سبز بودن تست — تلهٔ ت۷ در
> [`PITFALLS.md`](../../core/playbook/PITFALLS.md).

---

## ۱۰. فازبندی

| فاز | خروجی | معیار تمام‌شدن | مدل پیشنهادی |
|---|---|---|---|
| **۰** ✅ | `packages/aatilis/wp-cli` — allowlist + پنج تابع Elementor **با تست** | ✅ انجام شد — ۴۸ تست سبز. جزئیات: بخش ۹.۵ (کامیت `11377ab7`) | Sonnet 5 / high |
| **۱** ✅ | کتابخانهٔ قالب: `packages/aatilis/ai-site` — ۱۴ فایل JSON آرکا پارامتری‌شده + `SiteSpec` (Zod) + `applyTemplate` | ✅ انجام شد — 🎯 آزمون طلایی سبز روی هر ۱۴ فایل (۲۴ تست). جزئیات: بخش ۹.۶. بارگذاری در MinIO/`SiteTemplate` (Prisma) هنوز نشده — فاز ۲ | Sonnet 5 / high |
| **۲** ✅ | پله ۲ — applier زنده + اسکیمای بخش ۹ + بارگذاری قالب در MinIO + UI انتخاب قالب در پنل | ✅ انجام شد — سایت واقعی (`arka-test-p2.aatilis.ir`) از UI پنل ساخته شد و صفحهٔ اصلی+۵ صفحهٔ خدمات+منو+فوتر در مرورگر درست رندر شدند. جزئیات: بخش ۹.۷ (پنج مشکل محیطی واقعی + راه‌حل هرکدام) | Sonnet 5 / high |
| **۳** | پله ۳ — brief → SiteSpec با provider متنی + fallback | AI برای سه کسب‌وکار متفاوت SiteSpec معتبر بدهد؛ خروجی از Zod رد شود | Sonnet 5 / high |
| **۴** | دستیار AI هر سایت (تب `dashboard/sites/[id]`) | طبق قانون تأیید و backup خودکار معماری uzify | Sonnet 4.6 / medium |
| **۵** | قالب دوم و سوم | ثابت می‌کند لایهٔ applier واقعاً agnostic است | Sonnet 4.6 / medium |

**فاز ۱ آزمون طلایی دارد و همان چیزی است که ریسک پورت را حذف می‌کند** — دقیقاً مثل
دیفِ صفرِ سند خواهر.

---

## ۱۱. مراجع

| موضوع | سند |
|---|---|
| **معماری تصمیم‌گرفته‌شدهٔ سایت‌ساز AI** | [`../../onboarding-uzify/architecture/OVERVIEW.md`](../../onboarding-uzify/architecture/OVERVIEW.md) |
| مرز برند پنل/Uzify و white-label | [`../PRODUCT_STRATEGY.md`](../PRODUCT_STRATEGY.md) |
| وضعیت واقعی ماژول‌های پنل | [`../ROADMAP.md`](../ROADMAP.md) · [`../features/MODULES.md`](../features/MODULES.md) |
| فرایند پایهٔ مهاجرت | [`../../core/playbook/MIGRATE_EXISTING.md`](../../core/playbook/MIGRATE_EXISTING.md) |
| پرامپت و انتخاب مدل | [`../../core/playbook/PROMPTS.md`](../../core/playbook/PROMPTS.md) |
| پروژهٔ خواهر (بومی‌سازی وردپرس) | [`WP_LOCALIZATION.md`](./WP_LOCALIZATION.md) |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۱۵ — پس از فاز ۲ (applier زنده، تست شده روی سایت واقعی؛ بخش ۹.۷)
