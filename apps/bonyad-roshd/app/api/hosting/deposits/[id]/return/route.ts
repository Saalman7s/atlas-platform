import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/lib/hosting/db'
import { hasModuleAccess } from '@/lib/hosting/current-user'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/lib/hosting/services/event-service'
import { DepositAlreadyReturnedError, DepositNotFoundError, returnDeposit } from '@/lib/hosting/services/deposit-service'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.DEPOSIT)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const deposit = await returnDeposit(tenantId, event.id, id, user.id)
    return NextResponse.json({ success: true, data: deposit })
  } catch (e) {
    if (e instanceof DepositNotFoundError) return NextResponse.json({ success: false, error: e.message }, { status: 404 })
    if (e instanceof DepositAlreadyReturnedError) return NextResponse.json({ success: false, error: e.message }, { status: 409 })
    throw e
  }
}
