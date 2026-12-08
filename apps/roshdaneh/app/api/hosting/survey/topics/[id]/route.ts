import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { updateSurveyTopicSchema } from '@/bonyad/lib/hosting/validations/survey'
import { deleteSurveyTopic, updateSurveyTopic } from '@/bonyad/lib/hosting/services/survey-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const parsed = updateSurveyTopicSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const updated = await updateSurveyTopic(tenantId, id, parsed.data)
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خطا' }, { status: 404 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  try {
    await deleteSurveyTopic(tenantId, id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خطا' }, { status: 400 })
  }
}
