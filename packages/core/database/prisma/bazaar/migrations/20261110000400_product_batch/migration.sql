-- فاز ۲۷ کارت ۰۵ — جدول پارتی/سریال و ارجاع پارتی روی هفت سند + جفت دلیل عبور از انقضا.
-- سند: docs/bazaar/features/base-data.md (Q12=ب، Q28=الف، Q31=الف، Q32=الف، Q33=الف، Q34=الف، Q30-ب)
--
-- الگوی idempotent طبق docs/core/DATABASE_MIGRATIONS.md. سه نصب زنده featureTracing=false
-- دارند (کارت ۰۴) — این migration یک جدول **خالی** می‌سازد و هفت ستون nullable اضافه
-- می‌کند، هیچ ردیف موجودی نوشته نمی‌شود، بدون تغییر رفتار (کارت ۰۵، بند «live installs»).

-- ─────────────────────────────────────────────────────────────────────────────
-- ۱. جدول پارتی/سریال
-- ─────────────────────────────────────────────────────────────────────────────
-- 🔴 عمداً بدون ستون بها — Q33=الف: بهای تمام‌شده همچنان میانگین موزون روی خودِ کالاست.
CREATE TABLE IF NOT EXISTS "ProductBatch" (
  "id"             TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "productId"      TEXT NOT NULL,
  "batchNo"        TEXT NOT NULL,
  "kind"           "TracingMode" NOT NULL,
  "producedAt"     TIMESTAMP(3),
  "expiresAt"      TIMESTAMP(3),
  "qty"            INTEGER NOT NULL DEFAULT 0,
  "isUnknown"      BOOLEAN NOT NULL DEFAULT false,
  "note"           TEXT,
  "createdById"    TEXT NOT NULL,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductBatch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProductBatch_organizationId_productId_batchNo_key"
  ON "ProductBatch"("organizationId", "productId", "batchNo");
CREATE INDEX IF NOT EXISTS "ProductBatch_organizationId_idx" ON "ProductBatch"("organizationId");
-- فهرست FEFO — کارت ۰۹ بر همین مرتب می‌کند
CREATE INDEX IF NOT EXISTS "ProductBatch_organizationId_productId_expiresAt_idx"
  ON "ProductBatch"("organizationId", "productId", "expiresAt");

DO $$ BEGIN
  ALTER TABLE "ProductBatch" ADD CONSTRAINT "ProductBatch_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductBatch" ADD CONSTRAINT "ProductBatch_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۲. ارجاع پارتی روی هفت سند
-- ─────────────────────────────────────────────────────────────────────────────
-- StockMove — عمداً بدون @relation، مثل بقیهٔ ارجاع‌های سبک این مدل (کاردکس، نه رابطهٔ اجباری).
ALTER TABLE "StockMove" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
CREATE INDEX IF NOT EXISTS "StockMove_batchId_idx" ON "StockMove"("batchId");

-- InvoiceItem — رابطهٔ واقعی + جفت دلیل عبور از انقضا (Q31=الف). دو ستون آخر عمداً
-- بدون @relation، مثل ارجاع‌های سبک StockMove — فقط لینک ممیزی.
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "expiryOverrideReason" TEXT;
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "expiryOverrideById" TEXT;
CREATE INDEX IF NOT EXISTS "InvoiceItem_batchId_idx" ON "InvoiceItem"("batchId");
CREATE INDEX IF NOT EXISTS "InvoiceItem_expiryOverrideById_idx" ON "InvoiceItem"("expiryOverrideById");

-- PurchaseInvoiceItem
ALTER TABLE "PurchaseInvoiceItem" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_batchId_idx" ON "PurchaseInvoiceItem"("batchId");

-- SalesReturnItem
ALTER TABLE "SalesReturnItem" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
CREATE INDEX IF NOT EXISTS "SalesReturnItem_batchId_idx" ON "SalesReturnItem"("batchId");

-- ProductionInput
ALTER TABLE "ProductionInput" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
CREATE INDEX IF NOT EXISTS "ProductionInput_batchId_idx" ON "ProductionInput"("batchId");

-- ProductionOrder — پارتی/سریال **خروجی** سند
ALTER TABLE "ProductionOrder" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
CREATE INDEX IF NOT EXISTS "ProductionOrder_batchId_idx" ON "ProductionOrder"("batchId");

-- InventoryDiscrepancy
ALTER TABLE "InventoryDiscrepancy" ADD COLUMN IF NOT EXISTS "batchId" TEXT;
CREATE INDEX IF NOT EXISTS "InventoryDiscrepancy_batchId_idx" ON "InventoryDiscrepancy"("batchId");

-- 🔴 شش سند زیر رابطهٔ واقعی با ON DELETE RESTRICT دارند — یک پارتی که هر کدام از
-- این‌ها به آن ارجاع دهد قابل حذف نیست («پارتی فقط وقتی حذف‌پذیر است که هیچ ردیف
-- سندی به آن ارجاع نداشته باشد»، docs/core/DATABASE_MIGRATIONS.md §قراردادهای FK).
-- StockMove عمداً بیرون این لیست است — مثل بقیهٔ ارجاع‌های سبکش، بدون FK.
DO $$ BEGIN
  ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "ProductBatch"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "ProductBatch"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "SalesReturnItem" ADD CONSTRAINT "SalesReturnItem_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "ProductBatch"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionInput" ADD CONSTRAINT "ProductionInput_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "ProductBatch"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "ProductBatch"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "ProductBatch"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
