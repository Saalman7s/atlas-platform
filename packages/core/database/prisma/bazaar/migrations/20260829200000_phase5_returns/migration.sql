-- فاز ۵ (docs/bazaar/features/returns.md): مرجوعی و ابطال فاکتور
-- نوشته‌شده دستی — فقط ADD، بدون هیچ DROP یا RESET.

-- ============================================================================
-- ۱) enum جدید: ReturnStatus
-- ============================================================================
CREATE TYPE "ReturnStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED');

-- ============================================================================
-- ۲) جدول SalesReturn
-- ============================================================================
CREATE TABLE "SalesReturn" (
  "id"               TEXT NOT NULL,
  "organizationId"   TEXT NOT NULL,
  "number"           TEXT NOT NULL,
  "invoiceId"        TEXT NOT NULL,
  "status"           "ReturnStatus" NOT NULL DEFAULT 'DRAFT',
  "reason"           TEXT,
  "refundCustomer"   INTEGER NOT NULL DEFAULT 0,
  "refundSponsor"    INTEGER NOT NULL DEFAULT 0,
  "reversedDiscount" INTEGER NOT NULL DEFAULT 0,
  "eligibleAmount"   INTEGER NOT NULL DEFAULT 0,
  "totalAmount"      INTEGER NOT NULL DEFAULT 0,
  "createdById"      TEXT NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "confirmedAt"      TIMESTAMP(3),

  CONSTRAINT "SalesReturn_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SalesReturn_organizationId_number_key" ON "SalesReturn"("organizationId", "number");
CREATE INDEX "SalesReturn_invoiceId_idx"      ON "SalesReturn"("invoiceId");
CREATE INDEX "SalesReturn_organizationId_idx" ON "SalesReturn"("organizationId");

ALTER TABLE "SalesReturn"
  ADD CONSTRAINT "SalesReturn_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SalesReturn"
  ADD CONSTRAINT "SalesReturn_invoiceId_fkey"
    FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SalesReturn"
  ADD CONSTRAINT "SalesReturn_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================================
-- ۳) جدول SalesReturnItem
-- ============================================================================
CREATE TABLE "SalesReturnItem" (
  "id"               TEXT NOT NULL,
  "salesReturnId"    TEXT NOT NULL,
  "invoiceItemId"    TEXT NOT NULL,
  "productId"        TEXT NOT NULL,
  "qty"              INTEGER NOT NULL,
  "unitPrice"        INTEGER NOT NULL,
  "lineTotal"        INTEGER NOT NULL,
  "supplierId"       TEXT NOT NULL,
  "purchaseUnitCost" INTEGER NOT NULL,

  CONSTRAINT "SalesReturnItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SalesReturnItem_salesReturnId_idx" ON "SalesReturnItem"("salesReturnId");
CREATE INDEX "SalesReturnItem_invoiceItemId_idx" ON "SalesReturnItem"("invoiceItemId");

ALTER TABLE "SalesReturnItem"
  ADD CONSTRAINT "SalesReturnItem_salesReturnId_fkey"
    FOREIGN KEY ("salesReturnId") REFERENCES "SalesReturn"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SalesReturnItem"
  ADD CONSTRAINT "SalesReturnItem_invoiceItemId_fkey"
    FOREIGN KEY ("invoiceItemId") REFERENCES "InvoiceItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SalesReturnItem"
  ADD CONSTRAINT "SalesReturnItem_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SalesReturnItem"
  ADD CONSTRAINT "SalesReturnItem_supplierId_fkey"
    FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
