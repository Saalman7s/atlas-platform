-- کارت ۲۹ (پیگیری تأییدکننده‌ی مستقل): ستون seq برای ترتیب واقعی زنجیره‌ی
-- هش ConsoleAuditLog. سنجیده: `at = new Date()` بیرون از تراکنش/قفل باعث
-- می‌شد دو نویسنده‌ی هم‌زمان هر دو همان prevHash را ببینند (ترتیب commit با
-- ترتیب `at` یکی نبود). BIGSERIAL تضمین می‌کند مقدار seq دقیقاً به ترتیب
-- acquire‌شدنِ pg_advisory_xact_lock تخصیص می‌یابد (nextval داخل همان
-- تراکنش قفل‌شده صدا زده می‌شود) — ردیف‌های موجود هم به‌طور خودکار پر و
-- یکتا می‌شوند، بی نیاز به backfill دستی.

-- AlterTable
ALTER TABLE "ConsoleAuditLog" ADD COLUMN     "seq" BIGSERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ConsoleAuditLog_seq_key" ON "ConsoleAuditLog"("seq");
