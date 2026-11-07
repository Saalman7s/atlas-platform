-- کارت ۲۰ (BZR-M29 → BZR-M30، از ردیف ۲ کارت ۱۷): ستون `@default` سه مبلغ قاعدهٔ
-- قیمت فروش روی `Organization` همچنان اعداد تومانیِ پیش از کارت ۰۱/۱۵ بودند —
-- ۱۰۰٬۰۰۰/۵٬۰۰۰/۱۰٬۰۰۰ — درحالی‌که `lib/pricing/pricing-settings.ts`
-- (`DEFAULT_SELL_PRICING_SETTINGS`) از ۱۴۰۵/۰۸/۱۰ ریالی است: ۱٬۰۰۰٬۰۰۰/۵۰٬۰۰۰/۱۰۰٬۰۰۰.
-- سازمان تازه‌ساز قبل از این migration ستون را با عدد تومانی می‌گرفت و فرم تنظیمات
-- همان عدد را نشان می‌داد — ۱۰ برابر کوچک‌تر از نرخ واقعی.
--
-- فقط `SET DEFAULT` — بدون `UPDATE`: سازمان‌های موجود مقدار صریح خودشان را دارند
-- (کارت ۰۲ همهٔ مقادیر موجود را قبلاً ×۱۰ کرد)؛ این migration فقط رفتار *سازمان تازه*
-- را عوض می‌کند. `Category.pricingThreshold/pricingStepBelow/pricingStepAtOrAbove`
-- عمداً نادیده‌اند — nullable هستند و از ابتدا `@default` نداشتند (ارث‌بری یعنی
-- `NULL`، نه یک عدد ثابت).
--
-- spec: docs/bazaar/tasks/rial/PACK.md، docs/bazaar/tasks/rial/cards/20.md

ALTER TABLE "Organization" ALTER COLUMN "pricingThreshold" SET DEFAULT 1000000;
ALTER TABLE "Organization" ALTER COLUMN "pricingStepBelow" SET DEFAULT 50000;
ALTER TABLE "Organization" ALTER COLUMN "pricingStepAtOrAbove" SET DEFAULT 100000;
