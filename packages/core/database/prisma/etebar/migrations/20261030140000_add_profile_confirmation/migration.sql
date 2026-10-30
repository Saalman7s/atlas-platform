-- تأیید پروفایل توسط خود عضو (my-shares-v2 PACK.md §۱.۱)
-- Additive only: this runs against production with real data. Both columns nullable, no default.
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "profileConfirmedAt" TIMESTAMP(3);
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "profileConfirmedHash" TEXT;
