import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { db } from '@/bonyad/lib/db'

const programSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  description: z.string().trim().max(3000).optional().default(''),
  location: z.string().trim().max(200).optional().default(''),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  registrationOpensAt: z.string().datetime(),
  registrationClosesAt: z.string().datetime(),
  capacity: z.number().int().positive().max(5000).nullable(),
  feeAmountToman: z.number().int().min(0).max(100_000_000).optional().default(0),
  status: z.enum(['DRAFT', 'OPEN', 'CLOSED']),
}).refine((value) => new Date(value.startsAt) < new Date(value.endsAt), { message: 'زمان پایان برنامه باید پس از شروع باشد.' })
  .refine((value) => new Date(value.registrationOpensAt) < new Date(value.registrationClosesAt), { message: 'بازهٔ ثبت‌نام معتبر نیست.' })
  .refine((value) => new Date(value.registrationClosesAt) <= new Date(value.startsAt), { message: 'ثبت‌نام باید پیش از شروع برنامه بسته شود.' })

export async function GET() {
  const manager = await getItekafManagerScope()
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const [programs, registrations] = await Promise.all([
    db.itekafProgram.findMany({
      where: { organizationId: manager.organizationId }, orderBy: { startsAt: 'desc' },
      include: { applications: { orderBy: { createdAt: 'asc' }, select: { id: true, status: true, reviewNote: true, createdAt: true, answers: true, user: { select: { id: true, name: true, phone: true, registrationApplication: { select: { clubs: true, status: true, membershipKind: true, createdAt: true } } } }, payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, method: true, status: true, amountRial: true, refNumber: true, reviewNote: true, destinationCardNumber: true, destinationCardHolder: true, cardTransferRef: true, receiptUploadedAt: true } } } } },
    }),
    db.registrationApplication.findMany({
      where: { organizationId: manager.organizationId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true, clubs: true, membershipKind: true, wantsItekaf: true, createdAt: true, user: { select: { id: true, name: true, phone: true } } },
    }),
  ])
  return NextResponse.json({ programs, registrations })
}

export async function POST(request: Request) {
  const manager = await getItekafManagerScope()
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const parsed = programSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات برنامه معتبر نیست.' }, { status: 422 })
  const value = parsed.data
  try {
    const program = await db.itekafProgram.create({
      data: {
        organizationId: manager.organizationId, slug: value.slug, title: value.title,
        description: value.description || null, location: value.location || null,
        startsAt: new Date(value.startsAt), endsAt: new Date(value.endsAt),
        registrationOpensAt: new Date(value.registrationOpensAt), registrationClosesAt: new Date(value.registrationClosesAt),
        capacity: value.capacity, feeAmountRial: value.feeAmountToman * 10, status: value.status,
      }, select: { id: true, title: true, slug: true, status: true },
    })
    return NextResponse.json({ program }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'این شناسهٔ کوتاه قبلاً استفاده شده است.' }, { status: 409 })
    return NextResponse.json({ error: 'ساخت برنامه با خطا روبه‌رو شد.' }, { status: 500 })
  }
}
