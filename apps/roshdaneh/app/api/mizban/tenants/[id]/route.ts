import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/mizban-db'
import { requireAuth } from '@/lib/mizban-current-user'
import { updateTenantStatusSchema } from '@/lib/validations/tenant'
import { setTenantActive } from '@/lib/services/tenant-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  if (user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const parsed = updateTenantStatusSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const updated = await setTenantActive(id, parsed.data.active)
    return NextResponse.json({ success: true, data: updated })
  } catch {
    return NextResponse.json({ success: false, error: 'مستأجر یافت نشد' }, { status: 404 })
  }
}
