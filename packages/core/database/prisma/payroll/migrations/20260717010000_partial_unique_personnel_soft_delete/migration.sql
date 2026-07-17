-- Replace unconditional unique constraints on PayrollPersonnel.nationalCode/mobile
-- with partial unique indexes scoped to non-deleted rows, so a national code /
-- mobile freed up by a soft delete can be reused by a new (or restored) record.

-- DropIndex: full unique constraints created by the init migration
ALTER TABLE "PayrollPersonnel" DROP CONSTRAINT IF EXISTS "PayrollPersonnel_nationalCode_key";
ALTER TABLE "PayrollPersonnel" DROP CONSTRAINT IF EXISTS "PayrollPersonnel_mobile_key";
DROP INDEX IF EXISTS "PayrollPersonnel_nationalCode_key";
DROP INDEX IF EXISTS "PayrollPersonnel_mobile_key";

-- CreateIndex: partial unique indexes (only enforced while deletedAt IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS "PayrollPersonnel_nationalCode_active_key"
ON "PayrollPersonnel"("nationalCode")
WHERE "deletedAt" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "PayrollPersonnel_mobile_active_key"
ON "PayrollPersonnel"("mobile")
WHERE "mobile" IS NOT NULL AND "deletedAt" IS NULL;
