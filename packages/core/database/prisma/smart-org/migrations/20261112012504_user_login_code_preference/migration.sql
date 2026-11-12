-- CreateEnum
CREATE TYPE "LoginCodePreference" AS ENUM ('AUTO', 'SAFIR', 'BALE_BOT', 'RUBIKA_BOT');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "loginCodePreference" "LoginCodePreference" NOT NULL DEFAULT 'AUTO';

-- کارت ۱۴ fixes-0821 (SMO-M56) — حفره‌ی امنیتی: پیوند پیش از این کارت در
-- مرحله‌ی کد (بی session) ساخته می‌شد، پس دارنده‌ی رمز تنها می‌توانست پیوند
-- شخص دیگری را هم بپذیرد (سعید با شماره‌ی دیگری آزمود، پیوند پذیرفته شد).
-- هر ردیف از پیش از این کارت پس از رفعِ حفره بی‌اعتبار است — پاک می‌شوند،
-- کاربر باید از پروفایل (کارت ۱۵، بعد از ورود کامل با session) دوباره وصل
-- شود. عمداً `MessengerCursor` را لمس نمی‌کنیم: آن ردیف سراسریِ per-platform
-- پیشرفت polling است (sync.ts)، نه چیزی مربوط به کاربر — پاک‌شدنش یعنی
-- بازخوانی همه‌ی update های قدیمی ربات مشترک بله.
DELETE FROM "MessengerLinkToken";
DELETE FROM "MessengerLink";
