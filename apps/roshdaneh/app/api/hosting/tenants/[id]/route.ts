import { NextRequest, NextResponse } from 'next/server'
import { governanceResponse } from '@/lib/governance/errors'
import { Role } from '@/bonyad/lib/hosting/db'
import { requireAuth } from '@/bonyad/lib/hosting/current-user'
import { updateTenantStatusSchema } from '@/bonyad/lib/hosting/validations/tenant'
import { setTenantActive } from '@/bonyad/lib/hosting/services/tenant-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  if (user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json().catch(() => null)
  const parsed = updateTenantStatusSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const updated = await setTenantActive(id, parsed.data.active, user.id, body?.reauthPassword)
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    const denied = governanceResponse(error)
    if (denied) return denied
    return NextResponse.json({ success: false, error: 'مستأجر یافت نشد' }, { status: 404 })
  }
}
