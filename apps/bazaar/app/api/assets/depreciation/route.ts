// فاز ۲۱ کارت ۰۵ (سند fixed-assets.md §۳-۳، §۵-۲): اجرای ماهانهٔ استهلاک —
// پیش‌نمایش/ثبت روی یک مسیر، عیناً الگوی
// `apps/bazaar/app/api/inventory/valuation/route.ts` (فاز ۱۷ کارت ۰۵): `GET` فقط
// محاسبه و برمی‌گرداند، هیچ‌چیز نمی‌نویسد؛ `POST` داخل یک `$transaction` می‌نویسد. هر
// دو فعل از `computeDepreciationRun`/`runDepreciation` (`@/lib/assets/run-depreciation`)
// می‌گذرند — خودِ این فایل هیچ محاسبه یا نوشتنی تکرار نمی‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import { computeDepreciationRun, NothingToDepreciateError, runDepreciation } from '@/lib/assets/run-depreciation'

const JALALI_YEAR_BOUNDS = { min: 1300, max: 1500 } as const

function parseJalaliMonthParams(sp: URLSearchParams): { jalaliYear: number; jalaliMonth: number } | null {
  const jalaliYear = parseInt(sp.get('jalaliYear') ?? '', 10)
  const jalaliMonth = parseInt(sp.get('jalaliMonth') ?? '', 10)
  if (
    Number.isNaN(jalaliYear) ||
    Number.isNaN(jalaliMonth) ||
    jalaliYear < JALALI_YEAR_BOUNDS.min ||
    jalaliYear > JALALI_YEAR_BOUNDS.max ||
    jalaliMonth < 1 ||
    jalaliMonth > 12
  ) {
    return null
  }
  return { jalaliYear, jalaliMonth }
}

/**
 * پیش‌نمایشِ خالصِ یک ماه — خطوط هر دارایی + مبلغ کل، بدون نوشتن. تعداد صفر یعنی
 * «این ماه هیچ دارایی فعال با استهلاک غیرصفر ندارد»، نه خطا (کارت این فایل).
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const parsedParams = parseJalaliMonthParams(req.nextUrl.searchParams)
  if (!parsedParams) return jsonError('jalaliYear و jalaliMonth باید عدد جلالی معتبر باشند', 422)

  const preview = await computeDepreciationRun(db, organizationId, parsedParams.jalaliYear, parsedParams.jalaliMonth)

  return NextResponse.json({
    success: true,
    data: {
      jalaliYear: parsedParams.jalaliYear,
      jalaliMonth: parsedParams.jalaliMonth,
      count: preview.lines.length,
      totalAmount: preview.totalAmount,
      lines: preview.lines,
      // ق۱۳ پک، بند ۴ — یادآوری دارایی‌های فعالِ «نه مشمول استهلاک»؛ اجرا را نمی‌بندد.
      notInServiceCount: preview.notInService.length,
      notInService: preview.notInService,
    },
  })
}

const commitSchema = z.object({
  jalaliYear: z.number().int().min(JALALI_YEAR_BOUNDS.min).max(JALALI_YEAR_BOUNDS.max),
  jalaliMonth: z.number().int().min(1).max(12),
})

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

  const parsed = commitSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const { jalaliYear, jalaliMonth } = parsed.data

  try {
    const result = await db.$transaction((tx) =>
      runDepreciation(tx, { organizationId, jalaliYear, jalaliMonth, actorId: user.id }),
    )
    return NextResponse.json({ success: true, data: result }, { status: 201 })
  } catch (error: any) {
    if (error instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(error.jalaliYear, error.quarter, 'اجرای استهلاک'), 409)
    }
    if (error instanceof NothingToDepreciateError) {
      return jsonError(error.message, 422)
    }
    // @@unique([organizationId, jalaliYear, jalaliMonth]) — تکرار اجرای همین ماه.
    // هرگز findFirst-سپس-insert (کارت این فایل: «یک race است») — این‌جا فقط P2002 را
    // به ۴۰۹ نگاشت می‌کنیم.
    if (error.code === 'P2002') {
      const existing = await db.depreciationRun.findFirst({
        where: { organizationId, jalaliYear, jalaliMonth },
        select: { id: true },
      })
      return NextResponse.json(
        {
          success: false,
          error: 'این ماه قبلاً یک اجرای استهلاک دارد',
          existingRunId: existing?.id ?? null,
        },
        { status: 409 },
      )
    }
    throw error
  }
}
