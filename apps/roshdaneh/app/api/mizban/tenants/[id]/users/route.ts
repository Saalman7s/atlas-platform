import { NextResponse } from 'next/server'
import { Role } from '@/lib/mizban-db'
import { requireAuth } from '@/lib/mizban-current-user'
import { listTenantUsers } from '@/lib/services/tenant-service'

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
