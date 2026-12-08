import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { saveReportSectionsSchema } from '@/bonyad/lib/hosting/validations/report'
import { saveReportSections } from '@/bonyad/lib/hosting/services/report-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { eventId } = await params
  const parsed = saveReportSectionsSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const updated = await saveReportSections(tenantId, eventId, parsed.data.sections)
    return NextResponse.json({ success: true, data: updated })
  } catch {
    return NextResponse.json({ success: false, error: 'دوره یافت نشد' }, { status: 404 })
  }
}
