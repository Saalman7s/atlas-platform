import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/hosting/db'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { updateSurveySettingsSchema } from '@/lib/hosting/validations/sms'
import { updateSurveySettings } from '@/lib/hosting/services/settings-service'

export async function PATCH(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = updateSurveySettingsSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const updated = await updateSurveySettings(tenantId, parsed.data)
  return NextResponse.json({ success: true, data: updated })
}
