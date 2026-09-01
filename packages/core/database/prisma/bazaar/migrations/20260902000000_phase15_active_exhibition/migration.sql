-- «دورهٔ جاری فروش» برای سازمان (فاز ۱۵، افزودهٔ ۱۴۰۵/۰۶/۱۱).
--
-- محرک از میدان: در نمایشگاه، پنل شرکت پشتیبان در صفحهٔ فروش فقط وقتی پر می‌شد که
-- اپراتور سر هر فاکتور نمایشگاه را از کشو انتخاب کند (چون /api/sponsors/active بدون
-- exhibitionId خالی برمی‌گردد). سر صندوق شلوغ این کار عملاً انجام نمی‌شد و شرکت
-- پشتیبانِ تعریف‌شده هیچ‌وقت در فهرست نمی‌آمد.
--
-- NULL = فروش عادی بدون شرکت پشتیبان. مقدار = آن نمایشگاه روی هر فاکتور پیش‌فرض است.
-- پایان نمایشگاه فقط یعنی برگرداندن به NULL؛ فروش بدون تغییر دیگری ادامه می‌یابد.
ALTER TABLE "Organization" ADD COLUMN "activeExhibitionId" TEXT;

ALTER TABLE "Organization"
  ADD CONSTRAINT "Organization_activeExhibitionId_fkey"
  FOREIGN KEY ("activeExhibitionId") REFERENCES "Exhibition"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
