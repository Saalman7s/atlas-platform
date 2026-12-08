import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function DELETE(_request: Request, context: { params: Promise<{ programId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  const { programId } = await context.params
  const application = await db.itekafApplication.findUnique({
    where: { programId_userId: { programId, userId: session.user.id } },
    select: { id: true, status: true, program: { select: { startsAt: true } } },
  })
  if (!application) return NextResponse.json({ error: 'درخواست ثبت‌نام پیدا نشد.' }, { status: 404 })
  if (application.status === 'CANCELLED') return NextResponse.json({ application: { status: 'CANCELLED' } })
  if (application.program.startsAt <= new Date()) return NextResponse.json({ error: 'پس از شروع برنامه امکان لغو ثبت‌نام وجود ندارد.' }, { status: 409 })

  const updated = await db.itekafApplication.update({
    where: { id: application.id },
    data: { status: 'CANCELLED', reviewNote: null, reviewedById: null, reviewedAt: null },
    select: { status: true },
  })
  return NextResponse.json({ application: updated })
}
