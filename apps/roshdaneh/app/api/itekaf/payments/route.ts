import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { itekafFeeRial } from '@/bonyad/lib/itekaf/pricing'
import { startPayment } from '@/bonyad/lib/payments/service'

export const runtime = 'nodejs'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای مشاهدهٔ پرداخت‌ها وارد حساب شوید.' }, { status: 401 })

  const payments = await db.paymentTransaction.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true, amountRial: true, status: true, refNumber: true, description: true, createdAt: true,
      program: { select: { id: true, title: true } },
    },
  })
  return NextResponse.json({ payments, gatewayReady: Boolean(process.env.ZIBAL_MERCHANT_ID || process.env.ETEBAR_ZIBAL_MERCHANT) })
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای پرداخت وارد حساب شوید.' }, { status: 401 })

  const body = await request.json().catch(() => null) as { programId?: unknown } | null
  if (typeof body?.programId !== 'string' || body.programId.length < 1 || body.programId.length > 100) {
    return NextResponse.json({ error: 'شناسهٔ برنامه معتبر نیست.' }, { status: 422 })
  }

  const application = await db.itekafApplication.findFirst({
    where: { programId: body.programId, userId: session.user.id, status: 'APPROVED' },
    select: {
      id: true, organizationId: true, userId: true, programId: true,
      program: { select: { title: true, startsAt: true } },
      user: { select: { registrationApplication: { select: { clubs: true, status: true } } } },
    },
  })
  if (!application) return NextResponse.json({ error: 'پرداخت پس از پذیرش درخواست اعتکاف در دسترس است.' }, { status: 403 })
  if (application.program.startsAt <= new Date()) return NextResponse.json({ error: 'پس از شروع برنامه امکان پرداخت وجود ندارد.' }, { status: 409 })
  if (application.user.registrationApplication?.status !== 'APPROVED') {
    return NextResponse.json({ error: 'احراز هویت سطح ۲ شما تأیید نشده است؛ پرداخت ممکن نیست.' }, { status: 403 })
  }
  const feeAmountRial = itekafFeeRial(application.user.registrationApplication.clubs)

  const alreadyPaid = await db.paymentTransaction.findFirst({
    where: { applicationId: application.id, status: 'PAID' }, select: { id: true },
  })
  if (alreadyPaid) return NextResponse.json({ error: 'هزینهٔ این ثبت‌نام قبلاً پرداخت شده است.' }, { status: 409 })

  const result = await startPayment({
    organizationId: application.organizationId,
    userId: application.userId,
    amountRial: feeAmountRial,
    description: `هزینهٔ اعتکاف - ${application.program.title}`,
    purpose: 'ITEKAF',
    programId: application.programId,
    applicationId: application.id,
    callbackPath: '/api/itekaf/payment-callback',
    requestUrl: request.url,
  })
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
  return NextResponse.json({ paymentUrl: result.paymentUrl })
}
