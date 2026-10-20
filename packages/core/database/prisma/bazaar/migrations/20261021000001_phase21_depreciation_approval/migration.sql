-- فاز ۲۱، افزودهٔ س۸ (۱۴۰۵/۰۷/۲۸): برداشتن قید استهلاک یک دورهٔ بستهٔ COVERED تأیید
-- مدیر می‌خواهد. تأیید فقط روی عدد یخ‌زدهٔ دورهٔ بسته است، نه روی دورهٔ باز.
-- spec: docs/bazaar/features/fixed-assets.md — بخش ۸ س۸.
-- تصمیم: docs/bazaar/tasks/phase-21/PACK.md ق۱۲.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md). idiom کپی‌شده از
-- migrations/20261015000000_phase17_step5_period_reopen/migration.sql — ستون
-- اختیاری روی AccountingPeriod + FK به User با ON DELETE SET NULL (یک رکورد تاریخچه،
-- حذف کاربر نباید تاریخچهٔ تأیید را پاک کند). `prisma migrate dev` اجرا نشد.
--
-- 🔴 بدون backfill (ق۱۲ ۶): ردیف‌های موجود NULL می‌مانند — تأیید ساختگی بدتر از
-- نبودنش است. netProfit/operatingProfit این migration دست‌نخورده‌اند؛ گارد زیر این
-- را با چک‌سام قبل/بعد ثابت می‌کند، نه کامنتی که فقط امیدوار است.

-- ─────────────────────────────────────────────────────────────────────────────
-- گارد — چک‌سام netProfit/operatingProfit قبل از ALTER، برای مقایسهٔ بعد از آن.
-- یک migration.sql در یک تراکنش اجرا می‌شود (migrate deploy)، پس این مقایسه درون
-- همان تراکنش معتبر است.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ DECLARE checksum_before TEXT; BEGIN
  SELECT md5(COALESCE(string_agg(COALESCE("netProfit"::text, '') || ':' || COALESCE("operatingProfit"::text, ''), ',' ORDER BY "id"), ''))
    INTO checksum_before FROM "AccountingPeriod";
  PERFORM set_config('bazaar.phase21_depr_approval_checksum', checksum_before, true);
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — دو ستون تأیید روی AccountingPeriod (کامنت کامل در schema.prisma)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "depreciationApprovedAt" TIMESTAMP(3);
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "depreciationApprovedById" TEXT;

-- ─────────────────────────────────────────────────────────────────────────────
-- AddForeignKey
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountingPeriod_depreciationApprovedById_fkey') THEN
    ALTER TABLE "AccountingPeriod" ADD CONSTRAINT "AccountingPeriod_depreciationApprovedById_fkey" FOREIGN KEY ("depreciationApprovedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- گارد — چک‌سام بعد از ALTER باید عیناً همان قبل باشد. شکست این یعنی چیزی غیر از دو
-- ستون تازه روی این جدول دست خورده — راه‌اندازی قطع می‌کند، نه کامنتی که امیدوار است.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ DECLARE checksum_after TEXT; BEGIN
  SELECT md5(COALESCE(string_agg(COALESCE("netProfit"::text, '') || ':' || COALESCE("operatingProfit"::text, ''), ',' ORDER BY "id"), ''))
    INTO checksum_after FROM "AccountingPeriod";
  IF checksum_after IS DISTINCT FROM current_setting('bazaar.phase21_depr_approval_checksum', true) THEN
    RAISE EXCEPTION 'guard: netProfit/operatingProfit changed during phase21_depreciation_approval migration (checksum mismatch)';
  END IF;
END $$;
