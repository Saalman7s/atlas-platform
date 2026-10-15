-- CreateTable
CREATE TABLE "ConsoleDevice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deviceHash" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "ConsoleDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsoleAuditLog" (
    "id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorUserId" TEXT NOT NULL,
    "actorIp" TEXT,
    "userAgent" TEXT,
    "station" TEXT,
    "sessionShortId" TEXT,
    "sessionName" TEXT,
    "verb" TEXT NOT NULL,
    "argv" TEXT NOT NULL,
    "payloadSha256" TEXT,
    "payloadChars" INTEGER,
    "result" TEXT NOT NULL,
    "prevHash" TEXT NOT NULL,
    "rowHash" TEXT NOT NULL,

    CONSTRAINT "ConsoleAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConsoleDevice_deviceHash_key" ON "ConsoleDevice"("deviceHash");

-- CreateIndex
CREATE INDEX "ConsoleDevice_userId_idx" ON "ConsoleDevice"("userId");

-- CreateIndex
CREATE INDEX "ConsoleAuditLog_at_idx" ON "ConsoleAuditLog"("at");

-- CreateIndex
CREATE INDEX "ConsoleAuditLog_actorUserId_at_idx" ON "ConsoleAuditLog"("actorUserId", "at");

-- AddForeignKey
ALTER TABLE "ConsoleDevice" ADD CONSTRAINT "ConsoleDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsoleAuditLog" ADD CONSTRAINT "ConsoleAuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─────────────────────────────────────────────────────────
-- append-only سه‌لایه برای ConsoleAuditLog (کارت ۲۹، DESIGN.md §۳ T7):
-- هیچ‌کدام تنها کافی نیست، به همین دلیل سه‌تا.
-- ─────────────────────────────────────────────────────────

-- لایه‌ی ۱: REVOKE از نقش اپ. در این مخزن یک نقش دیتابیسی مشترک همه‌ی اپ‌ها
-- (atlas) هست — docker/postgres/init-databases.sh را ببینید، نقش جدایی برای
-- smart-org نیست. 🔴 صادقانه: چون atlas مالک همین جدول است، می‌تواند با
-- GRANT به خودش این REVOKE را بردارد — این لایه محکم‌ترین نیست.
REVOKE UPDATE, DELETE ON "ConsoleAuditLog" FROM atlas;

-- لایه‌ی ۲: trigger که هر UPDATE/DELETE را رد می‌کند، حتی برای مالک جدول —
-- تا وقتی trigger زنده است. 🔴 صادقانه: مالک جدول می‌تواند با
-- `ALTER TABLE "ConsoleAuditLog" DISABLE TRIGGER trg_console_audit_log_append_only`
-- یا `DROP TRIGGER ...` آن را بردارد؛ این لایه هم محکم‌ترین نیست.
CREATE OR REPLACE FUNCTION console_audit_log_append_only() RETURNS trigger AS $trigger$
BEGIN
  RAISE EXCEPTION 'ConsoleAuditLog لاگ append-only است: % مجاز نیست (id=%)', TG_OP, OLD.id;
  RETURN NULL;
END;
$trigger$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_console_audit_log_append_only ON "ConsoleAuditLog";
CREATE TRIGGER trg_console_audit_log_append_only
  BEFORE UPDATE OR DELETE ON "ConsoleAuditLog"
  FOR EACH ROW EXECUTE FUNCTION console_audit_log_append_only();

-- لایه‌ی ۳ (ضمانت واقعی): لایه‌ی ۱ و ۲ هر دو با دسترسی مالک جدول قابل برداشتن‌اند؛
-- این لایه بیرون از دسترس نقش atlas است و واقعاً برنمی‌گردد. هر سطر لاگ، همان
-- لحظه‌ی نوشتن در پایگاه‌داده، با پیشوند «[console-audit]» روی stdout اپ هم
-- چاپ می‌شود (apps/smart-org/lib/console/audit.ts، کارت ۲۹) — در journald
-- می‌ماند و export شبانه هم از همان‌جا می‌رود، نه از این جدول.
