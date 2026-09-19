import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { toggleChecklistItem } from '@/lib/checklist/checklist-service'
import { toggleChecklistSchema } from '@/lib/checklist/validations'

type Params = { params: Promise<{ id: string }> }

/** PATCH /api/checklist/[id] — تیک‌زدن/برداشتن تیک. فقط صاحب اقدام (checklist-service.ts) */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  const { id } = await params
  const body = await req.json()
  const parsed = toggleChecklistSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const updated = await toggleChecklistItem(user, tenantId, id, parsed.data.done)
    return NextResponse.json({ success: true, item: updated })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'اقدام یافت نشد' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    console.error('Checklist PATCH error:', error)
    return NextResponse.json({ success: false, error: 'خطا در به‌روزرسانی اقدام' }, { status: 500 })
  }
}
