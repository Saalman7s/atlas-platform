# AI Print Platform — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md) (فعال) و [`tasks/FINAL_MVP_TASKS.md`](./tasks/FINAL_MVP_TASKS.md) (تسک‌های فاز ۵). این پلتفرم **MVP قوی و solid** داره — گپ اصلی باقی‌مانده لایه‌ی i18n و چند نکته‌ی edge-case مستنداتیه.

## ✅ تکمیل‌شده

| بخش | جزئیات |
|---|---|
| زیرساخت/Backend | Docker build پایدار در production، مایگریشن idempotent، `@prisma/ai-print-client` مشترک بین API/Frontend |
| ماشین وضعیت سفارش | `PENDING → PROCESSING → PREVIEW_READY → PAID → PRINT_READY → COMPLETED` + شاخه‌های `FAILED`/`CANCELLED` |
| مدیریت Tenant | ایجاد/ویرایش/حذف تنانت از داشبورد، تولید خودکار API token |
| تنظیمات Provider per-tenant | ذخیره‌ی رمزنگاری‌شده‌ی کلید API (AES-256-GCM)، override مخصوص هر تنانت، endpoint تست اتصال |
| Model Tier (standard/premium) | انتخاب در UI، ضریب قیمت، اعمال از طریق `premiumModel` در `TenantProviderConfig` |
| یکپارچه‌سازی WooCommerce | فیلد محصول native (انتخاب سرویس + تیر + آپلود عکس)، قیمت‌گذاری سبد خرید، checkout → سفارش → پرداخت → PAID → workflow تحویل، webhook |
| استاندارد پاسخ API | همه‌ی endpointها با فرمت `{ success, data }` |
| داشبورد فرانت | Layout مترونیک Demo8، صفحات Dashboard/Orders/Jobs/Providers/Tenants، DataGrid با صفحه‌بندی/فیلتر/تاریخ جلالی، صفحه‌ی جزئیات سفارش (تب Overview/Jobs/Files/History)، فرم سفارش جدید، RTL + تاریخ جلالی، جستجو/فیلتر سفارشات |
| نمودار و آنالیز | نمودار سری‌زمانی سفارشات (۳۰ روز، recharts)، نمودار مصرف provider |

## 🔲 کار بعدی

### اولویت ۱ — گپ‌های بلوکر
- **راه‌اندازی i18n واقعی** — `app/i18n-provider.tsx` فعلاً فقط `DirectionProvider` خالیه، بدون `fa.json`/`en.json`. کامپوننت‌های `@atlas/ui` در این اپ فارسی نشون نمی‌دن. باید مثل ۳ اپ دیگه (etebar/payroll/mizban) راه‌اندازی بشه.
- **ریسک زیرساخت ImageMagick** — `docker/prod/Dockerfile.api` نصب صریح `imagemagick` نداره؛ تبدیل CMYK→TIFF به `convert` وابسته‌ست که وابستگی مستندنشده به base image رجیستری خصوصیه. باید یا اضافه بشه یا ریسک صریحاً پذیرفته و مستند بشه.
- **Fallback خاموش provider موک** — هر سه provider (`openai`, `gemini`, `gapgpt`) بدون کلید API خاموشانه به موک fallback می‌کنن، بدون خطا/هشدار به کاربر. در production یعنی سفارش مشتری بدون کلید تنانت با داده‌ی synthetic پردازش می‌شه (گمراه‌کننده). نیاز به تصمیم صریح: fail-fast یا graceful-degrade، per provider.

### اولویت ۱.۵ — قابلیت جدید (پیشنهادی، در انتظار تأیید)
- **کارت ویزیت کسب‌وکارها** — [`features/BUSINESS_CARD.md`](./features/BUSINESS_CARD.md) · سمت کاربر در شبک ([`F12`](../../../shaback/docs/enhancements/FEATURE_PROPOSALS.md)). ماشین وضعیت فعلی بدون تغییر جواب می‌دهد و `services[]`/`serviceType` رشته‌ی آزادند، پس `business_card` مهاجرت اسکیما نمی‌خواهد. کار اصلی یک سرویس رندر **برداری** جدید (`card-render`) است — سه ابزار فعلی `image-pipeline` برای کارت جواب نمی‌دهند (`print-margins` حاشیه‌ی سفید می‌زند، `cmyk-converter` کنترل TAC ندارد، `svg-rasterizer` فقط PNG می‌دهد). **زنجیره‌ی رندر از ۱۴۰۵/۰۶/۰۵ به‌صورت ابزار پایتون ساخته و روی سه کار واقعی تأیید شده** ([`aatilis_ops/tools/`](../../../aatilis_ops/tools/README.md)) — پس این فاز پورت منطقِ اثبات‌شده است نه کشف دوباره. باقی‌مانده‌ی ناشناخته: اندازه‌گیری متن فارسی با شکل‌دهی. **دو بلوکر بالا مستقیماً این فیچر را تهدید می‌کنند:** ریسک باینری‌های ایمیج (اینجا Inkscape/Ghostscript/poppler/فونت فارسی) و fallback خاموش provider موک (مشتری پول بدهد و طرح synthetic بگیرد).

### اولویت ۲ — نکات متوسط
- **تأیید GapGPT premium model در production** — علامت‌گذاری ✅ کامل شده ولی فقط `openai`/`gemini` end-to-end تست شدن؛ workflow کامل GapGPT (تنانت مدل premium انتخاب می‌کنه → job از اون استفاده می‌کنه) مستقیماً در production تأیید نشده.
- **همگام‌سازی پلاگین وردپرس با سرویس‌های TS** — منبع حقیقت دوگانه: `SERVICE_CATALOG` (TS) و `ProductFields::SERVICES` (PHP) — sync دستیه، اضافه‌کردن سرویس جدید نیاز به تغییر هر دو فایل داره.
- **استراتژی چرخش کلید رمزنگاری** — `deployment/CHECKLIST.md` بند ۷ هشدار می‌ده «بعد از تنظیم `AIPP_ENCRYPTION_KEY` هرگز عوضش نکن، کلیدهای provider موجود decrypt نمی‌شن» ولی رویه‌ی چرخش/رمزنگاری مجدد مستند نیست.

## ✅ sync شد (در همین بروزرسانی)

- **[`features/TENANT_MANAGEMENT.md`](./features/TENANT_MANAGEMENT.md)** و **[`features/PROVIDER_SETTINGS.md`](./features/PROVIDER_SETTINGS.md)** headerشون «🔲 TODO» بود در حالی که `TASKS.md`/`FINAL_MVP_TASKS.md` تأیید می‌کنن هر دو کامل پیاده‌سازی شدن — header هر دو به ✅ اصلاح شد.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۰۵
