-- کارت ۱۷ — انتساب per-person ایستگاه/مسیر هوش مصنوعی به یک عضو
-- (`staff-access/DESIGN.md` §۱، `station-pool/DESIGN.md` §۱ تصمیم ۲).
-- عمداً جدول جدید نه ستون روی PermissionGrant: آن مدل فقط یک capability
-- تخت دارد و «ایستگاه + مسیر + سقف روزانه» را نمی‌تواند نگه دارد (شرح کامل
-- در کامنت مدل، schema.prisma).

-- CreateTable
CREATE TABLE "StaffAiAccess" (
    "id" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "station" TEXT NOT NULL,
    "route" "AiRoute" NOT NULL,
    "maxDailyMessages" INTEGER,
    "grantedByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "StaffAiAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StaffAiAccess_membershipId_revokedAt_idx" ON "StaffAiAccess"("membershipId", "revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "StaffAiAccess_membershipId_station_key" ON "StaffAiAccess"("membershipId", "station");

-- AddForeignKey
ALTER TABLE "StaffAiAccess" ADD CONSTRAINT "StaffAiAccess_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE CASCADE ON UPDATE CASCADE;
