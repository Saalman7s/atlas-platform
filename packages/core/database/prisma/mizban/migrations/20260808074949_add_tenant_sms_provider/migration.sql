-- AlterTable: تعیین سرویس‌دهنده‌ی پیامک هر tenant (مقدار باید یکی از SMSConfig['provider'] بسته‌ی @atlas/sms باشد)
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "smsProvider" TEXT NOT NULL DEFAULT 'sms-ir';
