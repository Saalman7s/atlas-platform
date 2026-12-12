import { NextRequest, NextResponse } from 'next/server'
import { db, Role, PersonStatus, PersonType } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { createSmsCampaignSchema } from '@/bonyad/lib/hosting/validations/sms'
import { listCampaigns, createShortLink } from '@/bonyad/lib/hosting/services/link-service'
import { sendTemplateSms } from '@/bonyad/lib/hosting/services/sms-service'
import { getEventOrThrow } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const eventId = req.nextUrl.searchParams.get('eventId')
  if (!eventId) return NextResponse.json({ success: false, error: 'eventId الزامی است' }, { status: 400 })

  const items = await listCampaigns(tenantId, eventId)
  return NextResponse.json({ success: true, data: items })
}

const TEMPLATE_PURPOSE_BY_KIND = { REGISTER: 'REGISTER_LINK', SURVEY: 'SURVEY_LINK' } as const

/**
 * ساخت کمپین + ShortLink یکتا per-گیرنده + ارسال ترتیبی sendVerify با تأخیر کوتاه.
 * اجرای درجا کافی است (حجم چند صد نفر)؛ صف لازم نیست (طبق سند).
 */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = createSmsCampaignSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }
  const { eventId, kind, audience } = parsed.data

  let event: Awaited<ReturnType<typeof getEventOrThrow>>
  try {
    event = await getEventOrThrow(tenantId, eventId)
  } catch {
    return NextResponse.json({ success: false, error: 'دوره یافت نشد' }, { status: 404 })
  }

  const settings = await getSettings(tenantId)
  if (!settings.publicBaseUrl) {
    return NextResponse.json({ success: false, error: 'ابتدا آدرس عمومی (publicBaseUrl) را در تنظیمات ثبت کنید' }, { status: 400 })
  }
  const templates = (settings.smsTemplates as Record<string, number>) ?? {}
  const purpose = TEMPLATE_PURPOSE_BY_KIND[kind]
  if (!templates[purpose]) {
    return NextResponse.json({ success: false, error: `قالب پیامک «${purpose}» تنظیم نشده است` }, { status: 400 })
  }

  const recipients =
    kind === 'SURVEY'
      ? await db.person.findMany({
          where: {
            tenantId,
            eventId,
            personType: PersonType.GUEST,
            mobile: { not: null },
            status: { in: [PersonStatus.ADMITTED, PersonStatus.EXITED] },
            ...(audience === 'SUPERVISORS' ? { isSupervisor: true } : {}),
            surveyResponses: { none: { eventId } },
          },
          select: { id: true, mobile: true },
        })
      : await db.person.findMany({
          where: {
            tenantId,
            eventId,
            personType: PersonType.GUEST,
            mobile: { not: null },
            status: { in: [PersonStatus.REGISTERED, PersonStatus.TENTATIVE] },
            ...(audience === 'SUPERVISORS' ? { isSupervisor: true } : {}),
          },
          select: { id: true, mobile: true },
        })

  if (recipients.length === 0) {
    return NextResponse.json({ success: false, error: 'گیرنده‌ی واجدی یافت نشد' }, { status: 400 })
  }

  const campaign = await db.smsCampaign.create({
    data: { tenantId, eventId, kind, totalCount: recipients.length, createdById: user.id },
  })

  let sentCount = 0
  let failedCount = 0
  for (const recipient of recipients) {
    if (!recipient.mobile) continue
    const link = await createShortLink(tenantId, eventId, kind, campaign.id, recipient.id)
    const url = `${settings.publicBaseUrl!.replace(/\/$/, '')}/hosting/l/${link.code}`
    const result = await sendTemplateSms(tenantId, purpose, recipient.mobile, {
      VENUE_NAME: settings.venueName,
      EVENT_NAME: event.name,
      LINK: url,
    })
    if (result.success) sentCount += 1
    else failedCount += 1
  }

  const updated = await db.smsCampaign.update({
    where: { id: campaign.id },
    data: { sentCount, failedCount },
  })

  return NextResponse.json({ success: true, data: updated }, { status: 201 })
}
