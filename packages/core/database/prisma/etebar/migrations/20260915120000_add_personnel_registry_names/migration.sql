-- نام خام ثبت احوال روی Personnel + نشانگر استفادهٔ دوباره از نتیجهٔ قبلی در IdentityCheck
-- (IDENTITY_VERIFICATION.md — اصلاحات بعد از بازبینی فاز ۴)
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registryFirstName" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registryLastName" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registryFatherName" TEXT;

ALTER TABLE "IdentityCheck" ADD COLUMN IF NOT EXISTS "reusedFromId" TEXT;
