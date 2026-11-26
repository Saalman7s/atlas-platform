import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError } from '@/lib/api-helpers'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { processNextCampaignStep } from '@/lib/sms/campaign'

/**
 * POST /api/sms/campaigns/[id]/next (ETB-M28 کارت ۰۶) — پردازش ۱۰ گیرندهٔ بعدی. کپی از
 * `apps/etebar/app/api/shares/identity-batch/[id]/next/route.ts`: صفحهٔ مدیر تا `done` پشت‌سرهم
 * صدا می‌زند؛ بستن صفحه یعنی توقف تا باز کردن دوباره. همان شاخهٔ ۴۰۹ «صفحهٔ قبلی هنوز در حال
 * پردازش است» عیناً نگه داشته شده است.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireRole>>
  try {
    user = await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    return jsonError('دسترسی غیرمجاز', error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401)
  }

  const { id } = await params
  const organizationId = getOrgFilter(user)
  const body = await req.json().catch(() => null)
  const overrideWindow = !!(body && typeof body === 'object' && (body as Record<string, unknown>).overrideWindow === true)

  const campaign = await db.smsCampaign.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!campaign) return jsonError('کمپین یافت نشد', 404)
  if (campaign.status !== 'DRAFT' && campaign.status !== 'RUNNING') {
    return NextResponse.json({ success: true, data: { done: true, processed: 0, campaign } })
  }

  const result = await processNextCampaignStep(id, { overrideWindow })
  if (!result) {
    // یا صفحهٔ قبلی همین کمپین هنوز در حال پردازش است (درخواست هم‌زمان)، یا در همین فاصله تمام/لغو شد
    const current = await db.smsCampaign.findUnique({ where: { id } })
    return current && (current.status === 'RUNNING' || current.status === 'DRAFT')
      ? jsonError('صفحهٔ قبلی این کمپین هنوز در حال پردازش است — چند ثانیه بعد دوباره تلاش کنید', 409)
      : NextResponse.json({ success: true, data: { done: true, processed: 0, campaign: current } })
  }

  return NextResponse.json({ success: true, data: result })
}
