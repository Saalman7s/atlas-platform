import { NextRequest, NextResponse } from 'next/server'
import { verifyZibalPayment } from '@aatilis/zibal'
import { db } from '@/bonyad/lib/db'

export const runtime = 'nodejs'

function resultUrl(request: NextRequest, result: 'success' | 'failed' | 'pending') {
  const url = new URL('/dashboard/payment', request.nextUrl.origin)
  url.searchParams.set('result', result)
  return NextResponse.redirect(url)
}

export async function GET(request: NextRequest) {
  const trackId = request.nextUrl.searchParams.get('trackId') ?? request.nextUrl.searchParams.get('Authority')
  if (!trackId || trackId.length > 100) return resultUrl(request, 'failed')

  const payment = await db.paymentTransaction.findUnique({
    where: { trackId }, select: { id: true, status: true },
  })
  if (!payment) return resultUrl(request, 'failed')
  if (payment.status === 'PAID') return resultUrl(request, 'success')
  if (payment.status !== 'PENDING') return resultUrl(request, 'failed')

  let verified: Awaited<ReturnType<typeof verifyZibalPayment>>
  try {
    verified = await verifyZibalPayment(trackId)
  } catch {
    // نتیجهٔ نامعلوم را شکست قطعی نمی‌زنیم؛ callback یا تطبیق بعدی می‌تواند آن را دوباره بررسی کند.
    return resultUrl(request, 'pending')
  }
  if (!verified.ok) return resultUrl(request, 'pending')
  if (!verified.paid) {
    await db.paymentTransaction.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED' } })
    return resultUrl(request, 'failed')
  }

  const updated = await db.paymentTransaction.updateMany({
    where: { id: payment.id, status: 'PENDING' },
    data: { status: 'PAID', refNumber: verified.refNumber ?? null },
  })
  if (updated.count === 0) {
    const current = await db.paymentTransaction.findUnique({ where: { id: payment.id }, select: { status: true } })
    return resultUrl(request, current?.status === 'PAID' ? 'success' : 'pending')
  }
  return resultUrl(request, 'success')
}
