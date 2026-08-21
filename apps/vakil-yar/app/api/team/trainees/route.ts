import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { createTrainee, listTrainees } from '@/lib/team/team-service'
import { createTraineeSchema } from '@/lib/validations/case'

/** GET /api/team/trainees — لیست کارآموزهای مؤسسه (برای دراپ‌داون تخصیص + صفحه‌ی تیم) */
export async function GET() {
  const { user, tenantId } = await requireTenant()
  try {
    const trainees = await listTrainees(user, tenantId)
    return NextResponse.json({ success: true, trainees })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    console.error('Trainees GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت کارآموزها' }, { status: 500 })
  }
}

/** POST /api/team/trainees — تعریف کارآموز جدید (فقط سرپرست، capability: trainee.manage) */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const body = await req.json()
  const parsed = createTraineeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const result = await createTrainee(user, tenantId, parsed.data)
    return NextResponse.json({ success: true, membership: result.membership })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'MOBILE_TAKEN') {
      return NextResponse.json({ success: false, error: 'این شماره موبایل قبلاً ثبت شده است' }, { status: 409 })
    }
    console.error('Trainees POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت کارآموز' }, { status: 500 })
  }
}
