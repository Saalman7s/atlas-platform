-- CreateTable: pricing_plans (real, editable-later plan prices/limits — replaces hardcoded PLAN_LIMITS in app code)
CREATE TABLE IF NOT EXISTS "pricing_plans" (
    "id" TEXT NOT NULL,
    "plan" "PlanType" NOT NULL,
    "nameFa" TEXT NOT NULL,
    "descriptionFa" TEXT,
    "priceTomanAnnual" INTEGER,
    "diskQuotaMb" INTEGER NOT NULL,
    "bandwidthMb" INTEGER NOT NULL,
    "sitesLimit" INTEGER NOT NULL,
    "features" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "pricing_plans_plan_key" ON "pricing_plans"("plan");
