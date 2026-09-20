import { NextRequest, NextResponse } from 'next/server'
import { can, requireTenant } from '@/lib/current-user'
import { getClientDetail, updateClient } from '@/lib/case/client-service'
import { updateClientSchema } from '@/lib/validations/case'

type Params = { params: Promise<{ id: string }> }

/** GET /api/clients/[id] — جزئیات موکل + فهرست پرونده‌ها. گیت client.manage
 * (رجوع به یادداشت app/api/clients/route.ts — لایه‌ی دوم، مستقل از requireTenant()). */
export async function GET(_req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  if (!(await can(user, 'client.manage'))) {
    return NextResponse.json({ success: false, error: 'دسترسی مجاز نیست' }, { status: 403 })
  }
  const { id } = await params
  try {
    const record = await getClientDetail(tenantId, id)
    return NextResponse.json({ success: true, client: record })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'موکل یافت نشد' }, { status: 404 })
    }
    console.error('Client GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت موکل' }, { status: 500 })
  }
}

/** PATCH /api/clients/[id] — ویرایش اطلاعات موکل. گیت client.manage (همان یادداشت بالا). */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  if (!(await can(user, 'client.manage'))) {
    return NextResponse.json({ success: false, error: 'دسترسی مجاز نیست' }, { status: 403 })
  }
  const { id } = await params
  const body = await req.json()
  const parsed = updateClientSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const updated = await updateClient(tenantId, id, parsed.data)
    return NextResponse.json({ success: true, client: updated })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'موکل یافت نشد' }, { status: 404 })
    }
    console.error('Client PATCH error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ویرایش موکل' }, { status: 500 })
  }
}
