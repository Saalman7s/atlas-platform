-- CreateEnum: Module - واحدهای عملیاتی قابل‌واگذاری به کاربر OPERATOR (مستقل از نقش)
DO $$ BEGIN
 CREATE TYPE "Module" AS ENUM ('RECEPTION', 'GATE', 'DEPOSIT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable: User - modules (چندتایی؛ فقط برای role=OPERATOR معنا دارد)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "modules" "Module"[] NOT NULL DEFAULT '{}';

-- Backfill: کاربرانی که قبلاً نقش تک‌ماژولی داشتند (RECEPTION/GATE/DEPOSIT)، همان ماژول را می‌گیرند
UPDATE "User" SET "modules" = ARRAY['RECEPTION']::"Module"[] WHERE "role"::text = 'RECEPTION' AND "modules" = '{}';
UPDATE "User" SET "modules" = ARRAY['GATE']::"Module"[] WHERE "role"::text = 'GATE' AND "modules" = '{}';
UPDATE "User" SET "modules" = ARRAY['DEPOSIT']::"Module"[] WHERE "role"::text = 'DEPOSIT' AND "modules" = '{}';

-- AlterEnum: Role - جمع‌کردن RECEPTION/GATE/DEPOSIT به OPERATOR (ماژول‌ها جایگزین این نقش‌های تک‌منظوره شدند)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'Role' AND e.enumlabel = 'RECEPTION'
  ) THEN
    CREATE TYPE "Role_new" AS ENUM ('SUPERADMIN', 'ADMIN', 'OPERATOR');

    ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
    ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING (
      CASE "role"::text
        WHEN 'RECEPTION' THEN 'OPERATOR'
        WHEN 'GATE' THEN 'OPERATOR'
        WHEN 'DEPOSIT' THEN 'OPERATOR'
        ELSE "role"::text
      END
    )::"Role_new";
    ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'OPERATOR';

    DROP TYPE "Role";
    ALTER TYPE "Role_new" RENAME TO "Role";
  END IF;
END $$;
