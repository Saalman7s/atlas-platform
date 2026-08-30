-- اصلاح کلید خارجی Shift.closedById به ON DELETE SET NULL (رابطهٔ closedBy در اسکیما اختیاری است).
--
-- ⚠️ چرا این فایل شرطی است: این migration را Prisma خودکار ساخت و با ساعت همان لحظه
-- (۱۰:۳۹:۲۸) نام‌گذاری کرد، ولی جدول "Shift" در migration دست‌نویس
-- `20260829220000_phase7_payments_shift` ساخته می‌شود که نامش دیرتر مرتب می‌شود.
-- روی دیتابیس‌های موجود ترتیب واقعی اجرا درست بود، ولی هر نصب تازه (که migrationها را
-- به ترتیب نام replay می‌کند) این‌جا با «relation "Shift" does not exist» می‌شکست —
-- یعنی نصب روی هر ماشین جدید ناممکن بود. تغییر نام پوشه تاریخچهٔ نصب‌های موجود را
-- خراب می‌کند، پس به‌جایش خود SQL شرطی شد: اگر جدول هنوز نیست بی‌صدا رد می‌شود، و
-- `20260829220000` خودش کلید خارجی را از همان اول با SET NULL می‌سازد.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema = 'public' AND table_name = 'Shift') THEN
    ALTER TABLE "Shift" DROP CONSTRAINT IF EXISTS "Shift_closedById_fkey";
    ALTER TABLE "Shift" ADD CONSTRAINT "Shift_closedById_fkey"
      FOREIGN KEY ("closedById") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
