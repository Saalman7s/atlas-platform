import { NextRequest, NextResponse } from 'next/server'
import { PersonStatus, LinkKind, LinkEventType } from '@/bonyad/lib/hosting/db'
import { registerLookupSchema } from '@/bonyad/lib/hosting/validations/reception'
import { findTenantBySlug } from '@/bonyad/lib/hosting/services/tenant-service'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { findGroupByNationalCode, findLatestPersonAcrossEvents } from '@/bonyad/lib/hosting/services/group-service'
import { resolveShortLink, recordLinkEvent } from '@/bonyad/lib/hosting/services/link-service'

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

  const link = parsed.data.ref ? await resolveShortLink(parsed.data.ref) : null

  const existing = await findGroupByNationalCode(tenant.id, event.id, parsed.data.nationalCode)
  if (existing) {
    const supervisor = existing.supervisor
    const status = supervisor?.status ?? null
    // BR: ویرایش با کد ملی فقط تا قبل از پذیرش در محل مجاز است (بعد از ADMITTED دیگر خودسرویس نیست).
    const canEdit = (status === PersonStatus.REGISTERED || status === PersonStatus.TENTATIVE) && !!supervisor

    if (link) {
      await recordLinkEvent(
        tenant.id,
        event.id,
        LinkKind.REGISTER,
        canEdit ? LinkEventType.START : LinkEventType.FAIL,
        link.id,
        canEdit ? undefined : 'already-registered'
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        alreadyRegistered: true,
        status,
        canEdit,
        edit: canEdit && supervisor
          ? {
              firstName: supervisor.firstName,
              lastName: supervisor.lastName,
              gender: supervisor.gender,
              mobile: supervisor.mobile ?? '',
              province: supervisor.province ?? '',
              city: supervisor.city ?? '',
              address: supervisor.address ?? '',
              idDocType: supervisor.idDocType,
              entryDate: existing.entryDate ? existing.entryDate.toISOString().slice(0, 10) : '',
              entrySlot: existing.entrySlot ?? '',
              exitDate: existing.exitDate ? existing.exitDate.toISOString().slice(0, 10) : '',
              exitSlot: existing.exitSlot ?? '',
              members: existing.members
                .filter((m) => !m.isSupervisor)
                .map((m) => ({
                  firstName: m.firstName,
                  lastName: m.lastName,
                  gender: m.gender,
                  ageGroup: m.ageGroup,
                  relationToSupervisor: m.relationToSupervisor ?? '',
                  mobile: m.mobile ?? '',
                  nationalCode: m.nationalCode ?? '',
                })),
              vehicles: existing.vehicles.map((v) =>
                v.type === 'CAR'
                  ? {
                      type: 'CAR' as const,
                      carLeftDigits: v.carLeftDigits ?? '',
                      carLetter: v.carLetter ?? '',
                      carRightDigits: v.carRightDigits ?? '',
                      carRegionCode: v.carRegionCode ?? '',
                      note: v.note ?? '',
                    }
                  : {
                      type: 'MOTORCYCLE' as const,
                      motoTopDigits: v.motoTopDigits ?? '',
                      motoBottomDigits: v.motoBottomDigits ?? '',
                      note: v.note ?? '',
                    }
              ),
            }
          : null,
      },
    })
  }

  if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.REGISTER, LinkEventType.START, link.id)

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
