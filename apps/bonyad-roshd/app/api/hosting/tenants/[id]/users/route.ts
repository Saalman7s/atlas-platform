import { NextResponse } from 'next/server'
import { Role } from '@/lib/hosting/db'
import { requireAuth } from '@/lib/hosting/current-user'
import { listTenantUsers } from '@/lib/hosting/services/tenant-service'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  if (user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  try {
    const users = await listTenantUsers(id)
    return NextResponse.json({ success: true, data: users })
  } catch {
    return NextResponse.json({ success: false, error: 'مستأجر یافت نشد' }, { status: 404 })
  }
}
