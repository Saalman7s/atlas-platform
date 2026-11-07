-- ۰۴ ۱۴۰۵/۰۸/۱۰ (BZR-M27 رکرد ریال، کارت ۰۱): همهٔ ۹۲ ستون پولی روی ۳۰ مدل از `Int`
-- به `Decimal(20,0)` عرض می‌گیرند (OQ-1 = د) تا سقف `INTEGER` را که بعد از ×۱۰ (کارت
-- ۰۲) می‌شکند پیش از وقوع ببندد. هیچ `UPDATE` این‌جا نیست — فقط نوع ستون؛ ضرب ×۱۰
-- تنها کار کارت ۰۲ است. `JournalEntry.totalDebit/totalCredit` و
-- `JournalLine.debit/credit` (`BigInt`، از قبل ریال) و `JournalLine.exchangeRate`/
-- `foreignAmount` (`Decimal` ارزی، از قبل) عمداً دست‌نخورده می‌مانند.
-- `Organization` دو ستون نمایشی می‌گیرد: `displayTomanInsteadOfRial` (پیش‌فرض false
-- = ریال، OQ-7/OQ-8) و `tomanDisplayScope` (پیش‌فرض INVOICE_AND_PRINT، OQ-5). مقدار
-- سه نصب موجود را کارت ۰۲ با `UPDATE` می‌نویسد، نه این migration.
--
-- هر ستون فقط یک خط «تغییر نوع» می‌خورد — بدون `SET DEFAULT` همراهش: روی این نسخهٔ
-- Postgres، تغییر نوع integer→numeric(20,0) مقدار پیش‌فرض عددی موجود را خودکار حفظ
-- می‌کند (سنجیده دستی، ستون با `DEFAULT 0`/`DEFAULT 5000`/… بعد از این تغییر همان
-- مقدار را در `\d` نشان می‌دهد) — نسخهٔ اول این migration (تولیدشده با prisma migrate
-- dev --create-only) یک `SET DEFAULT` تکراری هم داشت که این‌جا حذف شد تا هر ستون
-- دقیقاً یک خط بماند (۹۲ جمع کل، مطابق کارت).
--
-- spec: docs/bazaar/tasks/rial/PACK.md §«۱»/§Inventory A، docs/bazaar/tasks/rial/cards/01.md

-- CreateEnum
CREATE TYPE "TomanDisplayScope" AS ENUM ('INVOICE_AND_PRINT', 'WHOLE_APP');

-- AlterTable
ALTER TABLE "AccountingPeriod" ALTER COLUMN "openingInventoryValue" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "purchasesValue" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "closingInventoryValue" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "cogs" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "revenue" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "grossProfit" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "periodExpenses" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "netProfit" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "depreciationExpense" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "operatingProfit" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "nonOperatingIncome" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "nonOperatingExpense" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "wastageExpense" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "AssetDisposal" ALTER COLUMN "proceeds" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "bookValueAtDisposal" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "result" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "CapitalMove" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "Category" ALTER COLUMN "pricingThreshold" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "pricingStepBelow" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "pricingStepAtOrAbove" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "DepreciationEntry" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "openingBookValue" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "closingBookValue" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "DepreciationRun" ALTER COLUMN "totalAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "ExpenseAllocation" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "ExpenseDoc" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "FixedAsset" ALTER COLUMN "cost" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "salvageValue" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "priorAccumulatedDepreciation" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "ImportBatchItem" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discountAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "netAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "InventoryValuationLine" ALTER COLUMN "unitCost" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "value" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "InventoryValuationSnapshot" ALTER COLUMN "totalValue" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "Invoice" ALTER COLUMN "subtotal" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "total" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "customerAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discountAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "eligibleAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "sponsorAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "InvoiceItem" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "lineTotal" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "purchaseUnitCost" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discountAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "displayTomanInsteadOfRial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tomanDisplayScope" "TomanDisplayScope" NOT NULL DEFAULT 'INVOICE_AND_PRINT',
ALTER COLUMN "cashRoundingStep" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "pricingThreshold" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "pricingStepBelow" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "pricingStepAtOrAbove" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "PaymentOut" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "PriceCampaign" ALTER COLUMN "roundStep" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "charmDelta" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "Product" ALTER COLUMN "price" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "purchasePrice" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "currentUnitCost" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "ProductionInput" ALTER COLUMN "unitCost" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "ProductionOrder" ALTER COLUMN "totalCost" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "outputUnitCost" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "ProfitDistribution" ALTER COLUMN "weightedCapital" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "managementAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "capitalAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "total" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "lossRecoveryAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "PurchaseInvoice" ALTER COLUMN "subtotal" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "total" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "PurchaseInvoiceItem" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discountAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "netAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "allocatedExpense" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "landedUnitCost" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "SalesReturn" ALTER COLUMN "refundCustomer" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "refundSponsor" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "reversedDiscount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "eligibleAmount" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "totalAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "SalesReturnItem" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "lineTotal" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "purchaseUnitCost" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "discountAmount" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "Shift" ALTER COLUMN "openingCash" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "countedCash" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "expectedCash" SET DATA TYPE DECIMAL(20,0),
ALTER COLUMN "difference" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "SponsorAgreement" ALTER COLUMN "ceilingPerPerson" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "SponsorBeneficiary" ALTER COLUMN "usedCeiling" SET DATA TYPE DECIMAL(20,0);

-- AlterTable
ALTER TABLE "StockMove" ALTER COLUMN "unitCost" SET DATA TYPE DECIMAL(20,0);
