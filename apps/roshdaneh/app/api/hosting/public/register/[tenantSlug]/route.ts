import { boundedJson, InvalidImage } from '@/lib/storage/images'
import { fileError, StorageUnavailable } from '@/lib/storage'
import { NextRequest, NextResponse } from 'next/server'
import { PersonStatus, LinkKind, LinkEventType } from '@/bonyad/lib/hosting/db'
import { registerGroupSchema, registerGroupUpdateSchema } from '@/bonyad/lib/hosting/validations/reception'
import { findTenantBySlug } from '@/bonyad/lib/hosting/services/tenant-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import {
  createGroupWithSupervisor,
  findGroupByNationalCode,
  addMemberToGroup,
  updateRegisteredGroup,
  deleteGroupCompletely,
} from '@/bonyad/lib/hosting/services/group-service'
import { addVehicleToGroup } from '@/bonyad/lib/hosting/services/vehicle-service'
import { setPersonPhoto } from '@/bonyad/lib/hosting/services/person-service'
import { resolveShortLink, recordLinkEvent } from '@/bonyad/lib/hosting/services/link-service'
import { sendTemplateSms } from '@/bonyad/lib/hosting/services/sms-service'
import { assertCapacityAvailable } from '@/bonyad/lib/hosting/services/stats-service'

/** جمع نفرات هر جنسیت در سرپرست + اعضا — برای چک ظرفیت قبل از ثبت‌نام. */
function countGenders(people: { gender: 'MALE' | 'FEMALE' }[]) {
  return {
    male: people.filter((p) => p.gender === 'MALE').length,
    female: people.filter((p) => p.gender === 'FEMALE').length,
  }
}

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

  const body = await boundedJson(req).catch(fileError)
  if (body instanceof Response) return body
  const parsed = registerGroupSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const { members, vehicles, ref, photoDataUrl, ...supervisorData } = parsed.data
  const link = ref ? await resolveShortLink(ref) : null

  // BR-02: کد ملی در هر دوره یکتاست.
  const existing = await findGroupByNationalCode(tenant.id, event.id, supervisorData.nationalCode)
  if (existing) {
    if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.REGISTER, LinkEventType.FAIL, link.id, 'already-registered')
    return NextResponse.json({ success: false, error: 'این کد ملی قبلاً در این دوره ثبت‌نام یا پذیرش شده است' }, { status: 409 })
  }

  try {
    await assertCapacityAvailable(tenant.id, event.id, countGenders([{ gender: supervisorData.gender }, ...members]))
  } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'ظرفیت تکمیل شده است' }, { status: 409 })
  }

  const group = await createGroupWithSupervisor(
    tenant.id,
    event.id,
    PUBLIC_REGISTRATION_ACTOR,
    supervisorData,
    PersonStatus.REGISTERED
  )

  // اگر هر کدام از مراحل بعدی (عکس/اعضا/خودرو) شکست بخورد، گروهِ نیمه‌ساخته پاک می‌شود تا نه
  // داده‌ی یتیم بماند و نه کد ملی برای تلاش دوباره‌ی کاربر قفل شود.
  try {
    if (group.supervisorId) {
      await setPersonPhoto(tenant.id, event.id, group.supervisorId, photoDataUrl)
    }

    for (const member of members) {
      await addMemberToGroup(
        tenant.id,
        event.id,
        PUBLIC_REGISTRATION_ACTOR,
        { ...member, groupId: group.id },
        PersonStatus.REGISTERED
      )
    }

    for (const vehicle of vehicles) {
      await addVehicleToGroup(tenant.id, event.id, group.id, PUBLIC_REGISTRATION_ACTOR, vehicle)
    }
  } catch (e) {
    await deleteGroupCompletely(tenant.id, event.id, group.id)
    if (e instanceof InvalidImage || e instanceof StorageUnavailable) return fileError(e)
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در ثبت‌نام'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }

  if (link) await recordLinkEvent(tenant.id, event.id, LinkKind.REGISTER, LinkEventType.COMPLETE, link.id)

  if (supervisorData.mobile) {
    await getSettings(tenant.id)
      .then((settings) =>
        sendTemplateSms(tenant.id, 'REGISTRATION_CONFIRMED', supervisorData.mobile!, {
          NAME: `${supervisorData.firstName} ${supervisorData.lastName}`,
          GROUP_CODE: String(group.code),
          EVENT_NAME: event.name,
          VENUE_NAME: settings.venueName,
        })
      )
      .catch(() => {})
  }

  return NextResponse.json({ success: true, data: { groupCode: group.code } }, { status: 201 })
}

/**
 * ویرایش ثبت‌نام قبلی (هنوز REGISTERED) وقتی کاربر دوباره همان کد ملی را در فرم عمومی می‌زند —
 * جایگزین رفتار قبلی که فقط پیام «قبلاً ثبت شده‌اید» نشان می‌داد.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params
  const tenant = await findTenantBySlug(tenantSlug)
  if (!tenant || !tenant.active) {
    return NextResponse.json({ success: false, error: 'ثبت‌نام یافت نشد' }, { status: 404 })
  }

  const event = await getActiveEvent(tenant.id)
  if (!event) {
    return NextResponse.json({ success: false, error: 'در حال حاضر ثبت‌نام فعال نیست' }, { status: 400 })
  }

  const body = await boundedJson(req).catch(fileError)
  if (body instanceof Response) return body
  const parsed = registerGroupUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const { members, vehicles, ref, photoDataUrl, nationalCode, ...supervisorData } = parsed.data

  const existing = await findGroupByNationalCode(tenant.id, event.id, nationalCode)
  if (!existing) {
    return NextResponse.json({ success: false, error: 'ثبت‌نامی برای این کد ملی یافت نشد' }, { status: 404 })
  }

  try {
    await assertCapacityAvailable(
      tenant.id,
      event.id,
      countGenders([{ gender: supervisorData.gender }, ...members]),
      existing.id
    )
  } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'ظرفیت تکمیل شده است' }, { status: 409 })
  }

  try {
    const group = await updateRegisteredGroup(
      tenant.id,
      event.id,
      existing.id,
      PUBLIC_REGISTRATION_ACTOR,
      supervisorData,
      members,
      vehicles
    )
    if (!group) throw new Error('NOT_FOUND: ثبت‌نامی یافت نشد')

    if (photoDataUrl && group.supervisorId) {
      await setPersonPhoto(tenant.id, event.id, group.supervisorId, photoDataUrl)
    }

    if (supervisorData.mobile) {
      await getSettings(tenant.id)
        .then((settings) =>
          sendTemplateSms(tenant.id, 'REGISTRATION_CONFIRMED', supervisorData.mobile!, {
            NAME: `${supervisorData.firstName} ${supervisorData.lastName}`,
            GROUP_CODE: String(group.code),
            EVENT_NAME: event.name,
            VENUE_NAME: settings.venueName,
          })
        )
        .catch(() => {})
    }

    return NextResponse.json({ success: true, data: { groupCode: group.code } })
  } catch (e) {
    if (e instanceof InvalidImage || e instanceof StorageUnavailable) return fileError(e)
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در بروزرسانی ثبت‌نام'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
