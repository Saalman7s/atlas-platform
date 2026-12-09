import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { requestZibalPayment } from '@aatilis/zibal'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { isZibalConfigured } from '@/bonyad/lib/payment-config'
import { itekafFeeRial } from '@/bonyad/lib/itekaf/pricing'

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
  return NextResponse.json({ payments, gatewayReady: isZibalConfigured() })
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای پرداخت وارد حساب شوید.' }, { status: 401 })
  if (!isZibalConfigured()) {
    return NextResponse.json({ error: 'درگاه زیبال هنوز برای این محیط پیکربندی نشده است.' }, { status: 503 })
  }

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

  const reusable = await db.paymentTransaction.findFirst({
    where: {
      applicationId: application.id, status: 'PENDING', trackId: { not: null },
      createdAt: { gt: new Date(Date.now() - 15 * 60 * 1000) },
    },
    orderBy: { createdAt: 'desc' }, select: { trackId: true },
  })
  if (reusable?.trackId) {
    return NextResponse.json({ paymentUrl: `https://gateway.zibal.ir/start/${encodeURIComponent(reusable.trackId)}` })
  }

  const payment = await db.paymentTransaction.create({
    data: {
      organizationId: application.organizationId,
      programId: application.programId,
      applicationId: application.id,
      userId: application.userId,
      amountRial: feeAmountRial,
      description: `هزینهٔ اعتکاف - ${application.program.title}`.slice(0, 250),
    },
    select: { id: true, amountRial: true, description: true },
  })

  const callbackUrl = new URL('/api/itekaf/payment-callback', request.url).toString()
  let gateway: Awaited<ReturnType<typeof requestZibalPayment>>
  try {
    gateway = await requestZibalPayment({
      amountRial: payment.amountRial,
      callbackUrl,
      description: payment.description,
      orderId: `itekaf:${payment.id}`,
    })
  } catch {
    await db.paymentTransaction.update({ where: { id: payment.id }, data: { status: 'FAILED' } })
    return NextResponse.json({ error: 'اتصال به درگاه پرداخت ناموفق بود؛ دوباره تلاش کنید.' }, { status: 502 })
  }

  if (!gateway.ok || !gateway.trackId || !gateway.paymentUrl) {
    await db.paymentTransaction.update({ where: { id: payment.id }, data: { status: 'FAILED' } })
    return NextResponse.json({ error: gateway.error || 'ساخت درخواست پرداخت در درگاه ممکن نشد.' }, { status: 502 })
  }

  try {
    await db.paymentTransaction.update({ where: { id: payment.id }, data: { trackId: gateway.trackId } })
  } catch {
    return NextResponse.json({ error: 'ثبت شناسهٔ پرداخت انجام نشد؛ با پشتیبانی تماس بگیرید.' }, { status: 503 })
  }

  return NextResponse.json({ paymentUrl: gateway.paymentUrl })
}
