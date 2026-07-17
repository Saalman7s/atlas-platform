import { NextRequest, NextResponse } from 'next/server'
import { PersonStatus, LinkKind, LinkEventType } from '@/lib/db'
import { registerGroupSchema } from '@/lib/validations/reception'
import { findTenantBySlug } from '@/lib/services/tenant-service'
import { getActiveEvent } from '@/lib/services/event-service'
import { createGroupWithSupervisor, findGroupByNationalCode, addMemberToGroup } from '@/lib/services/group-service'
import { resolveShortLink, recordLinkEvent } from '@/lib/services/link-service'

const PUBLIC_REGISTRATION_ACTOR = 'public-registration'

export async function POST(req: NextRequest, { params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params
  const tenant = await findTenantBySlug(tenantSlug)
  if (!tenant || !tenant.active) {
    return NextResponse.json({ success: false, error: 'ثبت‌نام یافت نشد' }, { status: 404 })
  }

  const event = await getActiveEvent(tenant.id)
  if (!event) {
    return NextResponse.json({ success: false, error: 'در حال حاضر ثبت‌نام فعال نیست' }, { status: 400 })
  }

  const parsed = registerGroupSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const { members, ref, ...supervisorData } = parsed.data
  const link = ref ? await resolveShortLink(ref) : null

  // BR-02: کد ملی در هر دوره یکتاست.
  const existing = await findGroupByNationalCode(tenant.id, event.id, supervisorData.nationalCode)
  if (existing) {
    if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.REGISTER, LinkEventType.FAIL, link.id, 'already-registered')
    return NextResponse.json({ success: false, error: 'این کد ملی قبلاً در این دوره ثبت‌نام یا پذیرش شده است' }, { status: 409 })
  }

  const group = await createGroupWithSupervisor(
    tenant.id,
    event.id,
    PUBLIC_REGISTRATION_ACTOR,
    supervisorData,
    PersonStatus.REGISTERED
  )

  for (const member of members) {
    await addMemberToGroup(
      tenant.id,
      event.id,
      PUBLIC_REGISTRATION_ACTOR,
      { ...member, groupId: group.id },
      PersonStatus.REGISTERED
    )
  }

  if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.REGISTER, LinkEventType.COMPLETE, link.id)

  return NextResponse.json({ success: true, data: { groupCode: group.code } }, { status: 201 })
}
