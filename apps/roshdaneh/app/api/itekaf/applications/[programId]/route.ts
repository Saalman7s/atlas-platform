import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { shouldPromoteItekafWaitlist } from '@/bonyad/lib/itekaf/waitlist'

export async function DELETE(_request: Request, context: { params: Promise<{ programId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  const { programId } = await context.params

  try {
    const result = await db.$transaction(async (tx) => {
      const application = await tx.itekafApplication.findUnique({
        where: { programId_userId: { programId, userId: session.user.id } },
        select: { id: true, status: true, program: { select: { startsAt: true, capacity: true } }, payments: { where: { status: { in: ['PENDING', 'PAID'] } }, select: { id: true, status: true }, take: 1 } },
      })
      if (!application) throw new Error('ITEKAF_APPLICATION_NOT_FOUND')
      if (application.status === 'CANCELLED') return { status: 'CANCELLED' as const, promoted: false }
      if (application.payments.some((payment) => payment.status === 'PAID')) throw new Error('ITEKAF_PAYMENT_REQUIRES_REFUND')
      if (application.payments.some((payment) => payment.status === 'PENDING')) throw new Error('ITEKAF_PAYMENT_PENDING')
      if (application.program.startsAt <= new Date()) throw new Error('ITEKAF_PROGRAM_STARTED')

      await tx.itekafApplication.update({
        where: { id: application.id },
        data: { status: 'CANCELLED', reviewNote: null, reviewedById: null, reviewedAt: null },
      })

      const activeApplications = await tx.itekafApplication.count({ where: { programId, status: { in: ['PENDING', 'APPROVED'] } } })
      const nextApplicant = await tx.itekafApplication.findFirst({
        where: { programId, status: 'WAITLISTED' },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true },
      })
      let promoted = false
      if (nextApplicant && shouldPromoteItekafWaitlist({
        capacity: application.program.capacity,
        activeApplications,
        waitlistedApplications: 1,
      })) {
        await tx.itekafApplication.update({
          where: { id: nextApplicant.id },
          data: { status: 'PENDING', reviewNote: null, reviewedById: null, reviewedAt: null },
        })
        promoted = true
      }
      return { status: 'CANCELLED' as const, promoted }
    }, { isolationLevel: 'Serializable' })

    return NextResponse.json({ application: { status: result.status }, promoted: result.promoted })
  } catch (error) {
    if (error instanceof Error && error.message === 'ITEKAF_APPLICATION_NOT_FOUND') {
      return NextResponse.json({ error: 'درخواست ثبت‌نام پیدا نشد.' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_PROGRAM_STARTED') {
      return NextResponse.json({ error: 'پس از شروع برنامه امکان لغو ثبت‌نام وجود ندارد.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_PAYMENT_REQUIRES_REFUND') {
      return NextResponse.json({ error: 'این درخواست پرداخت موفق دارد؛ برای لغو و بازپرداخت با مدیر مجموعه هماهنگ کنید.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_PAYMENT_PENDING') {
      return NextResponse.json({ error: 'وضعیت پرداخت هنوز نهایی نشده است؛ برای جلوگیری از لغو هم‌زمان با پرداخت، کمی بعد دوباره بررسی کنید.' }, { status: 409 })
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') {
      return NextResponse.json({ error: 'هم‌زمان ظرفیت برنامه تغییر کرد؛ صفحه را تازه‌سازی کنید.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'لغو درخواست با خطا روبه‌رو شد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
