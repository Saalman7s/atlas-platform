import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { createCourtSession, listCourtSessions } from '@/lib/case/session-service'
import { createCourtSessionSchema } from '@/lib/validations/case'

type Params = { params: Promise<{ id: string }> }

/** GET /api/cases/[id]/sessions — لیست جلسات دادگاه پرونده */
export async function GET(_req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  const { id } = await params
  try {
    const sessions = await listCourtSessions(user, tenantId, id)
    return NextResponse.json({ success: true, sessions })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'پرونده یافت نشد' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    console.error('Sessions GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت جلسات' }, { status: 500 })
  }
}

/** POST /api/cases/[id]/sessions — ثبت جلسه‌ی دادگاه جدید (مالک پرونده یا سرپرست) */
export async function POST(req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  const { id } = await params
  const body = await req.json()
  const parsed = createCourtSessionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const created = await createCourtSession(user, tenantId, id, parsed.data)
    return NextResponse.json({ success: true, session: created })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'پرونده یافت نشد' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    console.error('Sessions POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت جلسه' }, { status: 500 })
  }
}
