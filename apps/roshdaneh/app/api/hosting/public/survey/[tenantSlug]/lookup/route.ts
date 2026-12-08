import { NextRequest, NextResponse } from 'next/server'
import { db, LinkKind, LinkEventType } from '@/bonyad/lib/hosting/db'
import { surveyLookupSchema } from '@/bonyad/lib/hosting/validations/survey'
import { findTenantBySlug } from '@/bonyad/lib/hosting/services/tenant-service'
import { findEligiblePersonForSurvey, findExistingSurveyResponse, listActiveLeafTopics, resolveEventForSurvey } from '@/bonyad/lib/hosting/services/survey-service'
import { recordLinkEvent } from '@/bonyad/lib/hosting/services/link-service'

export async function POST(req: NextRequest, { params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params
  const tenant = await findTenantBySlug(tenantSlug)
  if (!tenant || !tenant.active) {
    return NextResponse.json({ success: false, error: 'نظرسنجی یافت نشد' }, { status: 404 })
  }

  const settings = await db.tenantSettings.findUnique({ where: { tenantId: tenant.id } })
  if (!settings?.enableSurvey) {
    return NextResponse.json({ success: false, error: 'نظرسنجی فعال نیست' }, { status: 400 })
  }

  const parsed = surveyLookupSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const { event, link } = await resolveEventForSurvey(tenant.id, parsed.data.ref, parsed.data.eventSlug)
  if (!event) {
    return NextResponse.json({ success: false, error: 'در حال حاضر نظرسنجی فعالی وجود ندارد' }, { status: 400 })
  }

  const person = await findEligiblePersonForSurvey(tenant.id, event.id, parsed.data.nationalCode)
  if (!person) {
    if (link) {
      await recordLinkEvent(tenant.id, event.id, LinkKind.SURVEY, LinkEventType.FAIL, link.id, 'ineligible-national-code')
    }
    return NextResponse.json({ success: false, error: 'این نظرسنجی مخصوص میهمانان حاضر در دوره است' }, { status: 403 })
  }

  const existing = await findExistingSurveyResponse(tenant.id, event.id, person.id)
  if (existing) {
    return NextResponse.json({ success: true, data: { alreadySubmitted: true } })
  }

  if (link) {
    await recordLinkEvent(tenant.id, event.id, LinkKind.SURVEY, LinkEventType.START, link.id)
  }

  const topics = await listActiveLeafTopics(tenant.id)
  const topicParents = await db.surveyTopic.findMany({ where: { tenantId: tenant.id, active: true } })
  const parentTitleById = new Map(topicParents.map((t) => [t.id, t.title]))

  return NextResponse.json({
    success: true,
    data: {
      alreadySubmitted: false,
      eventId: event.id,
      // میهمانان همیشه عضو یک گروه‌اند (فقط خادمان groupId ندارند)؛ نظرسنجی فقط برای میهمانان است
      person: { firstName: person.firstName, lastName: person.lastName, groupCode: person.group!.code },
      topics: topics.map((t) => ({ id: t.id, title: t.title, parentTitle: t.parentId ? (parentTitleById.get(t.parentId) ?? null) : null })),
    },
  })
}
