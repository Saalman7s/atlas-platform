-- فاز ۷ (docs/bazaar/features/payments-and-shift.md): روش‌های پرداخت و شیفت
-- نوشته‌شده دستی — فقط ADD، بدون هیچ DROP یا RESET.

-- ============================================================================
-- ۱) enum‌های جدید
-- ============================================================================
CREATE TYPE "PaymentMethod" AS ENUM ('CARD_READER', 'CARD_TRANSFER', 'CASH');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'TIMEOUT', 'UNKNOWN');
CREATE TYPE "ShiftStatus"   AS ENUM ('OPEN', 'CLOSED');

-- ============================================================================
-- ۲) جدول Shift
-- ============================================================================
CREATE TABLE "Shift" (
  "id"             TEXT          NOT NULL,
  "organizationId" TEXT          NOT NULL,
  "openedById"     TEXT          NOT NULL,
  "openedAt"       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "closedById"     TEXT,
  "closedAt"       TIMESTAMP(3),
  "status"         "ShiftStatus" NOT NULL DEFAULT 'OPEN',
  "openingCash"    INTEGER       NOT NULL DEFAULT 0,
  "countedCash"    INTEGER,
  "expectedCash"   INTEGER,
  "difference"     INTEGER,
  "note"           TEXT,

  CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Shift_organizationId_status_idx" ON "Shift"("organizationId", "status");

ALTER TABLE "Shift"
  ADD CONSTRAINT "Shift_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Shift"
  ADD CONSTRAINT "Shift_openedById_fkey"
    FOREIGN KEY ("openedById") REFERENCES "User"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;

-- closedById در اسکیما اختیاری است، پس SET NULL درست است. قبلاً این‌جا RESTRICT بود و
-- migration خودکار `20260829103928` بعداً اصلاحش می‌کرد؛ ولی نام آن migration زودتر
-- مرتب می‌شود و روی نصب تازه پیش از ساخته‌شدن این جدول اجرا می‌شد. حالا از همان اول درست است.
ALTER TABLE "Shift"
  ADD CONSTRAINT "Shift_closedById_fkey"
    FOREIGN KEY ("closedById") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- ۳) جدول Payment
-- ============================================================================
CREATE TABLE "Payment" (
  "id"             TEXT            NOT NULL,
  "organizationId" TEXT            NOT NULL,
  "invoiceId"      TEXT            NOT NULL,
  "method"         "PaymentMethod" NOT NULL,
  "amount"         INTEGER         NOT NULL,
  "status"         "PaymentStatus" NOT NULL DEFAULT 'SUCCESS',
  "terminalRef"    TEXT,
  "cardMask"       TEXT,
  "rawResponse"    JSONB,
  "shiftId"        TEXT,
  "createdById"    TEXT            NOT NULL,
  "createdAt"      TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Payment_organizationId_method_idx" ON "Payment"("organizationId", "method");
CREATE INDEX "Payment_invoiceId_idx"              ON "Payment"("invoiceId");
CREATE INDEX "Payment_shiftId_idx"               ON "Payment"("shiftId");

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_invoiceId_fkey"
    FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_shiftId_fkey"
    FOREIGN KEY ("shiftId") REFERENCES "Shift"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
