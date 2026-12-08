import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { addMemberSchema } from '@/bonyad/lib/hosting/validations/reception'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { addMemberToGroup, findPersonByNationalCode, getGroupOrThrow } from '@/bonyad/lib/hosting/services/group-service'
import { assertCapacityAvailable } from '@/bonyad/lib/hosting/services/stats-service'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const parsed = addMemberSchema.safeParse({ ...body, groupId: id })
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    await getGroupOrThrow(tenantId, event.id, id)
  } catch {
    return NextResponse.json({ success: false, error: 'گروه یافت نشد' }, { status: 404 })
  }

  // BR-02: کد ملی در هر دوره یکتاست (در صورت وارد شدن برای عضو).
  if (parsed.data.nationalCode) {
    const existing = await findPersonByNationalCode(tenantId, event.id, parsed.data.nationalCode)
    if (existing) {
      return NextResponse.json({ success: false, error: 'این کد ملی قبلاً در این دوره ثبت شده است' }, { status: 409 })
    }
  }

  try {
    const additions = { male: parsed.data.gender === 'MALE' ? 1 : 0, female: parsed.data.gender === 'FEMALE' ? 1 : 0 }
    await assertCapacityAvailable(tenantId, event.id, additions)
  } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'ظرفیت تکمیل شده است' }, { status: 409 })
  }

  const member = await addMemberToGroup(tenantId, event.id, user.id, parsed.data)
  return NextResponse.json({ success: true, data: member }, { status: 201 })
}
