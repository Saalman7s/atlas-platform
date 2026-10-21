-- فاز ۲۱، OQ-9 (۰۴، ۱۴۰۵/۰۷/۲۹): قید اطلاعاتی «هیچ دارایی‌ای مشمول استهلاک نیست»
-- (OQ-6 = ب، کارت ۳۶/۴۳) باید روی دورهٔ بستهٔ هم بماند، نه فقط روی محاسبهٔ زنده.
-- spec: docs/bazaar/features/fixed-assets.md — بخش ۸ س۵/س۶/س۷.
-- تصمیم: docs/bazaar/tasks/phase-21/PACK.md ق۱۳، OQ-9.
--
-- 🔴 دو ستون تازه روی AccountingPeriod، فریز هم‌زمان با depreciationExpense/
-- depreciationCoverage (close-period.ts): depreciationNoneSubject/depreciationAssetCount
-- — همان دو نامی که از قبل روی PeriodInputs (collect-period-inputs.ts) و پاسخ API
-- (api/reports/period/route.ts) هست؛ نام تازه‌ای اختراع نمی‌شود.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md). idiom کپی‌شده از
-- migrations/20261021000001_phase21_depreciation_approval/migration.sql (ستون
-- اختیاری/با‌پیش‌فرض روی AccountingPeriod) و
-- migrations/20261022000000_phase21_in_service_date/migration.sql (گارد چک‌سام
-- قبل/بعد داخل همان تراکنش migrate deploy). `prisma migrate dev` اجرا نشد.
--
-- 🔴 بدون backfill (کارت ۴۵): `ADD COLUMN ... NOT NULL DEFAULT` یک تغییر فقط-متادیتا
-- است (PG ≥۱۱)، هیچ ردیف موجودی را UPDATE نمی‌کند — هر دورهٔ بستهٔ قدیمی دقیقاً
-- false/0 می‌گیرد. پیش از ق۱۳ هر دارایی یک ماه شروع اجباری داشت، پس هیچ دورهٔ
-- بستهٔ قدیمی هرگز به دلیل «نه مشمول» noneSubject نبوده — false/0 برایش درست است،
-- نه یک حدسِ نادرست.
--
-- گارد زیر چک‌سام (netProfit, operatingProfit, depreciationCoverage,
-- depreciationApprovedAt, depreciationApprovedById) را قبل/بعد مقایسه می‌کند —
-- این migration به هیچ ستون دیگری دست نمی‌زند، پس هیچ عدد بستهٔ توزیع‌شده یا تأیید
-- ثبت‌شده نباید تکان بخورد.

-- ─────────────────────────────────────────────────────────────────────────────
-- گارد — چک‌سام پیش از ALTER، برای مقایسهٔ بعد از آن. یک migration.sql در یک
-- تراکنش اجرا می‌شود (migrate deploy)، پس این مقایسه درون همان تراکنش معتبر است.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ DECLARE checksum_before TEXT; BEGIN
  SELECT md5(COALESCE(string_agg(
      COALESCE("netProfit"::text, '') || ':' ||
      COALESCE("operatingProfit"::text, '') || ':' ||
      COALESCE("depreciationCoverage"::text, '') || ':' ||
      COALESCE("depreciationApprovedAt"::text, '') || ':' ||
      COALESCE("depreciationApprovedById", ''),
    ',' ORDER BY "id"), ''))
    INTO checksum_before FROM "AccountingPeriod";
  PERFORM set_config('bazaar.phase21_none_subject_snapshot_checksum', checksum_before, true);
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — دو ستون تازه، هر دو با پیش‌فرض، بدون هیچ UPDATE.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "depreciationNoneSubject" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "depreciationAssetCount" INTEGER NOT NULL DEFAULT 0;

-- ─────────────────────────────────────────────────────────────────────────────
-- گارد — چک‌سام بعد از ALTER باید عیناً همان قبل باشد. شکست این یعنی چیزی غیر از
-- دو ستون تازهٔ این migration دست خورده — راه‌اندازی قطع می‌کند، نه کامنتی که
-- فقط امیدوار است.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ DECLARE checksum_after TEXT; BEGIN
  SELECT md5(COALESCE(string_agg(
      COALESCE("netProfit"::text, '') || ':' ||
      COALESCE("operatingProfit"::text, '') || ':' ||
      COALESCE("depreciationCoverage"::text, '') || ':' ||
      COALESCE("depreciationApprovedAt"::text, '') || ':' ||
      COALESCE("depreciationApprovedById", ''),
    ',' ORDER BY "id"), ''))
    INTO checksum_after FROM "AccountingPeriod";
  IF checksum_after IS DISTINCT FROM current_setting('bazaar.phase21_none_subject_snapshot_checksum', true) THEN
    RAISE EXCEPTION 'guard: netProfit/operatingProfit/depreciationCoverage/approval changed during phase21_none_subject_snapshot migration (checksum mismatch)';
  END IF;
END $$;
