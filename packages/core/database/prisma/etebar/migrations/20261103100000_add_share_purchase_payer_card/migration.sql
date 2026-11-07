-- شماره کارت ماسک‌شده‌ی زیبال روی SharePurchase (payment-receipt PACK.md «Security rule»)
-- Additive only: this runs against production with real data. Nullable, no default.
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "payerCardMask" TEXT;
