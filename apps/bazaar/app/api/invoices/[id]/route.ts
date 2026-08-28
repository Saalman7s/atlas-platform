// Source: apps/bazaar/app/api/products/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../../products/_helpers'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const invoice = await db.invoice.findFirst({
    where: { id, organizationId },
    include: { items: true },
  })
  if (!invoice) return jsonError('فاکتور یافت نشد', 404)

  return NextResponse.json({ success: true, data: invoice })
}

// تبدیل پیش‌فاکتور (DRAFT) به فاکتور (CONFIRMED) — تنها انتقال مجاز این متد
export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.invoice.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('فاکتور یافت نشد', 404)

  if (existing.status !== 'DRAFT') {
    return jsonError('فقط پیش‌فاکتور را می‌توان به فاکتور تبدیل کرد', 409)
  }

  const invoice = await db.invoice.update({
    where: { id },
    data: { status: 'CONFIRMED', confirmedAt: new Date() },
    include: { items: true },
  })

  return NextResponse.json({ success: true, data: invoice })
}

// حذف = لغو نرم (status=CANCELLED)، هرگز hard delete — مطابق قاعدهٔ فاز ۱
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.invoice.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('فاکتور یافت نشد', 404)

  if (existing.status === 'CANCELLED') {
    return jsonError('این فاکتور قبلاً لغو شده است', 409)
  }

  const invoice = await db.invoice.update({
    where: { id },
    data: { status: 'CANCELLED' },
    include: { items: true },
  })

  return NextResponse.json({ success: true, data: invoice })
}
