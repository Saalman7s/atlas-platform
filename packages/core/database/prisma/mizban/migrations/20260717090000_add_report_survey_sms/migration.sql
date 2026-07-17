-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "LinkKind" AS ENUM ('REGISTER', 'SURVEY');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "LinkEventType" AS ENUM ('CLICK', 'START', 'COMPLETE', 'FAIL');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "IssueCategory" AS ENUM ('FACILITY', 'LOGISTICS', 'STAFF', 'IT_INFRA', 'SOFTWARE', 'OTHER');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "IssueSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "IssueStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable: TenantSettings
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "publicBaseUrl" TEXT;
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "smsApiKey" TEXT;
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "smsLineNumber" TEXT;
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "smsTemplates" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "enableSurvey" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable: Event
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "closedAt" TIMESTAMP(3);
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "reportSections" JSONB;

-- Backfill: closedAt for existing CLOSED events = endDate
UPDATE "Event" SET "closedAt" = "endDate" WHERE "status" = 'CLOSED' AND "closedAt" IS NULL;

-- CreateTable: SurveyTopic
CREATE TABLE IF NOT EXISTS "SurveyTopic" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT,
    "parentId" TEXT,
    "title" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "SurveyTopic_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SurveyTopic_tenantId_active_order_idx" ON "SurveyTopic"("tenantId", "active", "order");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SurveyTopic_parentId_fkey') THEN
        ALTER TABLE "SurveyTopic" ADD CONSTRAINT "SurveyTopic_parentId_fkey"
        FOREIGN KEY ("parentId") REFERENCES "SurveyTopic"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SurveyTopic_eventId_fkey') THEN
        ALTER TABLE "SurveyTopic" ADD CONSTRAINT "SurveyTopic_eventId_fkey"
        FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable: SurveyResponse
CREATE TABLE IF NOT EXISTS "SurveyResponse" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "overallScore" INTEGER,
    "npsScore" INTEGER,
    "wouldReturn" BOOLEAN,
    "howHeard" TEXT,
    "comment" TEXT,
    "refCode" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SurveyResponse_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SurveyResponse_eventId_personId_key" ON "SurveyResponse"("eventId", "personId");
CREATE INDEX IF NOT EXISTS "SurveyResponse_tenantId_eventId_idx" ON "SurveyResponse"("tenantId", "eventId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SurveyResponse_eventId_fkey') THEN
        ALTER TABLE "SurveyResponse" ADD CONSTRAINT "SurveyResponse_eventId_fkey"
        FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SurveyResponse_personId_fkey') THEN
        ALTER TABLE "SurveyResponse" ADD CONSTRAINT "SurveyResponse_personId_fkey"
        FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable: SurveyAnswer
CREATE TABLE IF NOT EXISTS "SurveyAnswer" (
    "id" TEXT NOT NULL,
    "responseId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    CONSTRAINT "SurveyAnswer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SurveyAnswer_responseId_topicId_key" ON "SurveyAnswer"("responseId", "topicId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SurveyAnswer_responseId_fkey') THEN
        ALTER TABLE "SurveyAnswer" ADD CONSTRAINT "SurveyAnswer_responseId_fkey"
        FOREIGN KEY ("responseId") REFERENCES "SurveyResponse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SurveyAnswer_topicId_fkey') THEN
        ALTER TABLE "SurveyAnswer" ADD CONSTRAINT "SurveyAnswer_topicId_fkey"
        FOREIGN KEY ("topicId") REFERENCES "SurveyTopic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable: SmsCampaign
CREATE TABLE IF NOT EXISTS "SmsCampaign" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "kind" "LinkKind" NOT NULL,
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SmsCampaign_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SmsCampaign_tenantId_eventId_idx" ON "SmsCampaign"("tenantId", "eventId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SmsCampaign_eventId_fkey') THEN
        ALTER TABLE "SmsCampaign" ADD CONSTRAINT "SmsCampaign_eventId_fkey"
        FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable: ShortLink
CREATE TABLE IF NOT EXISTS "ShortLink" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "campaignId" TEXT,
    "personId" TEXT,
    "kind" "LinkKind" NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShortLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ShortLink_code_key" ON "ShortLink"("code");
CREATE INDEX IF NOT EXISTS "ShortLink_tenantId_eventId_kind_idx" ON "ShortLink"("tenantId", "eventId", "kind");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShortLink_eventId_fkey') THEN
        ALTER TABLE "ShortLink" ADD CONSTRAINT "ShortLink_eventId_fkey"
        FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShortLink_campaignId_fkey') THEN
        ALTER TABLE "ShortLink" ADD CONSTRAINT "ShortLink_campaignId_fkey"
        FOREIGN KEY ("campaignId") REFERENCES "SmsCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable: LinkEvent
CREATE TABLE IF NOT EXISTS "LinkEvent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "linkId" TEXT,
    "kind" "LinkKind" NOT NULL,
    "type" "LinkEventType" NOT NULL,
    "meta" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LinkEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "LinkEvent_tenantId_eventId_kind_type_idx" ON "LinkEvent"("tenantId", "eventId", "kind", "type");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LinkEvent_linkId_fkey') THEN
        ALTER TABLE "LinkEvent" ADD CONSTRAINT "LinkEvent_linkId_fkey"
        FOREIGN KEY ("linkId") REFERENCES "ShortLink"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable: EventIssue
CREATE TABLE IF NOT EXISTS "EventIssue" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "category" "IssueCategory" NOT NULL,
    "severity" "IssueSeverity" NOT NULL DEFAULT 'MEDIUM',
    "status" "IssueStatus" NOT NULL DEFAULT 'OPEN',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    CONSTRAINT "EventIssue_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "EventIssue_tenantId_status_idx" ON "EventIssue"("tenantId", "status");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'EventIssue_eventId_fkey') THEN
        ALTER TABLE "EventIssue" ADD CONSTRAINT "EventIssue_eventId_fkey"
        FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
