import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { lookupSchema } from '@/bonyad/lib/hosting/validations/reception'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { findGroupByNationalCode, findLatestPersonAcrossEvents } from '@/bonyad/lib/hosting/services/group-service'

// کد ملی هرگز در query نمی‌آید؛ به همین دلیل جست‌وجو با POST + body انجام می‌شود.
export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = lookupSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  const group = await findGroupByNationalCode(tenantId, event.id, parsed.data.nationalCode)
  if (group) {
    return NextResponse.json({ success: true, data: { found: true, group } })
  }

  // اگر در دوره‌ی جاری ثبت نشده، اطلاعات آخرین دوره برای پیش‌پرکردن فرم سرپرست برگردانده می‌شود.
  const latest = await findLatestPersonAcrossEvents(tenantId, parsed.data.nationalCode)
  const prefill = latest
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
    : null

  return NextResponse.json({ success: true, data: { found: false, group: null, prefill } })
}
