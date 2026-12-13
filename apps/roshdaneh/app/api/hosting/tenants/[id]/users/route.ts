import { NextResponse } from 'next/server'
import { requireAuth } from '@/bonyad/lib/hosting/current-user'
import { assertVerifiedPlatformAdministrator } from '@/lib/governance/foundation-admin'
import { governanceResponse } from '@/lib/governance/errors'
import { listTenantUsers } from '@/bonyad/lib/hosting/services/tenant-service'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  const { id } = await params
  try {
    await assertVerifiedPlatformAdministrator(user.id)
    const users = await listTenantUsers(id)
    return NextResponse.json({ success: true, data: users })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ success: false, error: 'مستأجر یافت نشد' }, { status: 404 })
  }
}
