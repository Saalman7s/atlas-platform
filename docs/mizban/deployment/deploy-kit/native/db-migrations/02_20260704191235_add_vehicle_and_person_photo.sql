-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "VehicleType" AS ENUM ('CAR', 'MOTORCYCLE');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "photoUrl" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "Vehicle" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "type" "VehicleType" NOT NULL DEFAULT 'CAR',
    "carLeftDigits" TEXT,
    "carLetter" TEXT,
    "carRightDigits" TEXT,
    "carRegionCode" TEXT,
    "motoTopDigits" TEXT,
    "motoBottomDigits" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Vehicle_tenantId_eventId_idx" ON "Vehicle"("tenantId", "eventId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Vehicle_groupId_idx" ON "Vehicle"("groupId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Vehicle_eventId_fkey'
    ) THEN
        ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_eventId_fkey"
        FOREIGN KEY ("eventId") REFERENCES "Event"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Vehicle_groupId_fkey'
    ) THEN
        ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_groupId_fkey"
        FOREIGN KEY ("groupId") REFERENCES "Group"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
