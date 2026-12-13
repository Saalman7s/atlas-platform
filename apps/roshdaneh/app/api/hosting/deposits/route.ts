import { NextRequest, NextResponse } from 'next/server'
import { DepositStatus, Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { createDepositSchema } from '@/bonyad/lib/hosting/validations/deposit'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { createDeposit, listDeposits, PersonNotFoundError } from '@/bonyad/lib/hosting/services/deposit-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId || !hasModuleAccess(user, Module.DEPOSIT)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const { searchParams } = new URL(req.url)
  const statusParam = searchParams.get('status')
  const status = statusParam && statusParam in DepositStatus ? (statusParam as DepositStatus) : undefined
  const search = searchParams.get('search') ?? undefined
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

  const result = await listDeposits(tenantId, event.id, { status, search, page, pageSize })
  return NextResponse.json({ success: true, data: result })
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.DEPOSIT)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const settings = await getSettings(tenantId)
  if (!settings.enableDeposits) {
    return NextResponse.json({ success: false, error: 'ماژول امانات برای این مستأجر فعال نیست' }, { status: 400 })
  }

  const parsed = createDepositSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const deposit = await createDeposit(tenantId, event.id, user.id, parsed.data)
    return NextResponse.json({ success: true, data: deposit }, { status: 201 })
  } catch (e) {
    if (e instanceof PersonNotFoundError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 404 })
    }
    throw e
  }
}
