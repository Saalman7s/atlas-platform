// فاز ۱۷ گام ۵ — بستن قطعی یک دورهٔ مالی (سند §۵-۴).
//
// همهٔ منطق در lib/periods/close-period.ts (یک $transaction، قفل مشورتی اول، preflight
// دوباره، claim خوش‌بینانهٔ OPEN→CLOSED، اسنپ‌شات، حرکت‌های سرمایه). این‌جا فقط session/
// نقش/ورودی و نگاشت خطا به کد HTTP — دقیقاً الگوی catch بلاک
// app/api/purchase-invoices/[id]/confirm/route.ts.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { closePeriod, DepreciationApprovalNotCoveredError, PeriodPreflightFailedError } from '@/lib/periods/close-period'
import { NoActiveStakeholdersError } from '@/lib/capital/profit-split'
import type { PreflightFindingCode } from '@/lib/periods/collect-period-inputs'

// فاز ۲۱ کارت ۲۴ (س۳): کدهای یافته‌هایی که کاربر صریحاً تایید کرده — امروز معنادار
// فقط برای severity='warning' است (`DEPRECIATION_MONTHS_MISSING`)؛ اما enum کامل
// `PreflightFindingCode` اعتبارسنجی می‌شود، نه فقط کدهای warning امروز — تایید روی
// کد blocker یا کد کهنه‌ای که دیگر یافته نیست بی‌اثر و بی‌ضرر است؛
// `preflightBlocksClose` (close-period.ts) تنها بررسی واقعی است.
// 🔴 این Record، نه آرایهٔ دستی، exhaustiveness را tsc تضمین می‌کند: اگر کدی به
// union اضافه/حذف شود و این‌جا فراموش شود، همین خط قرمز می‌شود.
const PREFLIGHT_FINDING_CODE_SET: Record<PreflightFindingCode, true> = {
  DRAFT_PURCHASE_INVOICE: true,
  // فاز ۱۹ کارت ۱۴ — blocker است؛ tاییدیه‌ای بی‌اثر
  OPEN_INVENTORY_DISCREPANCY: true,
  DRAFT_PRODUCTION_ORDER: true,
  PRECEDING_PERIOD_OPEN: true,
  PRECEDING_PERIOD_MISSING: true,
  OPENING_SEED_MISSING: true,
  PERIOD_END_SNAPSHOT_MISSING: true,
  PRODUCT_COST_LEAK: true,
  NO_ACTIVE_STAKEHOLDERS: true,
  INVALID_PROFIT_SHARES: true,
  DEPRECIATION_MONTHS_MISSING: true,
}
const PREFLIGHT_FINDING_CODES = Object.keys(PREFLIGHT_FINDING_CODE_SET) as [
  PreflightFindingCode,
  ...PreflightFindingCode[],
]

const closeBodySchema = z
  .object({
    settlement: z.enum(['RETAINED', 'PAID']).optional(),
    paymentMethod: z.enum(['CASH', 'CARD_TRANSFER', 'CARD_READER']).optional(),
    acknowledgedWarnings: z.array(z.enum(PREFLIGHT_FINDING_CODES)).optional(),
    // فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲الف) — تیک «تأیید استهلاک توسط مدیر» هنگام بستن.
    approveDepreciation: z.boolean().optional(),
  })
  .optional()

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let rawBody: unknown = undefined
  const text = await req.text()
  if (text.trim().length > 0) {
    try {
      rawBody = JSON.parse(text)
    } catch {
      return jsonError('بدنهٔ درخواست نامعتبر است', 400)
    }
  }
  const parsed = closeBodySchema.safeParse(rawBody)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const { id } = await params
  const existing = await db.accountingPeriod.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دورهٔ مالی یافت نشد', 404)
  if (existing.status !== 'OPEN') return jsonError('این دوره قبلاً بسته شده است', 409)

  try {
    const { period } = await closePeriod(db, {
      periodId: id,
      organizationId,
      actorId: user.id,
      settlement: parsed.data?.settlement,
      paymentMethod: parsed.data?.paymentMethod,
      acknowledgedWarnings: parsed.data?.acknowledgedWarnings,
      approveDepreciation: parsed.data?.approveDepreciation,
    })

    return NextResponse.json({ success: true, data: period })
  } catch (err) {
    if (err instanceof PeriodPreflightFailedError) {
      return NextResponse.json(
        { success: false, error: 'بستن دوره رد شد — پیش‌شرط‌ها برآورده نیست', findings: err.findings },
        { status: 422 },
      )
    }
    if (err instanceof DepreciationApprovalNotCoveredError) {
      return jsonError(
        'تأیید استهلاک رد شد — پوشش استهلاک این دوره کامل (COVERED) نیست؛ ابتدا ماه‌های جامانده را اجرا کنید یا بدون تیک تأیید ببندید',
        422,
      )
    }
    if (err instanceof NoActiveStakeholdersError) {
      return jsonError(
        'این سازمان ماژول سرمایه را روشن کرده ولی هیچ ذی‌نفع فعالی ندارد — پیش از بستن دوره، شریک یا سرمایه‌گذار را در «ذی‌نفعان و سرمایه» تعریف یا فعال کنید',
        422,
      )
    }
    const message = (err as Error).message
    if (message === 'ALREADY_CLOSED') return jsonError('این دوره قبلاً بسته شده است', 409)
    if (message === 'PERIOD_NOT_FOUND') return jsonError('دورهٔ مالی یافت نشد', 404)
    if (message === 'ORGANIZATION_NOT_FOUND') return jsonError('سازمان یافت نشد', 404)
    if ((err as { code?: string }).code === 'P2002') {
      return jsonError('توزیع سود این دوره قبلاً ثبت شده است — این دوره باید درست بازگشایی شود', 409)
    }
    throw err
  }
}
