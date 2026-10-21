-- Production was migrated before EmploymentStatus/PermanentType were reshaped in
-- schema.prisma via `db push` — no migration ever added these values, so writing
-- them fails (retired registration: employmentStatus = 'RETIRED' ⇒ 500).
-- Additive only: old labels stay so no existing row or default changes.
ALTER TYPE "EmploymentStatus" ADD VALUE IF NOT EXISTS 'RETIRED';
ALTER TYPE "PermanentType" ADD VALUE IF NOT EXISTS 'OLD_HIRE';
ALTER TYPE "PermanentType" ADD VALUE IF NOT EXISTS 'CLAUSE_VAV';
ALTER TYPE "PermanentType" ADD VALUE IF NOT EXISTS 'CLAUSE_DAL';
