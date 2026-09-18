-- S1-G: موتور طرح و دسترسی پویا — Subscription.tier (enum) → Subscription.planKey (String)
-- نگاشت نیازمند دانستن نقش عضویت است (BASIC → طرح پایه‌ی همان نقش)، پس join با Membership لازم است.

ALTER TABLE "Subscription" ADD COLUMN "planKey" TEXT;

UPDATE "Subscription" s SET "planKey" = 'golden' WHERE s."tier" = 'PRO';

UPDATE "Subscription" s SET "planKey" = CASE m."roleKey"
    WHEN 'TRAINEE'     THEN 'trainee-basic'
    WHEN 'INDEPENDENT' THEN 'independent-basic'
    WHEN 'SUPERVISOR'  THEN 'supervisor-basic'
    ELSE 'trainee-basic'
  END
FROM "Membership" m
WHERE m."userId" = s."userId" AND s."tier" = 'BASIC';

-- کاربر بدون عضویت (نباید وجود داشته باشد، ولی ستون NOT NULL می‌شود)
UPDATE "Subscription" SET "planKey" = 'trainee-basic' WHERE "planKey" IS NULL;

ALTER TABLE "Subscription" ALTER COLUMN "planKey" SET NOT NULL;
ALTER TABLE "Subscription" DROP COLUMN "tier";
DROP TYPE "Tier";
