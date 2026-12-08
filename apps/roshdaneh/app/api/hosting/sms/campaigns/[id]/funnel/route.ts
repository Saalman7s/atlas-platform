import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getCampaignFunnel } from '@/bonyad/lib/hosting/services/link-service'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  try {
    const funnel = await getCampaignFunnel(tenantId, id)
    return NextResponse.json({ success: true, data: funnel })
  } catch {
    return NextResponse.json({ success: false, error: 'کمپین یافت نشد' }, { status: 404 })
  }
}
