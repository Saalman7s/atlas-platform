import { NextRequest, NextResponse } from 'next/server'
import { jsonError } from '@/lib/api-helpers'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { resolveRecipients, type RecipientSelectionInput } from '@/lib/sms/recipients'
import { MAX_CAMPAIGN_RECIPIENTS } from '@/lib/sms/campaign'

/** همان قرارداد انتخاب `POST /api/sms/campaigns` — بدون زدن ردیف، فقط شمارش/پیش‌نمایش. */
function parseSelection(raw: unknown): RecipientSelectionInput | null {
  if (!raw || typeof raw !== 'object') return null
  const body = raw as Record<string, unknown>
  const mode = body.mode
  if (mode !== 'FILTER' && mode !== 'MANUAL' && mode !== 'UNION') return null
  const personnelIds = Array.isArray(body.personnelIds) ? body.personnelIds.filter((v): v is string => typeof v === 'string') : undefined
  const filter = body.filter && typeof body.filter === 'object' ? (body.filter as RecipientSelectionInput['filter']) : undefined
  return { mode, filter, personnelIds }
}

/**
 * POST /api/sms/recipients/preview (ETB-M28 کارت ۰۶) — پیش‌نمایش انتخاب گیرنده پیش از ساخت
 * کمپین: شمارش و فهرست (برای جدول پیشنمایش کارت ۰۷). هیچ ردیفی نمی‌سازد؛ فقط `FINANCE_ADMIN_ROLES`
 * (فهرست شامل شمارهٔ موبایل شخصی است).
 */
export async function POST(req: NextRequest) {
  let user: Awaited<ReturnType<typeof requireRole>>
  try {
    user = await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    return jsonError('دسترسی غیرمجاز', error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401)
  }

  const body = await req.json().catch(() => null)
  const selection = parseSelection(body)
  if (!selection) return jsonError('انتخاب گیرنده نامعتبر است (mode: FILTER|MANUAL|UNION)', 422)

  const recipients = await resolveRecipients(selection, user)

  return NextResponse.json({
    success: true,
    data: {
      count: recipients.length,
      exceedsCap: recipients.length > MAX_CAMPAIGN_RECIPIENTS,
      maxCampaignRecipients: MAX_CAMPAIGN_RECIPIENTS,
      recipients: recipients.slice(0, 200),
    },
  })
}
