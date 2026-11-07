// فاز ۱۷ گام ۵ — پیش‌بررسی بستن دوره، فقط‌خواندنی (سند §۵-۴ گام ۱).
//
// همان `runPeriodPreflight` که داخل تراکنش بستن (close-period.ts) دوباره اجرا می‌شود —
// این‌جا بدون قفل مشورتی و بدون تراکنش صدا زده می‌شود چون چیزی نمی‌نویسد؛ `db` مستقیم
// به‌جای `tx` پاس می‌شود (هر دو یک رابط Prisma دارند، همان ایدیوم computeStockValuation).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { runPeriodPreflight } from '@/lib/periods/collect-period-inputs'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const period = await db.accountingPeriod.findFirst({ where: { id, organizationId } })
  if (!period) return jsonError('دورهٔ مالی یافت نشد', 404)

  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { featureCapital: true },
  })
  if (!organization) return jsonError('سازمان یافت نشد', 404)

  const findings = await runPeriodPreflight(
    db,
    organizationId,
    { startDate: period.startDate, endDate: period.endDate },
    { featureCapital: organization.featureCapital },
  )

  return NextResponse.json({
    success: true,
    data: {
      ready: findings.length === 0,
      findings,
    },
  })
}
