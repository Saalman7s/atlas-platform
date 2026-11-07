// GET /api/reports/period?jalaliYear=&quarter= — یا — ?jalaliYear=&month= — فاز ۱۷ گام ۵
// (docs/bazaar/features/purchasing-costing-and-investors.md §۴-۳ جدول «دو عدد سود»، §۵-۴).
// 🔴 این مسیر هیچ‌چیزی نمی‌نویسد (BRIEF ت۷): نه بستن دوره، نه CapitalMove، نه ProfitDistribution.
// فقط ADMIN/SUPER_ADMIN؛ سند ت۱۱ و ق۱۳.
//
// قرار ق۶: این مسیر پرسش‌گرهای خودش ندارد — collectPeriodInputs تنها جایی است که مجموعهٔ
// وضعیت‌ها و فیلدهای تاریخ ق۳ مکتوب شده‌اند. هر پرسش موازی «دو عدد ناسازگار» می‌سازد.
//
// قرار ق۶ (دوم): دورهٔ CLOSED اسنپ‌شات ذخیره‌شده را برمی‌گرداند و دوباره محاسبه نمی‌کند
// (BRIEF ت۶). سایر حالت‌ها محاسبهٔ زنده دارند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { jalaliQuarterRange, jalaliMonthRange } from '@/lib/periods/jalali-quarter'
import { computePeriodPL } from '@/lib/periods/period-pl'
import { collectPeriodInputs } from '@/lib/periods/collect-period-inputs'

export async function GET(req: NextRequest) {
  // ق۱۳: دسترسی — نقش ADMIN یا SUPER_ADMIN الزامی است
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // پارامترهای ورودی: jalaliYear الزامی + یکی از quarter یا month
  const sp = req.nextUrl.searchParams
  const jalaliYearRaw = sp.get('jalaliYear')
  const quarterRaw = sp.get('quarter')
  const monthRaw = sp.get('month')

  if (!jalaliYearRaw) return jsonError('jalaliYear الزامی است', 400)
  const jalaliYear = parseInt(jalaliYearRaw, 10)
  if (isNaN(jalaliYear) || jalaliYear < 1300 || jalaliYear > 1500)
    return jsonError('jalaliYear نامعتبر است', 400)

  const hasQuarter = quarterRaw !== null
  const hasMonth = monthRaw !== null

  if (!hasQuarter && !hasMonth) return jsonError('یکی از quarter یا month الزامی است', 400)
  if (hasQuarter && hasMonth) return jsonError('quarter و month همزمان مجاز نیستند', 400)

  if (hasQuarter) {
    const quarter = parseInt(quarterRaw!, 10)
    if (isNaN(quarter) || quarter < 1 || quarter > 4) return jsonError('quarter باید بین ۱ تا ۴ باشد', 400)

    // قرار ق۶: دورهٔ CLOSED اسنپ‌شات ذخیره‌شده را بدون محاسبهٔ مجدد برمی‌گرداند
    const period = await db.accountingPeriod.findUnique({
      where: {
        organizationId_jalaliYear_quarter: { organizationId, jalaliYear, quarter },
      },
      include: {
        distributions: {
          include: {
            stakeholder: { select: { id: true, name: true } },
          },
        },
        // فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۳) — فقط برای شاخهٔ CLOSED پایین‌تر استفاده می‌شود؛
        // یک کوئری همان است که از قبل بود، فیلد تازه فقط به همین include اضافه شده.
        depreciationApprovedBy: { select: { name: true } },
      },
    })

    if (period?.status === 'CLOSED') {
      // قرار ق۱۴: entriesReissueRequired و reopenCount در پاسخ snapshot — کارت ۱۲ آن را نشان می‌دهد
      const distributions = period.distributions.map((d) => ({
        stakeholderId: d.stakeholderId,
        stakeholderName: d.stakeholder.name,
        weightedCapital: d.weightedCapital,
        managementAmount: d.managementAmount,
        capitalAmount: d.capitalAmount,
        total: d.total,
        lossRecoveryAmount: d.lossRecoveryAmount,
        settlement: d.settlement,
      }))

      return NextResponse.json({
        success: true,
        data: {
          computed: 'snapshot' as const,
          jalaliYear,
          quarter,
          month: null,
          openingInventoryValue: period.openingInventoryValue,
          purchasesValue: period.purchasesValue,
          closingInventoryValue: period.closingInventoryValue,
          cogs: period.cogs,
          revenue: period.revenue,
          grossProfit: period.grossProfit,
          periodExpenses: period.periodExpenses,
          // ق۱۰ (کارت ۲۰): دورهٔ بسته — خواندن ستون، نه فرمول دوم؛ operatingProfit کنار
          // nonOperatingIncome/nonOperatingExpense ذخیره‌شده‌اند، computePeriodPL این‌جا
          // صدا زده نمی‌شود. nonOperatingResult از همان دو ستون غیرعملیاتی ساخته می‌شود.
          operatingProfit: period.operatingProfit,
          nonOperatingIncome: period.nonOperatingIncome,
          nonOperatingExpense: period.nonOperatingExpense,
          nonOperatingResult: period.nonOperatingIncome - period.nonOperatingExpense,
          netProfit: period.netProfit,
          uncostedProductCount: period.uncostedProductCount,
          negativeQtyProductCount: period.negativeQtyProductCount,
          // ق۱۰: هیچ فیلد استهلاک — نه برآوردی، نه دستی — در این پاسخ نیست
          depreciationIncluded: false as const,
          // فاز ۲۱ §۵-۴: دورهٔ بسته، ستون‌های فریزشده — هرگز دوباره‌محاسبه (BRIEF ت۶)
          depreciationExpense: period.depreciationExpense,
          // فاز ۱۹ کارت ۲۲e (پ۱۱): دورهٔ بسته — خواندن ستون ذخیره‌شدهٔ
          // AccountingPeriod.wastageExpense، عیناً همان مرز depreciationExpense بالا؛
          // هیچ دوباره‌محاسبه‌ای اینجا نیست.
          wastageExpense: period.wastageExpense,
          depreciationCoverage: period.depreciationCoverage,
          // فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۳/۵) — دورهٔ بسته: مقدار واقعی یا null (هنوز تأیید
          // نشده). کارت ۳۳ این را به coverage.approval می‌دهد.
          depreciationApproval: period.depreciationApprovedAt
            ? { approvedAt: period.depreciationApprovedAt, approvedByName: period.depreciationApprovedBy?.name ?? null }
            : null,
          // فاز ۲۱ کارت ۴۵ (OQ-9): این شاخه snapshotِ دورهٔ بسته است — close-period.ts
          // همین دو ستون را هم‌زمان با depreciationExpense/depreciationCoverage فریز
          // می‌کند، پس اینجا خواندن ستون است، نه محاسبهٔ دوباره (ق۶ پک). قید اطلاعاتی
          // «هیچ دارایی‌ای مشمول استهلاک نیست» روی دورهٔ بسته هم می‌ماند؛ بازگشایی هر
          // دو را به false/0 برمی‌گرداند (`clearDepreciationNoneSubjectSnapshot`).
          depreciationNoneSubject: period.depreciationNoneSubject,
          depreciationAssetCount: period.depreciationAssetCount,
          distributions,
          // ق۱۴: این دو فیلد فقط در snapshot هستند — live همیشه ۰/false است
          entriesReissueRequired: period.entriesReissueRequired,
          reopenCount: period.reopenCount,
        },
      })
    }

    // OPEN یا وجود ندارد — محاسبهٔ زنده
    const range = jalaliQuarterRange(jalaliYear, quarter)
    const inputs = await collectPeriodInputs(db, organizationId, range)
    const pl = computePeriodPL(inputs)

    return NextResponse.json({
      success: true,
      data: {
        computed: 'live' as const,
        jalaliYear,
        quarter,
        month: null,
        openingInventoryValue: pl.openingInventoryValue,
        // ق۱: مانند close-period.ts:110 خریدها + هزینهٔ تبدیل تولید (نه totalCost که double-count می‌شود)
        purchasesValue: inputs.purchasesValue + inputs.productionConversionValue,
        closingInventoryValue: pl.closingInventoryValue,
        cogs: pl.cogs,
        revenue: pl.revenue,
        grossProfit: pl.grossProfit,
        periodExpenses: pl.periodExpenses,
        // ق۱۰ (کارت ۲۰): زنده — operatingProfit و دو ستون nonOperating* همگی مستقیم از
        // pl که از computePeriodPL آمده، هیچ فرمول موازی.
        operatingProfit: pl.operatingProfit,
        nonOperatingIncome: pl.nonOperatingIncome,
        nonOperatingExpense: pl.nonOperatingExpense,
        // nonOperatingIncome − nonOperatingExpense، از قبل داخل pl محاسبه‌شده.
        nonOperatingResult: pl.nonOperatingResult,
        netProfit: pl.netProfit,
        uncostedProductCount: inputs.uncostedProductCount,
        negativeQtyProductCount: inputs.negativeQtyProductCount,
        depreciationIncluded: false as const,
        // فاز ۲۱ §۵-۴: محاسبهٔ زنده — همان resolvePeriodDepreciation که collectPeriodInputs
        // برای این دوره صدا زده، هرگز یک کوئری موازی تازه (ق۶ پک)
        depreciationExpense: inputs.depreciationExpense,
        // فاز ۱۹ کارت ۲۲e (پ۱۱): محاسبهٔ زنده — مستقیم از همان inputs که
        // collectPeriodInputs (کارت ۰۸) بالا ساخته، همان مرز ق۶ پک.
        wastageExpense: inputs.wastageExpense,
        depreciationCoverage: inputs.depreciationCoverage,
        // فاز ۲۱ کارت ۴۳ — مستقیم از همان inputs که بالا collectPeriodInputs ساخته
        // (کارت ۳۶)، بدون کوئری یا دوباره‌محاسبهٔ تازه (ق۶ پک).
        depreciationNoneSubject: inputs.depreciationNoneSubject,
        depreciationAssetCount: inputs.depreciationAssetCount,
        // فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۳) — دورهٔ باز همیشه null، بدون کوئری تازه: تأیید
        // فقط روی دورهٔ بسته معنا دارد و بازگشایی آن را از قبل NULL کرده.
        depreciationApproval: null,
        // ق۶: live سهم توزیع‌نشده را منتشر نمی‌کند — توزیع فقط پس از بستن قطعی است
        distributions: null,
        // ق۱۴: اگر ردیف AccountingPeriod وجود دارد (OPEN بعد از بازگشایی) مقادیر واقعی را برمی‌گرداند؛ اگر نه ۰/false
        reopenCount: period?.reopenCount ?? 0,
        entriesReissueRequired: period?.entriesReissueRequired ?? false,
      },
    })
  }

  // ماهانه — همیشه محاسبهٔ زنده (BRIEF ت۷: ماهانه هیچ‌چیزی نمی‌نویسد)
  const month = parseInt(monthRaw!, 10)
  if (isNaN(month) || month < 1 || month > 12) return jsonError('month باید بین ۱ تا ۱۲ باشد', 400)

  const range = jalaliMonthRange(jalaliYear, month)
  const inputs = await collectPeriodInputs(db, organizationId, range)
  const pl = computePeriodPL(inputs)

  return NextResponse.json({
    success: true,
    data: {
      computed: 'live' as const,
      jalaliYear,
      quarter: null,
      month,
      openingInventoryValue: pl.openingInventoryValue,
      purchasesValue: pl.purchasesValue,
      closingInventoryValue: pl.closingInventoryValue,
      cogs: pl.cogs,
      revenue: pl.revenue,
      grossProfit: pl.grossProfit,
      periodExpenses: pl.periodExpenses,
      // ق۱۰ (کارت ۲۰): ماهانه هم همان pl زنده — همان مرز ق۶ پک.
      operatingProfit: pl.operatingProfit,
      nonOperatingIncome: pl.nonOperatingIncome,
      nonOperatingExpense: pl.nonOperatingExpense,
      nonOperatingResult: pl.nonOperatingResult,
      netProfit: pl.netProfit,
      uncostedProductCount: inputs.uncostedProductCount,
      negativeQtyProductCount: inputs.negativeQtyProductCount,
      depreciationIncluded: false as const,
      // فاز ۲۱ §۵-۴: ماهانه هم همان resolver، همان collectPeriodInputs (ق۶ پک)
      depreciationExpense: inputs.depreciationExpense,
      // فاز ۱۹ کارت ۲۲e (پ۱۱): ماهانه هم همان inputs ماهانه که بالا ساخته شده، همان مرز ق۶ پک.
      wastageExpense: inputs.wastageExpense,
      depreciationCoverage: inputs.depreciationCoverage,
      // فاز ۲۱ کارت ۴۳ — همان inputs ماهانهٔ بالا (کارت ۳۶)، همان مرز ق۶ پک.
      depreciationNoneSubject: inputs.depreciationNoneSubject,
      depreciationAssetCount: inputs.depreciationAssetCount,
      // فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۳) — ماهانه هرگز AccountingPeriod ندارد، پس هیچ‌وقت تأیید.
      depreciationApproval: null,
      // ماهانه هرگز توزیع ندارد و هرگز AccountingPeriod ندارد (BRIEF ت۷)
      distributions: null,
      reopenCount: 0,
      entriesReissueRequired: false,
    },
  })
}
