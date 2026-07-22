-- CreateEnum: EntryDirection
DO $$ BEGIN
 CREATE TYPE "EntryDirection" AS ENUM ('IN', 'OUT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum: ExitType
DO $$ BEGIN
 CREATE TYPE "ExitType" AS ENUM ('TEMPORARY', 'FULL');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum: PresenceStatus
DO $$ BEGIN
 CREATE TYPE "PresenceStatus" AS ENUM ('NOT_ENTERED', 'INSIDE', 'TEMP_OUT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterEnum: CardStatus - add RETURNED
ALTER TYPE "CardStatus" ADD VALUE IF NOT EXISTS 'RETURNED';

-- AlterTable: TenantSettings - default meal windows
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultBreakfastStart" TEXT NOT NULL DEFAULT '06:00';
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultBreakfastEnd" TEXT NOT NULL DEFAULT '08:00';
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultLunchStart" TEXT NOT NULL DEFAULT '12:00';
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultLunchEnd" TEXT NOT NULL DEFAULT '14:00';
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultDinnerStart" TEXT NOT NULL DEFAULT '19:00';
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultDinnerEnd" TEXT NOT NULL DEFAULT '21:00';

-- AlterTable: Event - per-event meal windows
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "breakfastStart" TEXT NOT NULL DEFAULT '06:00';
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "breakfastEnd" TEXT NOT NULL DEFAULT '08:00';
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "lunchStart" TEXT NOT NULL DEFAULT '12:00';
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "lunchEnd" TEXT NOT NULL DEFAULT '14:00';
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "dinnerStart" TEXT NOT NULL DEFAULT '19:00';
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "dinnerEnd" TEXT NOT NULL DEFAULT '21:00';

-- AlterTable: Person - presence status
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "presenceStatus" "PresenceStatus" NOT NULL DEFAULT 'NOT_ENTERED';
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "expectedReturnAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Person_tenantId_eventId_status_presenceStatus_idx" ON "Person"("tenantId", "eventId", "status", "presenceStatus");

-- AlterTable: Card - returnedAt
ALTER TABLE "Card" ADD COLUMN IF NOT EXISTS "returnedAt" TIMESTAMP(3);

-- AlterTable: EntryLog - direction/exitType/expectedReturnAt
ALTER TABLE "EntryLog" ADD COLUMN IF NOT EXISTS "direction" "EntryDirection" NOT NULL DEFAULT 'IN';
ALTER TABLE "EntryLog" ADD COLUMN IF NOT EXISTS "exitType" "ExitType";
ALTER TABLE "EntryLog" ADD COLUMN IF NOT EXISTS "expectedReturnAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "EntryLog_tenantId_eventId_direction_enteredAt_idx" ON "EntryLog"("tenantId", "eventId", "direction", "enteredAt");
