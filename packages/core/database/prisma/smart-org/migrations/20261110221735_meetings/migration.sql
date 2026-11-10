-- CreateEnum
CREATE TYPE "MeetingKind" AS ENUM ('MEETING', 'CLASS_TEACH', 'CLASS_LEARN');

-- CreateEnum
CREATE TYPE "MeetingAudioSource" AS ENUM ('MIC', 'TAB', 'UPLOAD');

-- CreateEnum
CREATE TYPE "MeetingStatus" AS ENUM ('LIVE', 'UPLOADED', 'TRANSCRIBING', 'EXTRACTING', 'REVIEW', 'APPROVED', 'FAILED');

-- CreateEnum
CREATE TYPE "MeetingSuggestionKind" AS ENUM ('QUESTION', 'NOTE', 'TERM', 'MY_NOTE');

-- CreateEnum
CREATE TYPE "MeetingSuggestionState" AS ENUM ('SHOWN', 'USED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "MeetingItemKind" AS ENUM ('DECISION', 'TASK', 'QUESTION');

-- CreateEnum
CREATE TYPE "MeetingItemState" AS ENUM ('PROPOSED', 'EDITED', 'REJECTED', 'APPROVED', 'PUSHED');

-- CreateTable
CREATE TABLE "Meeting" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "kind" "MeetingKind" NOT NULL DEFAULT 'MEETING',
    "title" TEXT NOT NULL,
    "agenda" TEXT,
    "audioSource" "MeetingAudioSource" NOT NULL DEFAULT 'MIC',
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdByMembershipId" TEXT NOT NULL,
    "secretaryMembershipId" TEXT NOT NULL,
    "erpProject" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "status" "MeetingStatus" NOT NULL DEFAULT 'LIVE',
    "audioPrefix" TEXT NOT NULL,
    "partCount" INTEGER NOT NULL DEFAULT 0,
    "durationSec" INTEGER,
    "transcriptKey" TEXT,
    "summary" TEXT,
    "minutesDocumentId" TEXT,
    "llmRoute" "AiRoute",
    "audioDeletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Meeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingAttendee" (
    "id" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "membershipId" TEXT,
    "externalName" TEXT,

    CONSTRAINT "MeetingAttendee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingLiveSegment" (
    "id" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "startMs" INTEGER NOT NULL,
    "endMs" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "gap" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeetingLiveSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingSuggestion" (
    "id" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "kind" "MeetingSuggestionKind" NOT NULL,
    "text" TEXT NOT NULL,
    "detail" TEXT,
    "atMs" INTEGER NOT NULL,
    "state" "MeetingSuggestionState" NOT NULL DEFAULT 'SHOWN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeetingSuggestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingItem" (
    "id" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "kind" "MeetingItemKind" NOT NULL,
    "text" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "quoteTs" INTEGER NOT NULL,
    "assigneeMembershipId" TEXT,
    "targetValue" TEXT,
    "unit" TEXT,
    "dueDate" TIMESTAMP(3),
    "expectedOutput" TEXT,
    "state" "MeetingItemState" NOT NULL DEFAULT 'PROPOSED',
    "erpTaskName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MeetingItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Meeting_workspaceId_startsAt_idx" ON "Meeting"("workspaceId", "startsAt");

-- CreateIndex
CREATE INDEX "Meeting_createdByMembershipId_idx" ON "Meeting"("createdByMembershipId");

-- CreateIndex
CREATE INDEX "Meeting_secretaryMembershipId_idx" ON "Meeting"("secretaryMembershipId");

-- CreateIndex
CREATE INDEX "Meeting_minutesDocumentId_idx" ON "Meeting"("minutesDocumentId");

-- CreateIndex
CREATE INDEX "MeetingAttendee_meetingId_idx" ON "MeetingAttendee"("meetingId");

-- CreateIndex
CREATE INDEX "MeetingAttendee_membershipId_idx" ON "MeetingAttendee"("membershipId");

-- CreateIndex
CREATE INDEX "MeetingLiveSegment_meetingId_seq_idx" ON "MeetingLiveSegment"("meetingId", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "MeetingLiveSegment_meetingId_seq_startMs_key" ON "MeetingLiveSegment"("meetingId", "seq", "startMs");

-- CreateIndex
CREATE INDEX "MeetingSuggestion_meetingId_state_idx" ON "MeetingSuggestion"("meetingId", "state");

-- CreateIndex
CREATE INDEX "MeetingSuggestion_meetingId_atMs_idx" ON "MeetingSuggestion"("meetingId", "atMs");

-- CreateIndex
CREATE INDEX "MeetingItem_meetingId_kind_idx" ON "MeetingItem"("meetingId", "kind");

-- CreateIndex
CREATE INDEX "MeetingItem_meetingId_state_idx" ON "MeetingItem"("meetingId", "state");

-- CreateIndex
CREATE INDEX "MeetingItem_assigneeMembershipId_idx" ON "MeetingItem"("assigneeMembershipId");

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_createdByMembershipId_fkey" FOREIGN KEY ("createdByMembershipId") REFERENCES "Membership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_secretaryMembershipId_fkey" FOREIGN KEY ("secretaryMembershipId") REFERENCES "Membership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_minutesDocumentId_fkey" FOREIGN KEY ("minutesDocumentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingAttendee" ADD CONSTRAINT "MeetingAttendee_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingAttendee" ADD CONSTRAINT "MeetingAttendee_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingLiveSegment" ADD CONSTRAINT "MeetingLiveSegment_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingSuggestion" ADD CONSTRAINT "MeetingSuggestion_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingItem" ADD CONSTRAINT "MeetingItem_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingItem" ADD CONSTRAINT "MeetingItem_assigneeMembershipId_fkey" FOREIGN KEY ("assigneeMembershipId") REFERENCES "Membership"("id") ON DELETE SET NULL ON UPDATE CASCADE;
