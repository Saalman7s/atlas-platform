-- AlterTable: تعیین دقیق لحظه‌ی شروع/پایان دوره با یکی از ۴ اسلات وعده‌ی روزانه (MealSlot)
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "startSlot" "MealSlot" NOT NULL DEFAULT 'BEFORE_BREAKFAST';
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "endSlot" "MealSlot" NOT NULL DEFAULT 'AFTER_DINNER';
