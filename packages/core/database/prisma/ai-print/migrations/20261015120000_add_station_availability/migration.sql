-- CreateTable
CREATE TABLE "StationAvailability" (
    "station" TEXT NOT NULL,
    "unavailableUntil" TIMESTAMP(3),
    "reason" TEXT,
    "lastErrorAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StationAvailability_pkey" PRIMARY KEY ("station")
);
