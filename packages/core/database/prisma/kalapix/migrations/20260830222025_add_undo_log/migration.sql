-- CreateTable
CREATE TABLE "undo_logs" (
    "id" SERIAL NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "beforeState" JSONB NOT NULL,
    "undone" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "undoneAt" TIMESTAMP(3),

    CONSTRAINT "undo_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "undo_logs_entity_entityId_idx" ON "undo_logs"("entity", "entityId");
