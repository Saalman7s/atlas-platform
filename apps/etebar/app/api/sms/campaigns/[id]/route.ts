import { NextRequest, NextResponse } from 'next/server'
import { db, SmsRecipientStatus } from '@/lib/db'
import { getOrgFilter, jsonError } from '@/lib/api-helpers'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'

/**
 * GET /api/sms/campaigns/[id] (ETB-M28 کارت ۰۶) — جزئیات کمپین + صفحهٔ گیرندگان (برای جدول
 * پیشرفت در کارت ۰۷). فقط `FINANCE_ADMIN_ROLES`.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireRole>>
  try {
    user = await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    return jsonError('دسترسی غیرمجاز', error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401)
  }

  const { id } = await params
  const organizationId = getOrgFilter(user)
  const campaign = await db.smsCampaign.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!campaign) return jsonError('کمپین یافت نشد', 404)

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1') || 1)
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20') || 20))
  const status = sp.get('status')
  const isValidStatus = (v: string | null): v is SmsRecipientStatus => !!v && Object.values(SmsRecipientStatus).includes(v as SmsRecipientStatus)
  const recipientsWhere = {
    campaignId: id,
    ...(isValidStatus(status) ? { status } : {}),
  }

  const [recipients, recipientsTotal] = await Promise.all([
    db.smsCampaignRecipient.findMany({
      where: recipientsWhere,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'asc' },
    }),
    db.smsCampaignRecipient.count({ where: recipientsWhere }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      campaign,
      recipients: {
        items: recipients,
        pagination: { page, limit, total: recipientsTotal, totalPages: Math.ceil(recipientsTotal / limit) },
      },
    },
  })
}
