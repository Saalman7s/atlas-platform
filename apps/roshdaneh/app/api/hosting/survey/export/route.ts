import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { exportSurveyResponses } from '@/bonyad/lib/hosting/services/report-export-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const eventId = req.nextUrl.searchParams.get('eventId')
  if (!eventId) return NextResponse.json({ success: false, error: 'eventId الزامی است' }, { status: 400 })

  const buffer = await exportSurveyResponses(tenantId, eventId)
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="survey.xlsx"',
    },
  })
}
