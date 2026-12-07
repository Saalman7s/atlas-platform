import { NextRequest, NextResponse } from 'next/server'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { setStepCompleted } from '@/lib/roshdaneh/service'

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, organizationId } = await getGrowthScope()
    const { id } = await context.params
    const body = (await req.json().catch(() => ({}))) as { completed?: unknown }
    if (typeof body.completed !== 'boolean') {
      return NextResponse.json({ success: false, error: 'وضعیت گام نامعتبر است' }, { status: 422 })
    }
    const result = await setStepCompleted(organizationId, user.id, id, body.completed)
    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'به‌روزرسانی گام انجام نشد' }, { status: 400 })
  }
}
