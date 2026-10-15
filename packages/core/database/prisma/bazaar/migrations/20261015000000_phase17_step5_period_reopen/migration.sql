-- فاز ۱۷ گام ۵ (۱۴۰۵/۰۷/۲۳): بازگشایی دورهٔ بسته — ق۱۴ (تصمیم فنی ۰۴، متن کامل در
-- docs/bazaar/tasks/phase-17/PACK.md «ق۱۴»، تحلیل اثر در Q14-IMPACT.md).
-- spec: docs/bazaar/features/accounting-suite.md — بخش ۲-۲ قاعدهٔ ۳ و تلهٔ ۱۲
-- («بستن دوره باید برگشت‌پذیر باشد»).
--
-- 🔴 closedAt/closedById هرگز پاک نمی‌شوند — رکورد بستهٔ قبلی تاریخچه است، نه یک پرچم
-- (accounting-suite.md ت۱۰). بازگشایی فقط چهار ستون تازهٔ زیر را می‌نویسد.
--
-- 🔴 PeriodReopenBackup فقط-درج (insert-only) است: بدون updatedAt، بدون status، بدون
-- soft-delete. payloadSha256 یک SHA-256 از JSON قطعیِ payload است — دست‌زدن بعدی با
-- psql قابل کشف می‌شود؛ همین چیزی است که «بکاپ الزامی» شرط ۲ ۰۴ را درون اپ
-- قابل‌اجرا می‌کند (pg_dump در ایمیج runner اپ نیست، اپ فقط اعتبار سطح‌اپ دارد،
-- scripts/backup/backup-postgres.sh اسکریپت کرون میزبان است که اپ نه می‌تواند
-- صدایش کند نه اجرایش را اثبات کند).
--
-- entriesReissueRequired فقط بدهی سند اختتامیه/افتتاحیهٔ شرط ۳ ۰۴ را به‌صورت پرچم ثبت
-- می‌کند، نه دفتر — فاز ۲۴ هنوز نه PostingRule (گام ۴) نه مولد سند اختتامیه/افتتاحیه
-- (گام ۸) را ساخته (Q14-IMPACT.md). این migration هیچ JournalEntry نمی‌سازد؛ گام ۸
-- فاز ۲۴ این پرچم را پاک می‌کند.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md) — این ماشین نه DB دارد نه
-- کانتینر. شکلِ CreateTable/FK از کارت ۰۱ همین پکیج
-- (migrations/20261013000000_phase17_step5_period_close/migration.sql) کپی شده؛ idiom
-- ستون‌افزودن idempotent از
-- migrations/20260905140000_phase17_expense_category_stage_and_parent/migration.sql
-- (`ADD COLUMN IF NOT EXISTS`).

-- ─────────────────────────────────────────────────────────────────────────────
-- ۱. ستون‌های بازگشایی روی AccountingPeriod موجود — بدون دست‌زدن به closedAt/closedById
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "reopenedAt" TIMESTAMP(3);
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "reopenedById" TEXT;
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "reopenCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "entriesReissueRequired" BOOLEAN NOT NULL DEFAULT false;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountingPeriod_reopenedById_fkey') THEN
    ALTER TABLE "AccountingPeriod" ADD CONSTRAINT "AccountingPeriod_reopenedById_fkey" FOREIGN KEY ("reopenedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۲. CreateTable — PeriodReopenBackup
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "PeriodReopenBackup" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "periodId"       TEXT NOT NULL,
    "reason"         TEXT NOT NULL,
    "payload"        JSONB NOT NULL,
    "payloadSha256"  TEXT NOT NULL,
    "createdById"    TEXT NOT NULL,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PeriodReopenBackup_pkey" PRIMARY KEY ("id")
);

-- ─────────────────────────────────────────────────────────────────────────────
-- ۳. CreateIndex
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS "PeriodReopenBackup_organizationId_createdAt_idx" ON "PeriodReopenBackup"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "PeriodReopenBackup_periodId_idx" ON "PeriodReopenBackup"("periodId");

-- ─────────────────────────────────────────────────────────────────────────────
-- ۴. AddForeignKey
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PeriodReopenBackup_organizationId_fkey') THEN
    ALTER TABLE "PeriodReopenBackup" ADD CONSTRAINT "PeriodReopenBackup_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PeriodReopenBackup_periodId_fkey') THEN
    ALTER TABLE "PeriodReopenBackup" ADD CONSTRAINT "PeriodReopenBackup_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "AccountingPeriod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PeriodReopenBackup_createdById_fkey') THEN
    ALTER TABLE "PeriodReopenBackup" ADD CONSTRAINT "PeriodReopenBackup_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
