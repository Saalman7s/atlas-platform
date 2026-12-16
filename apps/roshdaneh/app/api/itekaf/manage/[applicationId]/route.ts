import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { db } from '@/bonyad/lib/db'
import { ACCEPTED_APPLICATION_STATUSES } from '@/bonyad/lib/itekaf/statuses'

const reviewSchema = z.object({ status: z.enum(['APPROVED', 'WAITLISTED', 'REJECTED']), reviewNote: z.string().trim().max(1000).optional().default('') })

export async function PATCH(request: Request, context: { params: Promise<{ applicationId: string }> }) {
  const manager = await getItekafManagerScope()
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const { applicationId } = await context.params
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات بررسی معتبر نیست.' }, { status: 422 })
  try {
    const updated = await db.$transaction(async (tx) => {
      const application = await tx.itekafApplication.findFirst({
        where: { id: applicationId, organizationId: manager.organizationId },
        select: { id: true, programId: true, status: true, program: { select: { capacity: true } } },
      })
      if (!application) throw new Error('ITEKAF_APPLICATION_NOT_FOUND')
      if (application.status === 'CANCELLED') throw new Error('ITEKAF_APPLICATION_CANCELLED')
      if (application.status === 'PAYMENT_REVIEW' || application.status === 'COMPLETED') throw new Error('ITEKAF_PAYMENT_STATE_LOCKED')
      if (parsed.data.status === 'APPROVED' && application.program.capacity !== null) {
        const accepted = await tx.itekafApplication.count({ where: { programId: application.programId, status: { in: [...ACCEPTED_APPLICATION_STATUSES] }, id: { not: application.id } } })
        if (accepted >= application.program.capacity) throw new Error('ITEKAF_CAPACITY_REACHED')
      }
      return tx.itekafApplication.update({
        where: { id: application.id },
        data: { status: parsed.data.status, reviewNote: parsed.data.reviewNote || null, reviewedById: manager.userId, reviewedAt: new Date() },
        select: { id: true, status: true, reviewNote: true, reviewedAt: true },
      })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ application: updated })
  } catch (error) {
    if (error instanceof Error && error.message === 'ITEKAF_APPLICATION_NOT_FOUND') {
      return NextResponse.json({ error: 'درخواست در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_APPLICATION_CANCELLED') {
      return NextResponse.json({ error: 'درخواست لغوشده قابل بررسی نیست.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_PAYMENT_STATE_LOCKED') {
      return NextResponse.json({ error: 'این درخواست در وضعیت پرداخت یا تکمیل‌شده است و از این بخش قابل تغییر نیست.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_CAPACITY_REACHED') {
      return NextResponse.json({ error: 'ظرفیت پذیرش تکمیل است؛ درخواست را در فهرست انتظار قرار دهید.' }, { status: 409 })
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') {
      return NextResponse.json({ error: 'هم‌زمان درخواست دیگری بررسی شد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'به‌روزرسانی درخواست انجام نشد.' }, { status: 500 })
  }
}
