import { NextResponse } from 'next/server'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { paymentManage } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { cardAccountUpdateSchema } from '@/bonyad/lib/payments/card-accounts'

export const runtime = 'nodejs'

type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: Context) {
  const manager = await getItekafManagerScope(paymentManage)
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const { id } = await context.params
  const parsed = cardAccountUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات کارت معتبر نیست.' }, { status: 422 })
  const existing = await db.cardToCardAccount.findFirst({ where: { id, organizationId: manager.organizationId }, select: { id: true } })
  if (!existing) return NextResponse.json({ error: 'کارت پیدا نشد.' }, { status: 404 })
  try {
    const card = await db.cardToCardAccount.update({
      where: { id: existing.id },
      data: parsed.data,
      select: { id: true, cardNumber: true, holderName: true, bankName: true, iban: true, label: true, isActive: true, sortOrder: true },
    })
    return NextResponse.json({ card })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این شمارهٔ کارت قبلاً برای مجموعه ثبت شده است.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ویرایش کارت انجام نشد.' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, context: Context) {
  const manager = await getItekafManagerScope(paymentManage)
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const { id } = await context.params
  const deleted = await db.cardToCardAccount.deleteMany({ where: { id, organizationId: manager.organizationId } })
  if (!deleted.count) return NextResponse.json({ error: 'کارت پیدا نشد.' }, { status: 404 })
  return NextResponse.json({ success: true })
}
