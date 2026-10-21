-- فاز ۲۱، افزودهٔ ق۱۳ (۱۴۰۵/۰۷/۲۸، پاسخ ۰۴ به س۵/س۶/س۷ + یافتهٔ کارت ۳۰): دارایی
-- تازه «نه مشمول استهلاک» است تا مدیر «تاریخ آمادهٔ بهره‌برداری» بدهد.
-- spec: docs/bazaar/features/fixed-assets.md — بخش ۸ س۵.
-- تصمیم: docs/bazaar/tasks/phase-21/PACK.md ق۱۳.
--
-- 🔴 بدون ستون تازه (ق۱۳ «شکل داده»): دو ستون موجود روی FixedAsset اختیاری می‌شوند.
-- هر دو NULL ⟺ «نه مشمول استهلاک». هر دو پر ⟺ در خدمت، از همان ماه جلالی کامل.
-- CHECK تازه این دوحالتی را ساختاری می‌کند — نه فقط خوانندهٔ TypeScript.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md). idiom کپی‌شده از
-- migrations/20261021000001_phase21_depreciation_approval/migration.sql — گارد
-- چک‌سام قبل/بعد داخل همان تراکنش migrate deploy. `prisma migrate dev` اجرا نشد.
--
-- 🔴 بدون backfill. هیچ UPDATE، نه یک ردیف (ق۱۳ پیاده‌سازی): هر دارایی موجود — از
-- جمله FA21A-001/002/003 و FA21C-001 ی DB بازبینی — دقیقاً همان ماه شروعی را نگه
-- می‌دارد که دارد و همچنان استهلاک می‌گیرد؛ دوره‌های بستهٔ توزیع‌شده دست‌نخورده
-- می‌مانند. دو گارد زیر، هرکدام مقایسهٔ قبل/بعد (idiom کارت ۳۱):
--   ۱. چک‌سام (netProfit, operatingProfit) روی AccountingPeriod — این migration به
--      هیچ جدول دیگری دست نمی‌زند، پس هیچ عدد بستهٔ توزیع‌شده نباید تکان بخورد.
--   ۲. COUNT(*) FILTER (WHERE "depreciationStartJalaliYear" IS NOT NULL) روی
--      FixedAsset — باید عیناً همان بماند، چون DROP NOT NULL هیچ ردیفی را NULL
--      نمی‌کند، فقط محدودیت ستون را برمی‌دارد.
--
-- 🟢 CHECK ی range موجود (`FixedAsset_depreciationStartJalaliMonth_range_check`)
-- دست نمی‌خورد — یک NULL خودش CHECK را برآورده می‌کند، نیازی به تغییر نیست.

-- ─────────────────────────────────────────────────────────────────────────────
-- گارد — دو مقدار پیش از ALTER، برای مقایسهٔ بعد از آن. یک migration.sql در یک
-- تراکنش اجرا می‌شود (migrate deploy)، پس این مقایسه درون همان تراکنش معتبر است.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ DECLARE checksum_before TEXT; count_before BIGINT; BEGIN
  SELECT md5(COALESCE(string_agg(COALESCE("netProfit"::text, '') || ':' || COALESCE("operatingProfit"::text, ''), ',' ORDER BY "id"), ''))
    INTO checksum_before FROM "AccountingPeriod";
  PERFORM set_config('bazaar.phase21_in_service_pl_checksum', checksum_before, true);

  SELECT COUNT(*) FILTER (WHERE "depreciationStartJalaliYear" IS NOT NULL)
    INTO count_before FROM "FixedAsset";
  PERFORM set_config('bazaar.phase21_in_service_count', count_before::text, true);
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — دو ستون اختیاری می‌شوند. هیچ UPDATE ای در کار نیست.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "FixedAsset" ALTER COLUMN "depreciationStartJalaliYear" DROP NOT NULL;
ALTER TABLE "FixedAsset" ALTER COLUMN "depreciationStartJalaliMonth" DROP NOT NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- CHECK تازه — هر دو NULL یا هر دو پر، هیچ حالت سومی. idiom از
-- migrations/20261019000000_phase21_fixed_assets/migration.sql (duplicate_object).
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_depreciationStart_both_or_neither_check"
    CHECK (("depreciationStartJalaliYear" IS NULL) = ("depreciationStartJalaliMonth" IS NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- گارد — چک‌سام/شمارهٔ بعد از ALTER باید عیناً همان قبل باشد. شکست این یعنی چیزی
-- غیر از محدودیت دو ستون دست خورده — راه‌اندازی قطع می‌کند، نه کامنتی که امیدوار است.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ DECLARE checksum_after TEXT; count_after BIGINT; BEGIN
  SELECT md5(COALESCE(string_agg(COALESCE("netProfit"::text, '') || ':' || COALESCE("operatingProfit"::text, ''), ',' ORDER BY "id"), ''))
    INTO checksum_after FROM "AccountingPeriod";
  IF checksum_after IS DISTINCT FROM current_setting('bazaar.phase21_in_service_pl_checksum', true) THEN
    RAISE EXCEPTION 'guard: netProfit/operatingProfit changed during phase21_in_service_date migration (checksum mismatch)';
  END IF;

  SELECT COUNT(*) FILTER (WHERE "depreciationStartJalaliYear" IS NOT NULL)
    INTO count_after FROM "FixedAsset";
  IF count_after::text IS DISTINCT FROM current_setting('bazaar.phase21_in_service_count', true) THEN
    RAISE EXCEPTION 'guard: count of in-service FixedAsset rows changed during phase21_in_service_date migration (no row should have been touched)';
  END IF;
END $$;
