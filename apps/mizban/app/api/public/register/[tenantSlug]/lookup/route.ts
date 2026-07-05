import { NextRequest, NextResponse } from 'next/server'
import { registerLookupSchema } from '@/lib/validations/reception'
import { findTenantBySlug } from '@/lib/services/tenant-service'
import { getActiveEvent } from '@/lib/services/event-service'
import { findGroupByNationalCode, findLatestPersonAcrossEvents } from '@/lib/services/group-service'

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

  const parsed = registerLookupSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const existing = await findGroupByNationalCode(tenant.id, event.id, parsed.data.nationalCode)
  if (existing) {
    return NextResponse.json({
      success: true,
      data: { alreadyRegistered: true, status: (existing.supervisor as { status: string } | null)?.status ?? null },
    })
  }

  const latest = await findLatestPersonAcrossEvents(tenant.id, parsed.data.nationalCode)
  return NextResponse.json({
    success: true,
    data: {
      alreadyRegistered: false,
      prefill: latest
        ? {
            firstName: latest.firstName,
            lastName: latest.lastName,
            gender: latest.gender,
            ageGroup: latest.ageGroup,
            mobile: latest.mobile ?? '',
            province: latest.province ?? '',
            city: latest.city ?? '',
            address: latest.address ?? '',
            idDocType: latest.idDocType,
          }
        : null,
    },
  })
}
