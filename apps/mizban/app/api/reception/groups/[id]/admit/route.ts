import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/lib/db'
import { hasModuleAccess } from '@/lib/current-user'
import { getTenantScope } from '@/lib/tenant-scope'
import { updatePersonSchema, type UpdatePersonValues } from '@/lib/validations/reception'
import { getActiveEvent } from '@/lib/services/event-service'
import { admitGroup } from '@/lib/services/group-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  const body = await req.json().catch(() => ({}))
  let supervisorUpdates: Partial<UpdatePersonValues> | undefined
  if (body && Object.keys(body).length > 0) {
    const parsed = updatePersonSchema.partial().safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
    }
    supervisorUpdates = parsed.data
  }

  try {
    const group = await admitGroup(tenantId, event.id, id, supervisorUpdates)
    return NextResponse.json({ success: true, data: { group } })
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 400 })
  }
}
