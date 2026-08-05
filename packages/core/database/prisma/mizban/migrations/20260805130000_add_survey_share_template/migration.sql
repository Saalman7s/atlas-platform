-- AlterTable: TenantSettings — قالب متن اشتراک‌گذاری لینک نظرسنجی در شبکه‌های اجتماعی
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "surveyShareTemplate" TEXT NOT NULL DEFAULT 'نظر شما برای ما ارزشمند است 🙏
لطفاً نظرسنجی دوره «{eventName}» {tenantName} را تکمیل کنید:
{surveyUrl}';
