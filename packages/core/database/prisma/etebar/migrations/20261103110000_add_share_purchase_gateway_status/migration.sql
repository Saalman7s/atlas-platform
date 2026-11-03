-- کد status (callback) / result (verify) زیبال روی SharePurchase — برای پیام دقیق خطا به کاربر (PACK.md Q8)
-- Additive only: this runs against production with real data. Nullable, no default.
-- Stacks on top of 20261103100000_add_share_purchase_payer_card (not yet applied anywhere).
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "gatewayStatus" INTEGER;
