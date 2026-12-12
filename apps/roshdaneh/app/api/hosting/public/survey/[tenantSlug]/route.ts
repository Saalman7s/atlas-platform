import { NextRequest, NextResponse } from 'next/server'
import { db, LinkKind, LinkEventType } from '@/bonyad/lib/hosting/db'
import { surveySubmitSchema } from '@/bonyad/lib/hosting/validations/survey'
import { findTenantBySlug } from '@/bonyad/lib/hosting/services/tenant-service'
import { findEligiblePersonForSurvey, resolveEventForSurvey, submitSurveyResponse } from '@/bonyad/lib/hosting/services/survey-service'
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

  const parsed = surveySubmitSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const { event, link } = await resolveEventForSurvey(tenant.id, parsed.data.ref, parsed.data.eventSlug)
  if (!event) {
    return NextResponse.json({ success: false, error: 'در حال حاضر نظرسنجی فعالی وجود ندارد' }, { status: 400 })
  }

  const person = await findEligiblePersonForSurvey(tenant.id, event.id, parsed.data.nationalCode)
  if (!person) {
    if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.SURVEY, LinkEventType.FAIL, link.id, 'ineligible-national-code')
    return NextResponse.json({ success: false, error: 'این نظرسنجی مخصوص میهمانان حاضر در دوره است' }, { status: 403 })
  }

  try {
    await submitSurveyResponse(tenant.id, event.id, person.id, {
      overallScore: parsed.data.overallScore,
      npsScore: parsed.data.npsScore,
      wouldReturn: parsed.data.wouldReturn,
      howHeard: parsed.data.howHeard,
      comment: parsed.data.comment,
      refCode: parsed.data.ref,
      answers: parsed.data.answers,
    })
  } catch (error) {
    if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.SURVEY, LinkEventType.FAIL, link.id, error instanceof Error ? error.message : 'error')
    const message = error instanceof Error ? error.message.replace(/^DUPLICATE: /, '') : 'خطا در ثبت نظرسنجی'
    return NextResponse.json({ success: false, error: message }, { status: 409 })
  }

  if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.SURVEY, LinkEventType.COMPLETE, link.id)

  return NextResponse.json({ success: true }, { status: 201 })
}
