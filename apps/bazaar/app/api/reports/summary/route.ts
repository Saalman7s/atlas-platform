// GET /api/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD — فاز ۹
// (docs/bazaar/features/dashboard-and-reports.md). فقط ADMIN/SUPER_ADMIN؛ فقط می‌خواند.
// بند ۴ سند: حجم دادهٔ یک نمایشگاه چند روزه چند هزار ردیف است — findMany + reduce در
// جاوااسکریپت کافی است، دنبال groupBy پیچیدهٔ Prisma یا SQL خام نرو.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { computeGrossProfit, sumItemsProfit, type ReportLineItem } from '@/lib/reports/compute-gross-profit'
import { tehranDateRangeToUtc, tehranDayKey } from '@/lib/reports/date-range'

function todayIsoInTehran(): string {
  const shifted = new Date(Date.now() + 3.5 * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 10)
}

export interface SupplierBreakdownLineItem extends ReportLineItem {
  supplierId: string | null
}

export interface SupplierBreakdownRow {
  supplierId: string
  supplierName: string
  totalAmount: number
  grossProfit: number
}

/**
 * بند ۵: تفکیک تأمین‌کننده — از InvoiceItem.supplierId اسنپ‌شات (نه Product.supplierId
 * فعلی)، نت‌شده با سود مرجوعی‌های همان بازه (SalesReturnItem.supplierId، همان اسنپ‌شات).
 *
 * کارت ۲۴b/۲۴c: قلم بی‌تأمین‌کننده (کالای خود فروشگاه، supplierId: null) — هم در فروش،
 * هم در مرجوعی — در این تفکیک شرکت نمی‌کند؛ هیچ سطری برایش ساخته نمی‌شود و سود مرجوعی‌اش
 * هم جایی برای کسرشدن ندارد. totalSales و grossProfit کل (بیرون از این تابع) از همهٔ
 * اقلام بدون فیلتر تأمین‌کننده حساب می‌شوند و با این صرف‌نظر تغییر نمی‌کنند.
 */
export function buildSupplierBreakdown(
  invoiceItems: SupplierBreakdownLineItem[],
  returnItems: SupplierBreakdownLineItem[],
  supplierNameById: Map<string, string>,
): SupplierBreakdownRow[] {
  const supplierMap = new Map<string, SupplierBreakdownRow>()
  for (const item of invoiceItems) {
    if (item.supplierId === null) continue
    let row = supplierMap.get(item.supplierId)
    if (!row) {
      row = {
        supplierId: item.supplierId,
        supplierName: supplierNameById.get(item.supplierId) ?? '—',
        totalAmount: 0,
        grossProfit: 0,
      }
      supplierMap.set(item.supplierId, row)
    }
    row.totalAmount += item.lineTotal
    row.grossProfit += sumItemsProfit([item])
  }
  // سود مرجوعی هم به‌ازای تأمین‌کنندهٔ اسنپ‌شات‌شدهٔ خودش از سود این تأمین‌کننده کم شود —
  // منطبق با فرمول بند ۳ که سود ناخالص کل را هم به همین ترتیب نت می‌کند.
  for (const item of returnItems) {
    if (item.supplierId === null) continue
    const row = supplierMap.get(item.supplierId)
    if (row) row.grossProfit -= sumItemsProfit([item])
  }
  return Array.from(supplierMap.values()).sort((a, b) => b.totalAmount - a.totalAmount)
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const today = todayIsoInTehran()
  const fromParam = sp.get('from') || today
  const toParam = sp.get('to') || today
  const { gte, lte } = tehranDateRangeToUtc(fromParam, toParam)

  const [invoices, salesReturns, suppliers, payments] = await Promise.all([
    db.invoice.findMany({
      where: { organizationId, status: 'CONFIRMED', confirmedAt: { gte, lte } },
      select: {
        id: true,
        total: true,
        customerAmount: true,
        sponsorAmount: true,
        confirmedAt: true,
        beneficiaryId: true,
        items: {
          select: {
            productId: true,
            productName: true,
            qty: true,
            lineTotal: true,
            discountAmount: true,
            supplierId: true,
            purchaseUnitCost: true,
            isFreebie: true,
            product: { select: { categoryId: true, category: { select: { name: true } } } },
          },
        },
      },
    }),
    db.salesReturn.findMany({
      where: { organizationId, status: 'CONFIRMED', confirmedAt: { gte, lte } },
      select: {
        id: true,
        totalAmount: true,
        items: {
          select: { qty: true, lineTotal: true, discountAmount: true, purchaseUnitCost: true, supplierId: true },
        },
      },
    }),
    db.supplier.findMany({ where: { organizationId }, select: { id: true, name: true } }),
    db.payment.findMany({
      where: { organizationId, status: 'SUCCESS', createdAt: { gte, lte } },
      select: { method: true, amount: true },
    }),
  ])

  const supplierNameById = new Map(suppliers.map((s) => [s.id, s.name]))

  // بند ۱: کارت‌های KPI
  const totalSales = invoices.reduce((sum, inv) => sum + inv.customerAmount + inv.sponsorAmount, 0)
  const invoiceCount = invoices.length
  const avgInvoiceAmount = invoiceCount > 0 ? Math.round(totalSales / invoiceCount) : 0

  const allInvoiceItems = invoices.flatMap((inv) => inv.items)
  const allReturnItems: SupplierBreakdownLineItem[] = salesReturns.flatMap((r) => r.items)
  const grossProfit = computeGrossProfit(allInvoiceItems, allReturnItems)

  // اشانتیون‌ها: تعداد کل قطعات و تعداد سطرهای اشانتیون (بیرون از درآمد — OQ-5 ب)
  const freebieItems = allInvoiceItems.filter((item) => item.isFreebie)
  const freebies = {
    qty: freebieItems.reduce((sum, item) => sum + item.qty, 0),
    lineCount: freebieItems.length,
  }

  // بند ۲: نمودار روند فروش روزانه (بر مبنای تاریخ تأیید فاکتور، روز تقویمی تهران)
  const dailyTrendMap = new Map<string, number>()
  for (const inv of invoices) {
    if (!inv.confirmedAt) continue
    const key = tehranDayKey(inv.confirmedAt)
    dailyTrendMap.set(key, (dailyTrendMap.get(key) ?? 0) + inv.customerAmount + inv.sponsorAmount)
  }
  const dailyTrend = Array.from(dailyTrendMap.entries())
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => a.date.localeCompare(b.date))

  // بند ۳: پرفروش‌ترین کالاها — Top 10 بر مبنای جمع مبلغ
  const productMap = new Map<
    string,
    { productId: string; productName: string; qty: number; totalAmount: number; freebieQty: number }
  >()
  for (const item of allInvoiceItems) {
    let row = productMap.get(item.productId)
    if (!row) {
      row = { productId: item.productId, productName: item.productName, qty: 0, totalAmount: 0, freebieQty: 0 }
      productMap.set(item.productId, row)
    }
    row.qty += item.qty
    row.totalAmount += item.lineTotal
    if (item.isFreebie) row.freebieQty += item.qty
  }
  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 10)

  // بند ۴: تفکیک دسته‌بندی
  const categoryMap = new Map<string, { categoryId: string; categoryName: string; totalAmount: number }>()
  for (const item of allInvoiceItems) {
    const categoryId = item.product.categoryId
    const categoryName = item.product.category.name
    let row = categoryMap.get(categoryId)
    if (!row) {
      row = { categoryId, categoryName, totalAmount: 0 }
      categoryMap.set(categoryId, row)
    }
    row.totalAmount += item.lineTotal
  }
  const categoryBreakdown = Array.from(categoryMap.values()).sort((a, b) => b.totalAmount - a.totalAmount)

  // بند ۵: تفکیک تأمین‌کننده — کارت ۲۴c: تابع خالص buildSupplierBreakdown (بالای فایل)
  // null-safe هم برای InvoiceItem.supplierId هم برای SalesReturnItem.supplierId است
  const supplierBreakdown = buildSupplierBreakdown(allInvoiceItems, allReturnItems, supplierNameById)

  // بند ۶: تفکیک روش پرداخت — همان الگوی paymentBreakdown شیفت، برای کل بازه
  const paymentMap = new Map<string, { method: string; amount: number; count: number }>()
  for (const p of payments) {
    let row = paymentMap.get(p.method)
    if (!row) {
      row = { method: p.method, amount: 0, count: 0 }
      paymentMap.set(p.method, row)
    }
    row.amount += p.amount
    row.count += 1
  }
  const paymentBreakdown = Array.from(paymentMap.values())

  // بند ۷: وضعیت طرح شرکت پشتیبان — بنفعیانی که در همین بازه فاکتور CONFIRMED داشته‌اند
  const beneficiaryIds = Array.from(new Set(invoices.map((inv) => inv.beneficiaryId).filter((id): id is string => !!id)))
  let sponsorStatus: {
    beneficiaryId: string
    nationalId: string
    fullName: string | null
    sponsorCompanyName: string
    usedCeiling: number
    ceilingPerPerson: number
    percentUsed: number
  }[] = []
  if (beneficiaryIds.length > 0) {
    const beneficiaries = await db.sponsorBeneficiary.findMany({
      where: { id: { in: beneficiaryIds } },
      include: { sponsorCompany: { select: { id: true, name: true } } },
    })
    const companyIds = Array.from(new Set(beneficiaries.map((b) => b.sponsorCompanyId)))
    const agreements = await db.sponsorAgreement.findMany({
      where: { organizationId, sponsorCompanyId: { in: companyIds }, isActive: true },
    })
    sponsorStatus = beneficiaries.map((b) => {
      // اولویت با قرارداد مختص همین نمایشگاه، وگرنه قراردادی بدون نمایشگاه (پیش‌فرض شرکت)
      const agreement =
        agreements.find((a) => a.sponsorCompanyId === b.sponsorCompanyId && a.exhibitionId === b.exhibitionId) ??
        agreements.find((a) => a.sponsorCompanyId === b.sponsorCompanyId && a.exhibitionId === null)
      const ceilingPerPerson = agreement?.ceilingPerPerson ?? 0
      const percentUsed = ceilingPerPerson > 0 ? Math.round((b.usedCeiling / ceilingPerPerson) * 100) : 0
      return {
        beneficiaryId: b.id,
        nationalId: b.nationalId,
        fullName: b.fullName,
        sponsorCompanyName: b.sponsorCompany.name,
        usedCeiling: b.usedCeiling,
        ceilingPerPerson,
        percentUsed,
      }
    })
    sponsorStatus.sort((a, b) => b.percentUsed - a.percentUsed)
  }

  // بند ۸: مرجوعی‌ها
  const returnsSummary = {
    count: salesReturns.length,
    totalAmount: salesReturns.reduce((sum, r) => sum + r.totalAmount, 0),
  }

  return NextResponse.json({
    success: true,
    data: {
      range: { from: fromParam, to: toParam },
      kpi: { totalSales, grossProfit, invoiceCount, avgInvoiceAmount, freebies },
      dailyTrend,
      topProducts,
      categoryBreakdown,
      supplierBreakdown,
      paymentBreakdown,
      sponsorStatus,
      returns: returnsSummary,
    },
  })
}
