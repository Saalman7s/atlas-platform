import { NextResponse } from 'next/server'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { paymentManage } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { cardAccountCreateSchema } from '@/bonyad/lib/payments/card-accounts'

export const runtime = 'nodejs'

export async function GET() {
  const manager = await getItekafManagerScope(paymentManage)
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const cards = await db.cardToCardAccount.findMany({
    where: { organizationId: manager.organizationId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, cardNumber: true, holderName: true, bankName: true, iban: true, label: true, isActive: true, sortOrder: true, createdAt: true, updatedAt: true },
  })
  return NextResponse.json({ cards })
}

export async function POST(request: Request) {
  const manager = await getItekafManagerScope(paymentManage)
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const parsed = cardAccountCreateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات کارت معتبر نیست.' }, { status: 422 })
  try {
    const card = await db.cardToCardAccount.create({
      data: { ...parsed.data, organizationId: manager.organizationId, createdById: manager.userId },
      select: { id: true, cardNumber: true, holderName: true, bankName: true, iban: true, label: true, isActive: true, sortOrder: true },
    })
    return NextResponse.json({ card }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این شمارهٔ کارت قبلاً برای مجموعه ثبت شده است.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت کارت انجام نشد.' }, { status: 500 })
  }
}
