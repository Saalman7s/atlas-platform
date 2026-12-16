import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { itekafFeeRial } from '@/bonyad/lib/itekaf/pricing'
import { startPayment } from '@/bonyad/lib/payments/service'
import { getLevel2Identity } from '@/bonyad/lib/itekaf/level2-identity'
import { isZibalConfigured } from '@/bonyad/lib/payment-config'

export const runtime = 'nodejs'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای مشاهدهٔ پرداخت‌ها وارد حساب شوید.' }, { status: 401 })

  const payments = await db.paymentTransaction.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true, amountRial: true, method: true, status: true, refNumber: true, description: true, createdAt: true,
      reviewNote: true, reviewedAt: true, destinationCardNumber: true, destinationCardHolder: true,
      cardTransferRef: true, receiptMime: true, receiptOriginalName: true, receiptUploadedAt: true,
      program: { select: { id: true, title: true } },
    },
  })
  return NextResponse.json({ payments, gatewayReady: isZibalConfigured() }, { headers: { 'Cache-Control': 'private, no-store' } })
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
  const level2 = await getLevel2Identity(application.userId)
  if (!level2.approved) {
    return NextResponse.json({ error: 'احراز هویت سطح ۲ شما تأیید نشده است؛ پرداخت ممکن نیست.' }, { status: 403 })
  }
  const clubsForFee = application.user.registrationApplication?.clubs?.length ? application.user.registrationApplication.clubs : level2.clubs
  const feeAmountRial = itekafFeeRial(clubsForFee)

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
