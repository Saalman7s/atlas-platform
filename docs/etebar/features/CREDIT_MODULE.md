# سامانه اعتبار — کلید فعال/غیرفعال (credit-module-toggle)

> ETB-M7/M9، ۱۴۰۵/۰۸/۰۹. تصمیم‌ها و جدول‌ها: [`../tasks/credit-module-toggle/PACK.md`](../tasks/credit-module-toggle/PACK.md).
> سیستم «به‌زودی» (مرجع، تکرار نمی‌شود): [`docs/core/COMING_SOON.md`](../../core/COMING_SOON.md).

## ۱. کلید

`SystemSetting` با کلید **`creditModule.enabled`**، گروه `creditModule`، پیش‌فرض **`false`** (`lib/constants/settings.ts`؛ تب «سامانه اعتبار» در تنظیمات). پیش‌فرض خاموش است چون صفحه‌های اعتبارِ عضومحور هنوز وجود ندارند (§۷) و تعاونی نباید قابلیتی را که کار نمی‌کند تبلیغ کند. خواندن: `isCreditModuleEnabled()` در `lib/credit-module/index.ts` (بی ردیف در دیتابیس = خاموش).

## ۲. قاعدهٔ نقش

روشن ⇒ هیچ نقشی قفل نیست. **خاموش ⇒ فقط `SUPER_ADMIN` می‌بیند و استفاده می‌کند** (تصمیم سعید ۱۴۰۵/۰۸/۰۹؛ `ADMIN`/`OPERATOR` هم قفل می‌شوند). تنها منبع: `isCreditLockedFor(role, enabled)` در `lib/credit-module/rules.ts` — شرط نقش را جای دیگر دوباره ننویسید.

## ۳. دامنهٔ قفل

| سگمنت `app/dashboard/` | صفحه‌ها |
|---|---|
| `credits/` | ۸ |
| `purchase-requests/` | ۳ |
| `introductions/` | ۵ |
| `introduction-requests/` | ۲ |
| `installments/` | ۳ |
| `settlements/` | ۲ |
| `suppliers/` · `contracts/` · `promotions/` | قفل (پاسخ سعید: «فروشگاه‌ها/تأمین‌کنندگان»، «قراردادها»، «تبلیغات» هم) |

**قفل نمی‌شوند:** `revenues` · `expenses` · `reports/financial` (حسابداری خودِ تعاونی، نه اعتبار) · `shares` · `my-shares` · `personnel` · `overview` · بقیه.

## ۴. سه نقطهٔ اعمال

1. **صفحه:** `layout.tsx` ی هر سگمنت بالا (`isCreditLocked` ⇒ «به‌زودی»). این سگمنت‌ها قبلاً گیت نقش سمت سرور نداشتند؛ این `layout`ها تنها گیت صفحه‌ای‌شان هستند.
2. **سایدبار:** `creditModule: true` روی آیتم‌های `config/menu.ts`؛ قفل ⇒ نشان «به‌زودی».
3. **API:** `creditModuleDisabledResponse()` ⇒ ۴۰۳ با `code: 'CREDIT_MODULE_DISABLED'` برای routeهای عضو (`personnel/me/credit-summary`، `purchase-requests`، `introduction-requests`، `credits` POST عضو) و بقیهٔ routeهای زیر سگمنت‌ها.

## ۵. دکمهٔ سوم هیرو لندینگ (برای عضو واردشده)

`GET /api/session/landing` فیلد `credit` دارد: `{ enabled: false }` یا `{ enabled: true, action }`. **فقط enum — هیچ عدد (`availableCredit`/`monthlyLimit`/`currentDebt`) به کلاینت نمی‌رود.** خاموش یا غیرعضو ⇒ هیچ پرس‌وجوی اعتباری زده نمی‌شود؛ هیرو برای عضو، دکمهٔ غیرقابل‌کلیک «سامانه اعتبار — به‌زودی» نشان می‌دهد.

| ترتیب ارزیابی | `action` | دکمه |
|---|---|---|
| آخرین `APPROVED` دارد و `availableCredit > 0` | `PURCHASE` | خرید اعتباری |
| آخرین `APPROVED` دارد و `availableCredit <= 0` | `INSTALLMENTS` | نمایش اقساط |
| `APPROVED` ندارد، `PENDING`/`FINANCIAL_REVIEW` دارد | `FOLLOW_UP` | پیگیری درخواست اعتبار |
| وگرنه | `REQUEST` | درخواست اعتبار |

منطق: `landingCreditAction` در `rules.ts`؛ ورودی از `getCreditSummary` (فرمول اعتبار بازنویسی نشده).

## ۶. تله‌هایی که واقعاً خوردیم

- (الف) بی ترجمهٔ `atlasUi.comingSoon` در `fa.json`/`en.json`، متن **انگلیسی** دیده می‌شود و typecheck نمی‌گیردش.
- (ب) این سگمنت‌ها هیچ گیت نقش سمت سرور نداشتند؛ `layout.tsx` تنها گیت صفحه‌ایِ آن‌هاست.
- (پ) گیت API باید **بالاتر** از گیت نقش موجود بنشیند، وگرنه کد `CREDIT_MODULE_DISABLED` هرگز دیده نمی‌شود.

## ۷. کار بعدی

صفحه‌های اعتبارِ عضومحور وجود ندارند؛ هر چهار مقصد دکمهٔ هیرو امروز صفحهٔ مدیریتی‌اند (`config/landing.ts`، `session.credit`). **پیش از روشن‌کردن کلید یک فاز جدا لازم است** (پاسخ سعید: فاز بعدی، پس از «سهام من»).

## ۸. سؤال‌های باز PACK §۱۰

هیچ‌کدام باز نیست: ۱) دامنه — قفل شود (بالا) · ۲) درخواست بی‌جواب ⇒ «پیگیری درخواست اعتبار» تأیید شد · ۳) صفحه‌های عضو ⇒ فاز بعدی · ۴) متن «به‌زودی» عیناً تأیید شد.
