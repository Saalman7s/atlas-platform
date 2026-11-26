import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/etebar-client'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId } from '@/lib/api-helpers'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { createSmsCampaignSchema } from '@/lib/validations/sms'
import { resolveTemplateId } from '@/lib/sms/resolve'
import { resolveRecipients, type RecipientSelectionInput } from '@/lib/sms/recipients'
import { MAX_CAMPAIGN_RECIPIENTS } from '@/lib/sms/campaign'

/**
 * GET/POST /api/sms/campaigns (ETB-M28 کارت ۰۶) — فقط `FINANCE_ADMIN_ROLES` (SUPER_ADMIN/ADMIN،
 * DESIGN_SUMMARY.md §۶): فهرست گیرندگان شمارهٔ شخصی همهٔ کارکنان است.
 */
export async function GET(req: NextRequest) {
  let user: Awaited<ReturnType<typeof requireRole>>
  try {
    user = await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    return jsonError('دسترسی غیرمجاز', error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401)
  }
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1') || 1)
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20') || 20))

  const where = { ...(organizationId ? { organizationId } : {}) }
  const [items, total] = await Promise.all([
    db.smsCampaign.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    db.smsCampaign.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

/** شکل بدنهٔ انتخاب گیرنده (DESIGN_SUMMARY.md §۴) — اعتبارسنجی حداقلی، نه zod کامل؛ خطای واقعی
 * «هیچ گیرنده‌ای یافت نشد» از `resolveRecipients` بیرون می‌آید. */
function parseSelection(raw: unknown): RecipientSelectionInput | null {
  if (!raw || typeof raw !== 'object') return null
  const body = raw as Record<string, unknown>
  const mode = body.mode
  if (mode !== 'FILTER' && mode !== 'MANUAL' && mode !== 'UNION') return null
  const personnelIds = Array.isArray(body.personnelIds) ? body.personnelIds.filter((v): v is string => typeof v === 'string') : undefined
  const filter = body.filter && typeof body.filter === 'object' ? (body.filter as RecipientSelectionInput['filter']) : undefined
  return { mode, filter, personnelIds }
}

export async function POST(req: NextRequest) {
  let user: Awaited<ReturnType<typeof requireRole>>
  try {
    user = await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    return jsonError('دسترسی غیرمجاز', error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401)
  }

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('بدنه درخواست نامعتبر است', 422)

  const parsed = createSmsCampaignSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده کمپین نامعتبر است', 422)

  const selection = parseSelection((body as Record<string, unknown>).selection)
  if (!selection) return jsonError('انتخاب گیرنده نامعتبر است (mode: FILTER|MANUAL|UNION)', 422)

  const templateId = await resolveTemplateId(parsed.data.purpose)
  if (!templateId) return jsonError(`شناسهٔ قالب برای موضوع «${parsed.data.purpose}» تنظیم نشده است`, 400)

  const recipients = await resolveRecipients(selection, user)
  if (recipients.length === 0) return jsonError('هیچ گیرنده‌ای با این انتخاب یافت نشد', 400)
  if (recipients.length > MAX_CAMPAIGN_RECIPIENTS) {
    return jsonError(`تعداد گیرندگان (${recipients.length}) از سقف ${MAX_CAMPAIGN_RECIPIENTS} بیشتر است`, 400)
  }

  const campaign = await db.$transaction(async (tx) => {
    const created = await tx.smsCampaign.create({
      data: {
        organizationId,
        title: parsed.data.title,
        purpose: parsed.data.purpose,
        templateId,
        params: parsed.data.params,
        audience: {
          mode: selection.mode,
          filter: selection.filter ?? null,
          manualCount: selection.personnelIds?.length ?? 0,
        } as unknown as Prisma.InputJsonValue,
        dryRun: parsed.data.dryRun,
        total: recipients.length,
        createdById: user.id,
      },
    })
    await tx.smsCampaignRecipient.createMany({
      data: recipients.map((r) => ({
        campaignId: created.id,
        personnelId: r.personnelId,
        mobile: r.mobile,
        fullName: r.fullName,
      })),
    })
    return created
  })

  return NextResponse.json({ success: true, data: campaign }, { status: 201 })
}
