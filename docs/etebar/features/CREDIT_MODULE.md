# سامانه اعتبار — کلید فعال/غیرفعال (credit-module-toggle)

منشأ: درخواست سعید ۱۴۰۵/۰۸/۰۹ (ETB-M7). تعاونی گاز فعلاً فقط بخش‌های غیر اعتبار را می‌خواهد.
تصمیم‌ها و کارت‌ها: [`../tasks/credit-module-toggle/PACK.md`](../tasks/credit-module-toggle/PACK.md).
سیستم «به‌زودی»: [`docs/core/COMING_SOON.md`](../../core/COMING_SOON.md) — اینجا تکرار نمی‌شود.

## ۱. کلید

`creditModule.enabled` (`SystemSetting`، گروه `creditModule` «سامانه اعتبار»، boolean) — پیش‌فرض **`false`**،
چون تعاونی گاز امروز اعتبار ندارد. بی migration: با `ensureSystemSettings` در اولین `GET /api/settings` upsert می‌شود.
تب مدیریت: `/dashboard/settings` ← «سامانه اعتبار» (`credit-module-form.tsx`).

## ۲. قاعدهٔ نقش

خاموش ⇒ **فقط `SUPER_ADMIN`** صفحه‌ها و APIها را می‌بیند و استفاده می‌کند؛ هر نقش دیگر (شامل `ADMIN`/`OPERATOR` و
اعضا) «به‌زودی» و API بسته می‌گیرد (تصمیم سعید). روشن ⇒ هیچ قفلی. یک تابع خالص، یک جا:
`isCreditLockedFor(role, enabled)` در `apps/etebar/lib/credit-module/rules.ts` — هیچ‌جا شرط نقش دوباره نوشته نشود.
سمت سرور: `isCreditModuleEnabled()` / `isCreditLocked(user)` / `creditModuleDisabledResponse()` در `lib/credit-module/index.ts`.

## ۳. دامنهٔ قفل

| سگمنت `app/dashboard/` | آیتم منو |
|---|---|
| `credits` · `purchase-requests` · `introductions` · `introduction-requests` · `installments` · `settlements` | اعتبارات · خریدهای اعتباری · معرفی‌نامه‌ها · — · اقساط · تسویه حساب |
| `suppliers` · `contracts` · `promotions` | فروشگاه‌ها · قراردادها · تبلیغات |

⚠️ **پاسخ سعید (۱۴۰۵/۰۸/۰۹):** فروشگاه‌ها، قراردادها و تبلیغات **هم** قفل می‌شوند — برخلاف پیش‌فرض اولیهٔ مدیر
(سؤال باز ۱، بسته شد). **قفل نمی‌شوند:** `revenues`، `expenses`، `reports/financial`، `shares`، `my-shares`،
`personnel`، `overview` و بقیه — حسابداری خود تعاونی و سهام، نه اعتبار.

## ۴. سه نقطهٔ اعمال

| نقطه | چگونه |
|---|---|
| صفحه | یک `layout.tsx` به‌ازای هر سگمنت (۹ فایل) به‌جای `{children}` یک `<ComingSoon variant="page">` رندر می‌کند؛ صفحه ۲۰۰ می‌ماند (نه ۴۰۴/redirect). متن مشترک: `lib/credit-module/content.ts` |
| سایدبار | `creditModule: true` روی آیتم در `config/menu.ts` ⇒ همان مسیر `buildItemDisabled` (نشان «به زودی»)؛ مقدار از `CreditModuleProvider` |
| API | بسته به `CREDIT_MODULE_DISABLED` (HTTP ۴۰۳، «سامانه اعتبار فعلاً فعال نیست.») برای همهٔ جز `SUPER_ADMIN`؛ شامل پنج API عضو (`credit-summary`، `purchase-requests` و `/active`، `introduction-requests`، شاخهٔ عضو `credits`) و بقیهٔ routeهای سگمنت‌ها |

**متن «به‌زودی» (قطعی، سعید):** «این بخش به‌زودی در دسترس قرار می‌گیرد. سامانه اعتبار تعاونی در حال آماده‌سازی است.»
(بر متن اولیهٔ PACK §۷ مقدم است). `expectedSprint` عمداً داده نمی‌شود.

## ۵. دکمهٔ سوم هیروی لندینگ

فقط برای واردشده. خاموش ⇒ «سامانه اعتبار — به‌زودی» (غیرقابل‌کلیک). روشن ⇒ `landingCreditAction` (ترتیب ارزیابی همین):

| وضعیت | `action` | دکمه |
|---|---|---|
| آخرین `APPROVED` + `availableCredit > 0` | `PURCHASE` | «خرید اعتباری» |
| آخرین `APPROVED` + `availableCredit <= 0` | `INSTALLMENTS` | «نمایش اقساط» |
| `APPROVED` ندارد، `PENDING`/`FINANCIAL_REVIEW` دارد | `FOLLOW_UP` | «پیگیری درخواست اعتبار» (تأیید سعید) |
| وگرنه | `REQUEST` | «درخواست اعتبار» |

`availableCredit` از `getCreditSummary` می‌آید (فرمول بازنویسی نشد). **هیچ عددی به کلاینت نمی‌رود** — فقط enum،
در فیلد `credit` ی `GET /api/session/landing` (مکانیزم: [`SESSION_AREA.md`](../../core/auth/SESSION_AREA.md)).

## ۶. تله‌هایی که واقعاً خوردیم

- **ترجمهٔ `atlasUi.comingSoon`:** بی آن `<ComingSoon>` متن **انگلیسی** نشان می‌دهد و typecheck نمی‌گیرد (کلیدها در `i18n/messages/{fa,en}.json`).
- **گیت نقش صفحه‌ای نبود:** این سگمنت‌ها هیچ گیت نقش سمت سرور نداشتند؛ `layout.tsx` تنها گیت صفحه‌ای‌شان است.
- **ترتیب گیت API:** گیت کلید باید **بالاتر** از گیت نقش موجود بنشیند، وگرنه نقش غیرمجاز ۴۰۳ ی عادی می‌گیرد و کد `CREDIT_MODULE_DISABLED` هرگز دیده نمی‌شود.

## ۷. وضعیت سؤال‌های PACK §۱۰

| # | موضوع | وضعیت |
|---|---|---|
| ۱ | دامنهٔ قفل (فروشگاه/قرارداد/تبلیغات) | بسته — قفل می‌شوند (§۳) |
| ۲ | درخواست بی‌جواب | بسته — «پیگیری درخواست اعتبار» |
| ۳ | صفحه‌های اعتبار عضو‌محور | بسته — فاز بعدی، جدا |
| ۴ | متن «به‌زودی» | بسته — متن سعید (§۴) |

## ۸. کار بعدی

صفحه‌های اعتبار **عضو‌محور وجود ندارند**: هر چهار مقصد دکمهٔ سوم (`/dashboard/credits`، `/dashboard/introduction-requests/new`،
`/dashboard/installments`) صفحهٔ مدیریتی‌اند و آیتم‌های منوی `PERSONNEL` `disabled` ⇒ **پیش از روشن‌کردن کلید یک فاز جدا لازم است**
(پاسخ سعید: پس از «سهام من»). تا آن‌وقت کلید خاموش بماند.
