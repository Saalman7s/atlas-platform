-- ۰۴ ۱۴۰۵/۰۸/۱۰ (BZR-M27 رکرد ریال، کارت ۰۲): تمام ۹۲ ستون پولی سنجیده‌شده در
-- `docs/bazaar/tasks/rial/PACK.md` §Inventory A روی ۳۰ مدل ×۱۰ می‌شوند — توماِن
-- ذخیره‌شده تا امروز، از این لحظه ریال می‌خواند (OQ-1=د). این migration **تنها
-- جای این پک** است که یک مقدار ذخیره‌شده را می‌ضرب‌کند — PACK §«Migration owner».
--
-- OQ-2 = الف: هیچ `WHERE` روی وضعیت دوره نیست — دورهٔ **بسته** هم ×۱۰ می‌شود،
-- «یک واحد در کل دیتابیس». هیچ ستون `unit`، هیچ فهرست ردیف رد‌شده، هیچ وضعیت تازه.
--
-- OQ-4 = الف: پله‌های گرد کردن هم داخل همین ۹۲ ستون‌اند — `Organization.cashRoundingStep`
-- `.pricingThreshold/StepBelow/StepAtOrAbove`، سه override نال‌پذیر `Category`، و
-- `PriceCampaign.roundStep/charmDelta` (جمعاً ۷ ستون، از قبل داخل ۹۲). کارت ۱۵
-- پیش‌فرض‌های کد را همان‌سو می‌برد — ارجاع متقابل: `DEFAULT_SELL_PRICING_SETTINGS`
-- ۱۰۰٬۰۰۰→۱٬۰۰۰٬۰۰۰ · ۵٬۰۰۰→۵۰٬۰۰۰ · ۱۰٬۰۰۰→۱۰۰٬۰۰۰. این migration و آن ثابت‌ها باید
-- هم‌راستا بمانند.
--
-- 🔴 استثناها — عمداً ×۱۰ نمی‌شوند، و این لیست در گزارش `rial-migration-report.ts`
-- هم راستی‌آزمایی می‌شود:
--   • JournalEntry.totalDebit / JournalEntry.totalCredit (BigInt، از قبل ریال، ت۳۱)
--   • JournalLine.debit / JournalLine.credit            (BigInt، از قبل ریال، ت۳۱)
--   • JournalLine.exchangeRate / JournalLine.foreignAmount (Decimal ارزی، ت۲۱)
--   • PeriodReopenBackup.payload و payloadSha256 (OQ-3 = الف — پایین‌تر)
--   • هر ستون درصد/تعداد/شمارش/سال/ماه/شماره‌ترتیب (پولی نیستند)
-- ×۱۰ روی این چهار ستون دفتر کل یک خطای پنهان ۱۰ برابری در تنها جایی از این برنامه
-- است که جمعش صفر می‌شود — چه با خطا، چه بدون آن؛ تست‌ها سبز می‌مانند.
--
-- PeriodReopenBackup (OQ-3 = الف): این migration به این جدول دست نمی‌زند، هیچ ستون
-- تازه‌ای اضافه نمی‌کند، هش دست‌نخورده می‌ماند. نتیجهٔ عملی: هر ردیف بکاپی که **پیش از
-- این migration** ساخته شده، payload آن هنوز به تومان است؛ یک مسیر restore آینده باید
-- آن را ×۱۰ کند قبل از نوشتن دوباره روی ستون‌های حالا-ریالی. ردیف‌های بکاپ بعد از این
-- migration به‌طور طبیعی ریال‌اند چون از همان ستون‌های ریالی ساخته می‌شوند.
--
-- غیرقابل‌برگشت است (irreversible) — Prisma این بخش را اجرا نمی‌کند، فقط برای یک اجرای
-- دستی روی production (OQ-15 = ج) یادداشت می‌شود:
--
-- -- down (manual only — never run by Prisma):
-- -- UPDATE "AccountingPeriod" SET "openingInventoryValue"="openingInventoryValue"/10, "purchasesValue"="purchasesValue"/10, "closingInventoryValue"="closingInventoryValue"/10, "cogs"="cogs"/10, "revenue"="revenue"/10, "grossProfit"="grossProfit"/10, "periodExpenses"="periodExpenses"/10, "netProfit"="netProfit"/10, "depreciationExpense"="depreciationExpense"/10, "operatingProfit"="operatingProfit"/10, "nonOperatingIncome"="nonOperatingIncome"/10, "nonOperatingExpense"="nonOperatingExpense"/10, "wastageExpense"="wastageExpense"/10;
-- -- UPDATE "AssetDisposal" SET "proceeds"="proceeds"/10, "bookValueAtDisposal"="bookValueAtDisposal"/10, "result"="result"/10;
-- -- UPDATE "CapitalMove" SET "amount"="amount"/10;
-- -- UPDATE "Category" SET "pricingThreshold"="pricingThreshold"/10, "pricingStepBelow"="pricingStepBelow"/10, "pricingStepAtOrAbove"="pricingStepAtOrAbove"/10;
-- -- UPDATE "DepreciationEntry" SET "amount"="amount"/10, "openingBookValue"="openingBookValue"/10, "closingBookValue"="closingBookValue"/10;
-- -- UPDATE "DepreciationRun" SET "totalAmount"="totalAmount"/10;
-- -- UPDATE "ExpenseAllocation" SET "amount"="amount"/10;
-- -- UPDATE "ExpenseDoc" SET "amount"="amount"/10;
-- -- UPDATE "FixedAsset" SET "cost"="cost"/10, "salvageValue"="salvageValue"/10, "priorAccumulatedDepreciation"="priorAccumulatedDepreciation"/10;
-- -- UPDATE "ImportBatchItem" SET "unitPrice"="unitPrice"/10, "amount"="amount"/10, "discountAmount"="discountAmount"/10, "netAmount"="netAmount"/10;
-- -- UPDATE "InventoryValuationLine" SET "unitCost"="unitCost"/10, "value"="value"/10;
-- -- UPDATE "InventoryValuationSnapshot" SET "totalValue"="totalValue"/10;
-- -- UPDATE "Invoice" SET "subtotal"="subtotal"/10, "discount"="discount"/10, "total"="total"/10, "customerAmount"="customerAmount"/10, "discountAmount"="discountAmount"/10, "eligibleAmount"="eligibleAmount"/10, "sponsorAmount"="sponsorAmount"/10;
-- -- UPDATE "InvoiceItem" SET "unitPrice"="unitPrice"/10, "lineTotal"="lineTotal"/10, "purchaseUnitCost"="purchaseUnitCost"/10, "discountAmount"="discountAmount"/10;
-- -- UPDATE "Organization" SET "cashRoundingStep"="cashRoundingStep"/10, "pricingThreshold"="pricingThreshold"/10, "pricingStepBelow"="pricingStepBelow"/10, "pricingStepAtOrAbove"="pricingStepAtOrAbove"/10;
-- -- UPDATE "Payment" SET "amount"="amount"/10;
-- -- UPDATE "PaymentOut" SET "amount"="amount"/10;
-- -- UPDATE "PriceCampaign" SET "roundStep"="roundStep"/10, "charmDelta"="charmDelta"/10;
-- -- UPDATE "Product" SET "price"="price"/10, "purchasePrice"="purchasePrice"/10, "currentUnitCost"="currentUnitCost"/10;
-- -- UPDATE "ProductionInput" SET "unitCost"="unitCost"/10, "amount"="amount"/10;
-- -- UPDATE "ProductionOrder" SET "totalCost"="totalCost"/10, "outputUnitCost"="outputUnitCost"/10;
-- -- UPDATE "ProfitDistribution" SET "weightedCapital"="weightedCapital"/10, "managementAmount"="managementAmount"/10, "capitalAmount"="capitalAmount"/10, "total"="total"/10, "lossRecoveryAmount"="lossRecoveryAmount"/10;
-- -- UPDATE "PurchaseInvoice" SET "subtotal"="subtotal"/10, "discount"="discount"/10, "total"="total"/10;
-- -- UPDATE "PurchaseInvoiceItem" SET "unitPrice"="unitPrice"/10, "amount"="amount"/10, "discountAmount"="discountAmount"/10, "netAmount"="netAmount"/10, "allocatedExpense"="allocatedExpense"/10, "landedUnitCost"="landedUnitCost"/10;
-- -- UPDATE "SalesReturn" SET "refundCustomer"="refundCustomer"/10, "refundSponsor"="refundSponsor"/10, "reversedDiscount"="reversedDiscount"/10, "eligibleAmount"="eligibleAmount"/10, "totalAmount"="totalAmount"/10;
-- -- UPDATE "SalesReturnItem" SET "unitPrice"="unitPrice"/10, "lineTotal"="lineTotal"/10, "purchaseUnitCost"="purchaseUnitCost"/10, "discountAmount"="discountAmount"/10;
-- -- UPDATE "Shift" SET "openingCash"="openingCash"/10, "countedCash"="countedCash"/10, "expectedCash"="expectedCash"/10, "difference"="difference"/10;
-- -- UPDATE "SponsorAgreement" SET "ceilingPerPerson"="ceilingPerPerson"/10;
-- -- UPDATE "SponsorBeneficiary" SET "usedCeiling"="usedCeiling"/10;
-- -- UPDATE "StockMove" SET "unitCost"="unitCost"/10;
-- -- (و تنظیم `Organization.displayTomanInsteadOfRial`/`tomanDisplayScope` را به مقدار
-- --  قبل از این migration برگردانید — این migration چه آن بوده را ثبت نمی‌کند.)
-- -- 🔴 ÷۱۰ روی چهار ستون دفتر کل (JournalEntry.totalDebit/totalCredit،
-- --    JournalLine.debit/credit) هرگز زده نشود — آن‌ها هیچ‌وقت ×۱۰ نشده‌اند.
--
-- spec: docs/bazaar/tasks/rial/PACK.md §«۱»/§«۲»/§Inventory A/§Migration owner،
-- docs/bazaar/tasks/rial/cards/02.md

-- AccountingPeriod (13)
UPDATE "AccountingPeriod" SET
    "openingInventoryValue" = "openingInventoryValue" * 10,
    "purchasesValue" = "purchasesValue" * 10,
    "closingInventoryValue" = "closingInventoryValue" * 10,
    "cogs" = "cogs" * 10,
    "revenue" = "revenue" * 10,
    "grossProfit" = "grossProfit" * 10,
    "periodExpenses" = "periodExpenses" * 10,
    "netProfit" = "netProfit" * 10,
    "depreciationExpense" = "depreciationExpense" * 10,
    "operatingProfit" = "operatingProfit" * 10,
    "nonOperatingIncome" = "nonOperatingIncome" * 10,
    "nonOperatingExpense" = "nonOperatingExpense" * 10,
    "wastageExpense" = "wastageExpense" * 10;

-- AssetDisposal (3)
UPDATE "AssetDisposal" SET
    "proceeds" = "proceeds" * 10,
    "bookValueAtDisposal" = "bookValueAtDisposal" * 10,
    "result" = "result" * 10;

-- CapitalMove (1)
UPDATE "CapitalMove" SET
    "amount" = "amount" * 10;

-- Category (3)
UPDATE "Category" SET
    "pricingThreshold" = "pricingThreshold" * 10,
    "pricingStepBelow" = "pricingStepBelow" * 10,
    "pricingStepAtOrAbove" = "pricingStepAtOrAbove" * 10;

-- DepreciationEntry (3)
UPDATE "DepreciationEntry" SET
    "amount" = "amount" * 10,
    "openingBookValue" = "openingBookValue" * 10,
    "closingBookValue" = "closingBookValue" * 10;

-- DepreciationRun (1)
UPDATE "DepreciationRun" SET
    "totalAmount" = "totalAmount" * 10;

-- ExpenseAllocation (1)
UPDATE "ExpenseAllocation" SET
    "amount" = "amount" * 10;

-- ExpenseDoc (1)
UPDATE "ExpenseDoc" SET
    "amount" = "amount" * 10;

-- FixedAsset (3)
UPDATE "FixedAsset" SET
    "cost" = "cost" * 10,
    "salvageValue" = "salvageValue" * 10,
    "priorAccumulatedDepreciation" = "priorAccumulatedDepreciation" * 10;

-- ImportBatchItem (4)
UPDATE "ImportBatchItem" SET
    "unitPrice" = "unitPrice" * 10,
    "amount" = "amount" * 10,
    "discountAmount" = "discountAmount" * 10,
    "netAmount" = "netAmount" * 10;

-- InventoryValuationLine (2)
UPDATE "InventoryValuationLine" SET
    "unitCost" = "unitCost" * 10,
    "value" = "value" * 10;

-- InventoryValuationSnapshot (1)
UPDATE "InventoryValuationSnapshot" SET
    "totalValue" = "totalValue" * 10;

-- Invoice (7)
UPDATE "Invoice" SET
    "subtotal" = "subtotal" * 10,
    "discount" = "discount" * 10,
    "total" = "total" * 10,
    "customerAmount" = "customerAmount" * 10,
    "discountAmount" = "discountAmount" * 10,
    "eligibleAmount" = "eligibleAmount" * 10,
    "sponsorAmount" = "sponsorAmount" * 10;

-- InvoiceItem (4)
UPDATE "InvoiceItem" SET
    "unitPrice" = "unitPrice" * 10,
    "lineTotal" = "lineTotal" * 10,
    "purchaseUnitCost" = "purchaseUnitCost" * 10,
    "discountAmount" = "discountAmount" * 10;

-- Organization — money columns (4)
UPDATE "Organization" SET
    "cashRoundingStep" = "cashRoundingStep" * 10,
    "pricingThreshold" = "pricingThreshold" * 10,
    "pricingStepBelow" = "pricingStepBelow" * 10,
    "pricingStepAtOrAbove" = "pricingStepAtOrAbove" * 10;

-- Payment (1)
UPDATE "Payment" SET
    "amount" = "amount" * 10;

-- PaymentOut (1)
UPDATE "PaymentOut" SET
    "amount" = "amount" * 10;

-- PriceCampaign (2)
UPDATE "PriceCampaign" SET
    "roundStep" = "roundStep" * 10,
    "charmDelta" = "charmDelta" * 10;

-- Product (3)
UPDATE "Product" SET
    "price" = "price" * 10,
    "purchasePrice" = "purchasePrice" * 10,
    "currentUnitCost" = "currentUnitCost" * 10;

-- ProductionInput (2)
UPDATE "ProductionInput" SET
    "unitCost" = "unitCost" * 10,
    "amount" = "amount" * 10;

-- ProductionOrder (2)
UPDATE "ProductionOrder" SET
    "totalCost" = "totalCost" * 10,
    "outputUnitCost" = "outputUnitCost" * 10;

-- ProfitDistribution (5)
UPDATE "ProfitDistribution" SET
    "weightedCapital" = "weightedCapital" * 10,
    "managementAmount" = "managementAmount" * 10,
    "capitalAmount" = "capitalAmount" * 10,
    "total" = "total" * 10,
    "lossRecoveryAmount" = "lossRecoveryAmount" * 10;

-- PurchaseInvoice (3)
UPDATE "PurchaseInvoice" SET
    "subtotal" = "subtotal" * 10,
    "discount" = "discount" * 10,
    "total" = "total" * 10;

-- PurchaseInvoiceItem (6)
UPDATE "PurchaseInvoiceItem" SET
    "unitPrice" = "unitPrice" * 10,
    "amount" = "amount" * 10,
    "discountAmount" = "discountAmount" * 10,
    "netAmount" = "netAmount" * 10,
    "allocatedExpense" = "allocatedExpense" * 10,
    "landedUnitCost" = "landedUnitCost" * 10;

-- SalesReturn (5)
UPDATE "SalesReturn" SET
    "refundCustomer" = "refundCustomer" * 10,
    "refundSponsor" = "refundSponsor" * 10,
    "reversedDiscount" = "reversedDiscount" * 10,
    "eligibleAmount" = "eligibleAmount" * 10,
    "totalAmount" = "totalAmount" * 10;

-- SalesReturnItem (4)
UPDATE "SalesReturnItem" SET
    "unitPrice" = "unitPrice" * 10,
    "lineTotal" = "lineTotal" * 10,
    "purchaseUnitCost" = "purchaseUnitCost" * 10,
    "discountAmount" = "discountAmount" * 10;

-- Shift (4)
UPDATE "Shift" SET
    "openingCash" = "openingCash" * 10,
    "countedCash" = "countedCash" * 10,
    "expectedCash" = "expectedCash" * 10,
    "difference" = "difference" * 10;

-- SponsorAgreement (1)
UPDATE "SponsorAgreement" SET
    "ceilingPerPerson" = "ceilingPerPerson" * 10;

-- SponsorBeneficiary (1)
UPDATE "SponsorBeneficiary" SET
    "usedCeiling" = "usedCeiling" * 10;

-- StockMove (1)
UPDATE "StockMove" SET
    "unitCost" = "unitCost" * 10;

-- ۰۴، ۱۴۰۵/۰۸/۱۰: داده ریال می‌شود، ولی سه نصب موجود «نمایش تومان» می‌گیرند تا
-- مثل قدیم تومان ببینند. سازمان **تازه** از @default(false) ریال می‌گیرد — این
-- UPDATE فقط ردیف‌های موجود در لحظهٔ مهاجرت را می‌گیرد، که همان سه نصب‌اند.
-- NQ-1 = الف (۰۴، BZR-M28): صفحه‌ها ریال، فیش فروش و برگهٔ چاپ لیبل تومان —
-- یعنی دامنه همین `INVOICE_AND_PRINT` می‌ماند، نه `WHOLE_APP`.
-- 🔴 بدون WHERE روی نام/id — «همهٔ ردیف‌های موجود در لحظهٔ migration» دقیقاً همان
-- سه نصب است، چه روی production چه روی bazaar_rial_verify.
UPDATE "Organization"
   SET "displayTomanInsteadOfRial" = true,
       "tomanDisplayScope" = 'INVOICE_AND_PRINT';
