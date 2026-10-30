import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { getCurrentBillingPeriod } from '@/lib/utils/billing-period'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

const closeSchema = z.object({
  periodKey: z.string().optional(), // پیش‌فرض: دوره‌ی جاری
})

/**
 * POST /api/settlements/close-period
 * بستن دستی دوره‌ی مالی جاری — یعنی «لیست به مالی ارسال شد»؛ بعد از این، فروشگاه‌ها
 * نمی‌توانند فاکتور جدید با تاریخ داخل این بازه ثبت کنند.
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('فقط مدیریت می‌تواند دوره را ببندد', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = closeSchema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return jsonError('داده نامعتبر', 422)

  const periodKey = parsed.data.periodKey ?? getCurrentBillingPeriod().key

  const existing = await db.billingPeriodClosure.findUnique({
    where: { organizationId_periodKey: { organizationId, periodKey } },
  })
  if (existing) return jsonError('این دوره قبلاً بسته شده است', 400)

  const closure = await db.billingPeriodClosure.create({
    data: { organizationId, periodKey, closedById: user.id },
  })

  return NextResponse.json({ success: true, data: closure }, { status: 201 })
}

/**
 * GET /api/settlements/close-period
 * وضعیت دوره‌ی جاری + لیست دوره‌های بسته‌شده‌ای که نیاز به ارسال مجدد به مالی دارند
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  const organizationId = getOrgFilter(user)

  const currentPeriod = getCurrentBillingPeriod()

  const [currentClosure, needsResync] = await Promise.all([
    db.billingPeriodClosure.findFirst({
      where: { periodKey: currentPeriod.key, ...(organizationId ? { organizationId } : {}) },
    }),
    db.billingPeriodClosure.findMany({
      where: { needsResync: true, ...(organizationId ? { organizationId } : {}) },
      orderBy: { closedAt: 'desc' },
    }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      currentPeriod: { key: currentPeriod.key, label: currentPeriod.label },
      currentPeriodClosed: !!currentClosure,
      needsResync,
    },
  })
}

const resyncSchema = z.object({
  periodKey: z.string().min(1),
})

/**
 * PATCH /api/settlements/close-period
 * تأیید اینکه لیست جدید به مالی داده شد — needsResync پاک می‌شود
 */
export async function PATCH(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = resyncSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError('داده نامعتبر', 422)

  const updated = await db.billingPeriodClosure.update({
    where: { organizationId_periodKey: { organizationId, periodKey: parsed.data.periodKey } },
    data: { needsResync: false, resyncedAt: new Date() },
  })

  return NextResponse.json({ success: true, data: updated })
}
