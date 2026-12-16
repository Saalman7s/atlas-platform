import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { itekafFeeRial } from '@/bonyad/lib/itekaf/pricing'
import { isZibalConfigured } from '@/bonyad/lib/payment-config'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای مشاهدهٔ روش‌های پرداخت وارد حساب شوید.' }, { status: 401 })
  const programId = new URL(request.url).searchParams.get('programId')
  if (!programId || programId.length > 100) return NextResponse.json({ error: 'شناسهٔ برنامه معتبر نیست.' }, { status: 422 })
  const application = await db.itekafApplication.findUnique({
    where: { programId_userId: { programId, userId: session.user.id } },
    select: {
      id: true, organizationId: true, status: true,
      user: { select: { registrationApplication: { select: { clubs: true, status: true } } } },
      payments: {
        orderBy: { createdAt: 'desc' }, take: 1,
        select: { id: true, method: true, status: true, amountRial: true, reviewNote: true, destinationCardNumber: true, destinationCardHolder: true, receiptUploadedAt: true, createdAt: true },
      },
    },
  })
  if (!application) return NextResponse.json({ error: 'درخواست اعتکاف پیدا نشد.' }, { status: 404 })
  const cards = application.status === 'APPROVED'
    ? await db.cardToCardAccount.findMany({
        where: { organizationId: application.organizationId, isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, cardNumber: true, holderName: true, bankName: true, iban: true, label: true },
      })
    : []
  return NextResponse.json({
    applicationStatus: application.status,
    gatewayReady: isZibalConfigured(),
    cardToCardAvailable: application.status === 'APPROVED' && cards.length > 0,
    feeAmountRial: itekafFeeRial(application.user.registrationApplication?.clubs),
    cards,
    latestPayment: application.payments[0] ?? null,
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
