-- تغییر وسط‌کار سعید روی کارت ۱ (۱۴۰۵/۰۷/۰۴، پس از اعمال migration قبلی همین کارت):
-- Organization.chartVariant باید String? باشد نه enum ChartVariant. یک کدینگ استاندارد
-- واقعی از نصب زندهٔ «تدبیر» رسیده و به‌عنوان نسخهٔ چهارم می‌آید، به‌علاوهٔ نسخه‌های بعدی —
-- enum یعنی هر نسخهٔ تازه یک migration بخواهد؛ همان استدلال ت۶ (SubsidiaryType.key
-- عمداً String است) اینجا هم برقرار است.
--
-- 🔴 هیچ سازمانی هنوز chartVariant تنظیم نکرده (ستون همین چند دقیقه پیش در migration
-- قبلی اضافه شد و پیش‌فرضش NULL است) — این تبدیل نوع هیچ دادهٔ واقعی را از دست نمی‌دهد.
--
-- این یک migration جداگانه است، نه ویرایش migration قبلی (که با psql دستی اجرا و با
-- `prisma migrate resolve --applied` ثبت شده بود): ویرایش یک migration.sql بعد از ثبت
-- checksum آن دقیقاً همان drift‌ای می‌سازد که این کارت با migration دوگانهٔ
-- «phase7_payments_shift» گرفتارش شد (بند «مهم» ۲ کارت را ببینید) — این کارت آن تله را
-- دوباره برای نشست بعدی نمی‌سازد.

ALTER TABLE "Organization" DROP COLUMN IF EXISTS "chartVariant";
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "chartVariant" TEXT;

DROP TYPE IF EXISTS "ChartVariant";
