-- CreateTable
CREATE TABLE "source_domains" (
    "id" SERIAL NOT NULL,
    "domain" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'unknown',
    "storeApiOk" BOOLEAN NOT NULL DEFAULT false,
    "trustTier" TEXT NOT NULL DEFAULT 'probation',
    "hits" INTEGER NOT NULL DEFAULT 0,
    "approved" INTEGER NOT NULL DEFAULT 0,
    "rejected" INTEGER NOT NULL DEFAULT 0,
    "lastProbedAt" TIMESTAMP(3),
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "source_domains_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "source_domains_domain_key" ON "source_domains"("domain");

-- CreateIndex
CREATE INDEX "source_domains_trustTier_idx" ON "source_domains"("trustTier");
