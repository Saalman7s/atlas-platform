import { NextResponse } from 'next/server'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { listActiveDepartmentsFlat } from '@/lib/hosting/services/khadem-department-service'

export async function GET() {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })

  const items = await listActiveDepartmentsFlat(tenantId)
  return NextResponse.json({ success: true, data: items })
}
