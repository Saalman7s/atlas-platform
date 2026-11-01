import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { toRial, toRialOrNull } from './money/decimal'

const adapter = new PrismaPg({ connectionString: process.env.BAZAAR_DATABASE_URL })

// کارت ۰۱b — مرز خواندن: ۹۲ فیلد پولی (`PACK.md` §Inventory A) به `number` (ریال)
// نگاشت می‌شوند، گروه‌بندی به‌ازای مدل، به ترتیب خود schema.prisma — تا با
// §Inventory A چشمی diff شوند. هر خط برای یک فیلد؛ nullableها با `toRialOrNull`.
//
// 🔴 این دو گروه عمداً در این فهرست نیستند:
//   ۱) JournalLine.exchangeRate (Decimal(20,6)) و JournalLine.foreignAmount
//      (Decimal(20,4)) — ارز خارجی (ت۲۱)، واقعاً اعشاری‌اند؛ نگاشت به number این‌جا
//      نرخ را بی‌صدا truncate می‌کرد.
//   ۲) JournalEntry.totalDebit/totalCredit و JournalLine.debit/credit — این‌ها
//      BigInt اند و مرز string موجودشان را در app/api/journal-entries/shared.ts
//      نگه می‌دارند؛ آن فایل دست نمی‌خورد.
// کارت ۰۱c — تست‌های یکپارچهٔ `lib/**/*.test.ts` کلاینت خودشان را مستقیم با
// `new PrismaClient(...)` می‌سازند (اتصال جدا از singleton این فایل)، نه از `db` صادرشدهٔ
// پایین. بدون همین extension آن کلاینت خام `Prisma.Decimal` پس می‌داد و نه با تایپ تازهٔ
// `Tx`/`Db` جور می‌شد، نه با روخوانی `number`ایِ بقیهٔ برنامه — پس همین تابع صادر شده تا
// هر تست با `applyMoneyExtension(new PrismaClient(...))` همان مرز را بگیرد.
export function applyMoneyExtension<T extends PrismaClient>(client: T) {
  return client.$extends({
    result: {
      organization: {
        pricingThreshold: { needs: { pricingThreshold: true }, compute: (row) => toRial(row.pricingThreshold) },
        pricingStepBelow: { needs: { pricingStepBelow: true }, compute: (row) => toRial(row.pricingStepBelow) },
        pricingStepAtOrAbove: {
          needs: { pricingStepAtOrAbove: true },
          compute: (row) => toRial(row.pricingStepAtOrAbove),
        },
        cashRoundingStep: { needs: { cashRoundingStep: true }, compute: (row) => toRial(row.cashRoundingStep) },
      },
      category: {
        pricingThreshold: { needs: { pricingThreshold: true }, compute: (row) => toRialOrNull(row.pricingThreshold) },
        pricingStepBelow: { needs: { pricingStepBelow: true }, compute: (row) => toRialOrNull(row.pricingStepBelow) },
        pricingStepAtOrAbove: {
          needs: { pricingStepAtOrAbove: true },
          compute: (row) => toRialOrNull(row.pricingStepAtOrAbove),
        },
      },
      priceCampaign: {
        roundStep: { needs: { roundStep: true }, compute: (row) => toRial(row.roundStep) },
        charmDelta: { needs: { charmDelta: true }, compute: (row) => toRial(row.charmDelta) },
      },
      product: {
        price: { needs: { price: true }, compute: (row) => toRialOrNull(row.price) },
        purchasePrice: { needs: { purchasePrice: true }, compute: (row) => toRialOrNull(row.purchasePrice) },
        currentUnitCost: { needs: { currentUnitCost: true }, compute: (row) => toRialOrNull(row.currentUnitCost) },
      },
      importBatchItem: {
        unitPrice: { needs: { unitPrice: true }, compute: (row) => toRial(row.unitPrice) },
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
        discountAmount: { needs: { discountAmount: true }, compute: (row) => toRial(row.discountAmount) },
        netAmount: { needs: { netAmount: true }, compute: (row) => toRial(row.netAmount) },
      },
      invoice: {
        subtotal: { needs: { subtotal: true }, compute: (row) => toRial(row.subtotal) },
        discount: { needs: { discount: true }, compute: (row) => toRial(row.discount) },
        total: { needs: { total: true }, compute: (row) => toRial(row.total) },
        sponsorAmount: { needs: { sponsorAmount: true }, compute: (row) => toRial(row.sponsorAmount) },
        customerAmount: { needs: { customerAmount: true }, compute: (row) => toRial(row.customerAmount) },
        discountAmount: { needs: { discountAmount: true }, compute: (row) => toRial(row.discountAmount) },
        eligibleAmount: { needs: { eligibleAmount: true }, compute: (row) => toRial(row.eligibleAmount) },
      },
      sponsorAgreement: {
        ceilingPerPerson: { needs: { ceilingPerPerson: true }, compute: (row) => toRial(row.ceilingPerPerson) },
      },
      sponsorBeneficiary: {
        usedCeiling: { needs: { usedCeiling: true }, compute: (row) => toRial(row.usedCeiling) },
      },
      invoiceItem: {
        unitPrice: { needs: { unitPrice: true }, compute: (row) => toRial(row.unitPrice) },
        lineTotal: { needs: { lineTotal: true }, compute: (row) => toRial(row.lineTotal) },
        discountAmount: { needs: { discountAmount: true }, compute: (row) => toRial(row.discountAmount) },
        purchaseUnitCost: { needs: { purchaseUnitCost: true }, compute: (row) => toRial(row.purchaseUnitCost) },
      },
      salesReturn: {
        refundCustomer: { needs: { refundCustomer: true }, compute: (row) => toRial(row.refundCustomer) },
        refundSponsor: { needs: { refundSponsor: true }, compute: (row) => toRial(row.refundSponsor) },
        reversedDiscount: { needs: { reversedDiscount: true }, compute: (row) => toRial(row.reversedDiscount) },
        eligibleAmount: { needs: { eligibleAmount: true }, compute: (row) => toRial(row.eligibleAmount) },
        totalAmount: { needs: { totalAmount: true }, compute: (row) => toRial(row.totalAmount) },
      },
      salesReturnItem: {
        unitPrice: { needs: { unitPrice: true }, compute: (row) => toRial(row.unitPrice) },
        lineTotal: { needs: { lineTotal: true }, compute: (row) => toRial(row.lineTotal) },
        discountAmount: { needs: { discountAmount: true }, compute: (row) => toRial(row.discountAmount) },
        purchaseUnitCost: { needs: { purchaseUnitCost: true }, compute: (row) => toRial(row.purchaseUnitCost) },
      },
      shift: {
        openingCash: { needs: { openingCash: true }, compute: (row) => toRial(row.openingCash) },
        countedCash: { needs: { countedCash: true }, compute: (row) => toRialOrNull(row.countedCash) },
        expectedCash: { needs: { expectedCash: true }, compute: (row) => toRialOrNull(row.expectedCash) },
        difference: { needs: { difference: true }, compute: (row) => toRialOrNull(row.difference) },
      },
      payment: {
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
      },
      stockMove: {
        unitCost: { needs: { unitCost: true }, compute: (row) => toRialOrNull(row.unitCost) },
      },
      purchaseInvoice: {
        subtotal: { needs: { subtotal: true }, compute: (row) => toRial(row.subtotal) },
        discount: { needs: { discount: true }, compute: (row) => toRial(row.discount) },
        total: { needs: { total: true }, compute: (row) => toRial(row.total) },
      },
      purchaseInvoiceItem: {
        unitPrice: { needs: { unitPrice: true }, compute: (row) => toRial(row.unitPrice) },
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
        discountAmount: { needs: { discountAmount: true }, compute: (row) => toRial(row.discountAmount) },
        netAmount: { needs: { netAmount: true }, compute: (row) => toRial(row.netAmount) },
        allocatedExpense: { needs: { allocatedExpense: true }, compute: (row) => toRial(row.allocatedExpense) },
        landedUnitCost: { needs: { landedUnitCost: true }, compute: (row) => toRial(row.landedUnitCost) },
      },
      paymentOut: {
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
      },
      expenseDoc: {
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
      },
      expenseAllocation: {
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
      },
      productionOrder: {
        totalCost: { needs: { totalCost: true }, compute: (row) => toRial(row.totalCost) },
        outputUnitCost: { needs: { outputUnitCost: true }, compute: (row) => toRial(row.outputUnitCost) },
      },
      productionInput: {
        unitCost: { needs: { unitCost: true }, compute: (row) => toRial(row.unitCost) },
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
      },
      capitalMove: {
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
      },
      accountingPeriod: {
        openingInventoryValue: {
          needs: { openingInventoryValue: true },
          compute: (row) => toRial(row.openingInventoryValue),
        },
        purchasesValue: { needs: { purchasesValue: true }, compute: (row) => toRial(row.purchasesValue) },
        closingInventoryValue: {
          needs: { closingInventoryValue: true },
          compute: (row) => toRial(row.closingInventoryValue),
        },
        cogs: { needs: { cogs: true }, compute: (row) => toRial(row.cogs) },
        revenue: { needs: { revenue: true }, compute: (row) => toRial(row.revenue) },
        grossProfit: { needs: { grossProfit: true }, compute: (row) => toRial(row.grossProfit) },
        periodExpenses: { needs: { periodExpenses: true }, compute: (row) => toRial(row.periodExpenses) },
        netProfit: { needs: { netProfit: true }, compute: (row) => toRial(row.netProfit) },
        operatingProfit: { needs: { operatingProfit: true }, compute: (row) => toRial(row.operatingProfit) },
        nonOperatingIncome: {
          needs: { nonOperatingIncome: true },
          compute: (row) => toRial(row.nonOperatingIncome),
        },
        nonOperatingExpense: {
          needs: { nonOperatingExpense: true },
          compute: (row) => toRial(row.nonOperatingExpense),
        },
        depreciationExpense: {
          needs: { depreciationExpense: true },
          compute: (row) => toRial(row.depreciationExpense),
        },
        wastageExpense: { needs: { wastageExpense: true }, compute: (row) => toRial(row.wastageExpense) },
      },
      profitDistribution: {
        weightedCapital: { needs: { weightedCapital: true }, compute: (row) => toRial(row.weightedCapital) },
        managementAmount: { needs: { managementAmount: true }, compute: (row) => toRial(row.managementAmount) },
        capitalAmount: { needs: { capitalAmount: true }, compute: (row) => toRial(row.capitalAmount) },
        total: { needs: { total: true }, compute: (row) => toRial(row.total) },
        lossRecoveryAmount: {
          needs: { lossRecoveryAmount: true },
          compute: (row) => toRial(row.lossRecoveryAmount),
        },
      },
      inventoryValuationSnapshot: {
        totalValue: { needs: { totalValue: true }, compute: (row) => toRial(row.totalValue) },
      },
      inventoryValuationLine: {
        unitCost: { needs: { unitCost: true }, compute: (row) => toRialOrNull(row.unitCost) },
        value: { needs: { value: true }, compute: (row) => toRial(row.value) },
      },
      fixedAsset: {
        cost: { needs: { cost: true }, compute: (row) => toRial(row.cost) },
        salvageValue: { needs: { salvageValue: true }, compute: (row) => toRial(row.salvageValue) },
        priorAccumulatedDepreciation: {
          needs: { priorAccumulatedDepreciation: true },
          compute: (row) => toRial(row.priorAccumulatedDepreciation),
        },
      },
      depreciationRun: {
        totalAmount: { needs: { totalAmount: true }, compute: (row) => toRial(row.totalAmount) },
      },
      depreciationEntry: {
        amount: { needs: { amount: true }, compute: (row) => toRial(row.amount) },
        openingBookValue: { needs: { openingBookValue: true }, compute: (row) => toRial(row.openingBookValue) },
        closingBookValue: { needs: { closingBookValue: true }, compute: (row) => toRial(row.closingBookValue) },
      },
      assetDisposal: {
        proceeds: { needs: { proceeds: true }, compute: (row) => toRial(row.proceeds) },
        bookValueAtDisposal: {
          needs: { bookValueAtDisposal: true },
          compute: (row) => toRial(row.bookValueAtDisposal),
        },
        result: { needs: { result: true }, compute: (row) => toRial(row.result) },
      },
    },
  })
}

function buildClient() {
  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
  return applyMoneyExtension(client)
}

export type Db = ReturnType<typeof buildClient>
// کارت ۰۱c — دنی‌لیست واقعی `Prisma.TransactionClient` (`ITXClientDenyList` در
// @prisma/client/runtime) فقط `$connect`/`$disconnect`/`$on`/`$use`/`$extends` است؛
// `$transaction` در آن نیست، چون Prisma تراکنش‌های تودرتو (savepoint) را از همان
// `tx` می‌پذیرد. فهرست قبلی این‌جا اشتباهاً `$transaction` را هم حذف می‌کرد —
// lib/inventory/wastage-expense-category.ts و دو فایل دیگر از همین Tx یک
// savepoint می‌گیرند (`tx.$transaction((sp) => …)`) و با دنی‌لیست نادرست کامپایل
// نمی‌شد.
/** داخل $transaction — همان کلاینت گسترده، منهای متدهای سطح-اتصال. جایگزین Prisma.TransactionClient. */
export type Tx = Omit<Db, '$connect' | '$disconnect' | '$on' | '$extends' | '$use'>

const globalForPrisma = globalThis as unknown as { db: Db | undefined }

export const db = globalForPrisma.db ?? buildClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.db = db

export * from '@prisma/bazaar-client'
