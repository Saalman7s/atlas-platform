-- بازطراحی ۱۴۰۵/۰۶/۱۹ (سعید): فرمول از سند مستقل و نام‌دار به ویژگی محصول («ترکیب
-- محصولات») تبدیل شد — هر محصول حداکثر یک ترکیب فعال دارد.
--
-- 🔴 دادهٔ Recipe در همهٔ سازمان‌های dev (از جمله aaween) خالی است — این migration
-- هیچ داده‌ای را از دست نمی‌دهد. اگر production روزی داده داشت، پیش از این migration
-- باید یکتاسازی دستی انجام شود (چند فرمول برای یک محصول ادغام/حذف شود)، چون
-- UNIQUE جدید چنین ردیف‌هایی را رد می‌کند.

-- Category: فلگ «قابل‌تولید» — دسته‌هایی مثل «مواد بسته‌بندی» / «ظروف برگشتی و
-- تجهیزات» در فهرست ترکیب محصولات نمی‌آیند. پیش‌فرض true تا هیچ دستهٔ موجودی بی‌صدا
-- از فهرست نیفتد.
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "isProducible" BOOLEAN NOT NULL DEFAULT true;

-- Recipe: name اختیاری شد (دیگر در UI گرفته نمی‌شود)، isActive حذف شد (یکتایی روی
-- outputProductId جای «فرمول جایگزین غیرفعال» را می‌گیرد).
ALTER TABLE "Recipe" ALTER COLUMN "name" DROP NOT NULL;
ALTER TABLE "Recipe" DROP COLUMN IF EXISTS "isActive";

-- یکتایی از نام به کالای خروجی منتقل شد: هر محصول حداکثر یک ترکیب.
DROP INDEX IF EXISTS "Recipe_organizationId_name_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Recipe_organizationId_outputProductId_key"
  ON "Recipe"("organizationId", "outputProductId");
