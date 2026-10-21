// فاز ۲۱ — دفتر دارایی ثابت.
// کپی از: apps/bazaar/app/api/expenses/route.ts (شکل route) و
//         apps/bazaar/app/api/expense-categories/route.ts (الگوی مرجع ساده)
// به‌روز‌شده: کارت ۳۷ — پیش‌فرض «ماه بعد از اکتساب» لغو؛ دارایی تازه «نه مشمول» (NULL) است.
//   تاریخ آمادهٔ بهره‌برداری فقط از in-service/route.ts نوشته می‌شود.
//
// ق۱ پک: دارایی ثابت هیچ StockMove، Product یا PurchaseInvoiceItem نمی‌سازد.
//         cost هرگز وارد purchasesValue یا cogs نمی‌شود.
// ق۲ پک: اگر بهای دارایی از جیب سرمایه‌گذار پرداخت شده، PaymentOut با fixedAssetId +
//         CapitalMove نوع CONTRIBUTION ساخته می‌شود — همان منطق payments-out/route.ts.
//
// 🔴 DISPOSED هرگز این‌جا ست نمی‌شود — تنها route واگذاری کارت ۰۷ است.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'

// ── اسکیمای ورودی پرداخت — همتای paymentOutCreateSchema بدون سند مبدأ ──────────
const paymentInputSchema = z.object({
  amount: z.number().int('مبلغ پرداخت باید عدد صحیح باشد').min(1, 'مبلغ پرداخت باید بزرگ‌تر از صفر باشد'),
  method: z.enum(['CASH', 'CARD_TRANSFER', 'CARD_READER'] as const),
  paidAt: z.string().min(1, 'تاریخ پرداخت الزامی است'),
  /** null = از صندوق شرکت. پر = این شخص مستقیماً پرداخت کرده ⟹ آوردهٔ نقدی CONTRIBUTION */
  paidByStakeholderId: z.string().trim().nullable().optional(),
  ref: z.string().trim().nullable().optional(),
  cardMask: z.string().trim().nullable().optional(),
  note: z.string().trim().nullable().optional(),
})

const createSchema = z
  .object({
    name: z.string().trim().min(1, 'نام دارایی الزامی است'),
    code: z.string().trim().nullable().optional(),
    assetGroupId: z.string().trim().nullable().optional(),
    supplierId: z.string().trim().nullable().optional(),
    acquiredAt: z.string().min(1, 'تاریخ اکتساب الزامی است'),
    cost: z.number().int('بهای تمام‌شده باید عدد صحیح باشد').min(1, 'بهای تمام‌شده باید بزرگ‌تر از صفر باشد'),
    salvageValue: z.number().int('ارزش اسقاط باید عدد صحیح باشد').min(0, 'ارزش اسقاط نمی‌تواند منفی باشد').optional(),
    method: z.enum(['STRAIGHT_LINE', 'DECLINING_BALANCE'] as const).optional(),
    usefulLifeYears: z.number().int('عمر مفید باید عدد صحیح باشد').min(1, 'عمر مفید باید بزرگ‌تر از صفر باشد').nullable().optional(),
    annualRatePercent: z.number().int('نرخ سالانه باید عدد صحیح باشد').min(1, 'نرخ سالانه باید بزرگ‌تر از صفر باشد').max(100, 'نرخ سالانه نمی‌تواند از ۱۰۰٪ بیشتر شود').nullable().optional(),
    // کارت ۳۷ (ق۱۳ بند ۲): پیش‌فرض «ماه بعد از اکتساب» لغو شد — NULL = «نه مشمول استهلاک».
    // کارت ۴۱: هر دو با هم یا هیچ‌کدام (refine زیر). برای prior > 0 هر دو اجباری‌اند.
    depreciationStartJalaliYear: z.number().int().min(1300).max(1500).optional(),
    depreciationStartJalaliMonth: z.number().int().min(1).max(12).optional(),
    /** استهلاک انباشتهٔ پیش از ورود دارایی به سیستم — هزینهٔ هیچ دوره‌ای نیست */
    priorAccumulatedDepreciation: z.number().int().min(0).optional(),
    note: z.string().trim().nullable().optional(),
    /** پرداخت(های) بابت این دارایی در زمان اکتساب — اختیاری */
    payments: z.array(paymentInputSchema).optional(),
  })
  .refine(
    // 🔴 کارت ۴۱ — نیم‌جفت ممنوع: یا هر دو فیلد شروع پر باشند یا هیچ‌کدام.
    // این رفاین باید قبل از هر چک دیگری اجرا شود؛ بدون آن موتور OQ-3 نیم‌جفت را
    // با مقدار اکتساب پر می‌کند، CHECK پایگاه داده شکست می‌خورد و ۵۰۰ برمی‌گردد.
    (d) => {
      const hasYear = d.depreciationStartJalaliYear !== undefined
      const hasMonth = d.depreciationStartJalaliMonth !== undefined
      return hasYear === hasMonth // هر دو باشند یا هیچ‌کدام
    },
    { message: 'تاریخ آمادهٔ بهره‌برداری باید هم سال و هم ماه داشته باشد' },
  )


export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const q = (sp.get('q') ?? '').trim()
  const assetGroupId = sp.get('assetGroupId')?.trim() || undefined
  const statusParam = sp.get('status')
  const status =
    statusParam === 'ACTIVE' || statusParam === 'DISPOSED'
      ? (statusParam as 'ACTIVE' | 'DISPOSED')
      : undefined

  const where = {
    organizationId,
    ...(assetGroupId ? { assetGroupId } : {}),
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { code: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const [rawItems, total] = await Promise.all([
    db.fixedAsset.findMany({
      where,
      include: {
        assetGroup: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
        createdBy: { select: { name: true } },
        // جمع استهلاک انباشته — مستقیماً از ردیف‌ها، نه ستون ذخیره‌شده (بند GET spec)
        depreciationEntries: { select: { amount: true } },
        disposal: { select: { id: true, kind: true, disposedAt: true } },
        _count: { select: { depreciationEntries: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.fixedAsset.count({ where }),
  ])

  // استهلاک انباشته و ارزش دفتری را محاسبه و depreciationEntries را از response حذف می‌کنیم
  const items = rawItems.map(({ depreciationEntries, ...rest }) => {
    const sumRunDepreciation = depreciationEntries.reduce((s, e) => s + e.amount, 0)
    const totalDepreciation = sumRunDepreciation + rest.priorAccumulatedDepreciation
    const bookValue = Math.max(0, rest.cost - totalDepreciation)
    return { ...rest, totalDepreciation, bookValue }
  })

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    // 🔴 کارت ۴۱: نیم‌جفت تاریخ (refine) → ۴۰۰، نه ۴۲۲ — کلاینت یک فیلد را فرستاده نه هر دو.
    const isHalfSetError =
      issue?.message === 'تاریخ آمادهٔ بهره‌برداری باید هم سال و هم ماه داشته باشد'
    return jsonError(issue?.message ?? 'دادهٔ نامعتبر', isHalfSetError ? 400 : 422)
  }
  const data = parsed.data

  // ── تاریخ اکتساب ──────────────────────────────────────────────────────────
  const acquiredAt = startOfTehranDay(new Date(data.acquiredAt))
  if (Number.isNaN(acquiredAt.getTime())) return jsonError('تاریخ اکتساب نامعتبر است', 422)

  // ── واکشی گروه (برای پیش‌فرض‌های روش استهلاک) ────────────────────────────
  const assetGroupId = data.assetGroupId?.trim() || null
  let group: {
    id: string
    defaultMethod: string
    defaultUsefulLifeYears: number | null
    defaultAnnualRatePercent: number | null
  } | null = null

  if (assetGroupId) {
    group = await db.assetGroup.findFirst({
      where: { id: assetGroupId, organizationId },
      select: {
        id: true,
        defaultMethod: true,
        defaultUsefulLifeYears: true,
        defaultAnnualRatePercent: true,
      },
    })
    if (!group) return jsonError('گروه دارایی یافت نشد', 404)
  }

  // ── وضوح پیش‌فرض‌های روش استهلاک ────────────────────────────────────────
  const method = data.method ?? (group?.defaultMethod as 'STRAIGHT_LINE' | 'DECLINING_BALANCE' | undefined) ?? 'STRAIGHT_LINE'
  const usefulLifeYears = data.usefulLifeYears !== undefined ? data.usefulLifeYears : (group?.defaultUsefulLifeYears ?? null)
  const annualRatePercent = data.annualRatePercent !== undefined ? data.annualRatePercent : (group?.defaultAnnualRatePercent ?? null)
  const salvageValue = data.salvageValue ?? 0

  // ── اعتبارسنجی مقادیر (آینهٔ CHECK های migration — ۴۰۰ بهتر از ۵۰۰ است) ─
  if (salvageValue > data.cost) {
    return jsonError('ارزش اسقاط نمی‌تواند بیشتر از بهای تمام‌شده باشد', 422)
  }
  if (method === 'STRAIGHT_LINE') {
    if (!usefulLifeYears || usefulLifeYears <= 0) {
      return jsonError('برای روش خط مستقیم، عمر مفید دارایی (سال) الزامی است', 422)
    }
  }
  if (method === 'DECLINING_BALANCE') {
    if (!annualRatePercent || annualRatePercent <= 0 || annualRatePercent > 100) {
      return jsonError('برای روش نزولی، نرخ استهلاک سالانه در بازهٔ ۱ تا ۱۰۰ درصد الزامی است', 422)
    }
  }

  // ── کارت ۴۱ — OQ-1 = ج: برای prior > 0 هر دو فیلد شروع اجباری‌اند ────────
  const prior = data.priorAccumulatedDepreciation ?? 0
  if (prior > 0) {
    if (
      data.depreciationStartJalaliYear === undefined ||
      data.depreciationStartJalaliMonth === undefined
    ) {
      return jsonError(
        'برای دارایی‌ای که استهلاک انباشتهٔ قبلی دارد، تاریخ آمادهٔ بهره‌برداری الزامی است',
        422,
      )
    }
  }

  // ── OQ-3 = ب: تاریخ آمادهٔ بهره‌برداری نباید پیش از ماه اکتساب باشد ────
  // کارت ۳۷: مقایسه ماه‌شمار — روز پایین‌تر در همان ماه پذیرفته می‌شود (OQ-8 = الف).
  // 🔴 کارت ۴۱: هرگز نیم‌جفت را با مقدار اکتساب پر نکن — refine بالا آن را رد می‌کند.
  //    فقط وقتی هر دو فیلد پر باشند (که refine تضمین می‌کند) این چک اجرا می‌شود.
  if (data.depreciationStartJalaliYear !== undefined && data.depreciationStartJalaliMonth !== undefined) {
    const acqJYear = getJalaliYear(acquiredAt)
    const acqJMonth = getJalaliMonth(acquiredAt)
    const sYear = data.depreciationStartJalaliYear
    const sMonth = data.depreciationStartJalaliMonth
    if (sYear < acqJYear || (sYear === acqJYear && sMonth < acqJMonth)) {
      return jsonError('تاریخ آمادهٔ بهره‌برداری نمی‌تواند پیش از تاریخ اکتساب باشد', 422)
    }
  }

  // ق۱۳ بند ۲ (کارت ۳۷): دارایی تازه «نه مشمول» است تا مدیر تاریخ بدهد —
  //   NULL به‌معنای «نه مشمول استهلاک» است (پیش‌فرض ماه بعد از اکتساب لغو شد).
  //   اگر ارائه شد (refine تضمین کرد هر دو با هم)، عیناً ذخیره می‌شود.
  const depreciationStartJalaliYear = data.depreciationStartJalaliYear ?? null
  const depreciationStartJalaliMonth = data.depreciationStartJalaliMonth ?? null

  // ── چک یکتایی کد (فقط وقتی کد داده شده) ─────────────────────────────────
  const code = data.code?.trim() || null
  if (code) {
    const dup = await db.fixedAsset.findFirst({
      where: { organizationId, code },
      select: { id: true },
    })
    if (dup) return jsonError('دارایی‌ای با این کد از قبل هست', 409)
  }

  // ── چک تأمین‌کننده ────────────────────────────────────────────────────────
  const supplierId = data.supplierId?.trim() || null
  if (supplierId) {
    const supplier = await db.supplier.findFirst({
      where: { id: supplierId, organizationId },
      select: { id: true },
    })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)
  }

  // ── بررسی featureCapital اگر پرداخت با ذی‌نفع هست (ق۲ پک) ───────────────
  const payments = data.payments ?? []
  const hasStakeholderPayment = payments.some((p) => p.paidByStakeholderId?.trim())
  let featureCapital = false
  if (hasStakeholderPayment) {
    const org = await db.organization.findUnique({
      where: { id: organizationId },
      select: { featureCapital: true },
    })
    if (!org) return jsonError('سازمان یافت نشد', 404)
    featureCapital = org.featureCapital
    if (!featureCapital) {
      return jsonError('این سازمان ماژول سرمایه را فعال نکرده است — آوردهٔ نقدی امکان‌پذیر نیست', 422)
    }
  }

  // ── تراکنش اصلی ────────────────────────────────────────────────────────────
  try {
    const asset = await db.$transaction(async (tx) => {
      const created = await tx.fixedAsset.create({
        data: {
          organizationId,
          assetGroupId,
          name: data.name,
          code,
          supplierId,
          acquiredAt,
          cost: data.cost,
          salvageValue,
          method,
          usefulLifeYears,
          annualRatePercent,
          depreciationStartJalaliYear,
          depreciationStartJalaliMonth,
          priorAccumulatedDepreciation: prior,
          note: data.note?.trim() || null,
          createdById: user.id,
        },
      })

      // ── پرداخت‌های اولیه (ق۲ پک) — همان منطق payments-out/route.ts ───────
      for (const p of payments) {
        const stakeholderId = p.paidByStakeholderId?.trim() || null
        const paidAt = startOfTehranDay(new Date(p.paidAt))
        if (Number.isNaN(paidAt.getTime())) throw new Error('PAYMENT_INVALID_DATE')

        // قفل دوره برای تاریخ پرداخت
        await assertPeriodOpen(tx, organizationId, paidAt)

        if (stakeholderId) {
          const stakeholder = await tx.stakeholder.findFirst({
            where: { id: stakeholderId, organizationId },
            select: { id: true },
          })
          if (!stakeholder) throw new Error('STAKEHOLDER_NOT_FOUND')
        }

        const payment = await tx.paymentOut.create({
          data: {
            organizationId,
            fixedAssetId: created.id,
            amount: p.amount,
            method: p.method,
            paidAt,
            paidByStakeholderId: stakeholderId,
            ref: p.ref?.trim() || null,
            cardMask: p.cardMask?.trim() || null,
            note: p.note?.trim() || null,
            createdById: user.id,
          },
        })

        // آوردهٔ نقدی: ق۲ — اگر ذی‌نفع پرداخت کرده CapitalMove نوع CONTRIBUTION می‌سازیم
        if (stakeholderId && featureCapital) {
          await tx.capitalMove.create({
            data: {
              organizationId,
              stakeholderId,
              kind: 'CONTRIBUTION',
              amount: p.amount,
              occurredAt: paidAt,
              paymentOutId: payment.id,
              createdById: user.id,
            },
          })
        }
      }

      return created
    })

    const full = await db.fixedAsset.findUnique({
      where: { id: asset.id },
      include: {
        assetGroup: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
        paymentsOut: {
          include: { paidByStakeholder: { select: { id: true, name: true } } },
        },
      },
    })

    return NextResponse.json({ success: true, data: full }, { status: 201 })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'پرداخت دارایی'), 409)
    }
    switch ((err as Error).message) {
      case 'PAYMENT_INVALID_DATE':
        return jsonError('تاریخ یکی از پرداخت‌ها نامعتبر است', 422)
      case 'STAKEHOLDER_NOT_FOUND':
        return jsonError('ذی‌نفع یافت نشد', 404)
      default:
        throw err
    }
  }
}
