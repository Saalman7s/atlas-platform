import { NextRequest, NextResponse } from 'next/server'
import { verifyZibalPayment } from '@aatilis/zibal'
import { db } from '@/bonyad/lib/db'
import { finalizePaymentTransaction } from '@/bonyad/lib/payments/finalize'
import { parseGatewayStatusCode } from '@/bonyad/lib/payments/status'

export const runtime = 'nodejs'

/** آدرس پایهٔ اپ — فقط از env یا origin خود درخواست (نه از Host قابل‌دستکاری). */
function appBase(request: NextRequest): string {
  return process.env.NEXTAUTH_URL || request.nextUrl.origin
}

function resultUrl(request: NextRequest, result: 'success' | 'failed' | 'pending', code: number | null = null): NextResponse {
  const url = new URL('/dashboard/payment', appBase(request))
  url.searchParams.set('result', result)
  if (code != null) url.searchParams.set('code', String(code))
  return NextResponse.redirect(url)
}

export async function GET(request: NextRequest) {
  const trackId = request.nextUrl.searchParams.get('trackId') ?? request.nextUrl.searchParams.get('Authority')
  if (!trackId || trackId.length < 1 || trackId.length > 100) {
    return resultUrl(request, 'failed')
  }

  const payment = await db.paymentTransaction.findUnique({
    where: { trackId },
    select: { id: true, status: true, amountRial: true },
  })
  if (!payment) return resultUrl(request, 'failed')
  if (payment.status === 'PAID') return resultUrl(request, 'success')

  // status نهایی (FAILED) یعنی پرداخت‌شده نبوده — دوباره verify نکن.
  if (payment.status !== 'PENDING') return resultUrl(request, 'failed')

  const statusCode = parseGatewayStatusCode(request.nextUrl.searchParams.get('status'))
  const successParam = request.nextUrl.searchParams.get('success')

  // زیبال با `success=0` کاربر را برگرداند — پرداخت‌شده نیست؛ verify لازم نیست.
  if (successParam != null && Number(successParam) !== 1) {
    await db.paymentTransaction.updateMany({
      where: { id: payment.id, status: 'PENDING' },
      data: { status: 'FAILED', gatewayStatus: statusCode },
    })
    return resultUrl(request, 'failed', statusCode)
  }

  let verified: Awaited<ReturnType<typeof verifyZibalPayment>>
  try {
    verified = await verifyZibalPayment(trackId)
  } catch {
    // نتیجه نامعلوم — FAILED نکن؛ callback بعدی یا reconciler پیگیری می‌کند.
    return resultUrl(request, 'pending')
  }
  if (!verified.ok) return resultUrl(request, 'pending')

  const outcome = await finalizePaymentTransaction({
    trackId,
    paid: verified.paid,
    refNumber: verified.refNumber,
    cardNumber: verified.cardNumber,
    gatewayStatus: statusCode,
    verifiedAmountRial: verified.amountRial,
  })

  if (outcome === 'PAID' || outcome === 'ALREADY_PAID') return resultUrl(request, 'success')
  if (outcome === 'AMOUNT_MISMATCH') return resultUrl(request, 'failed')
  return resultUrl(request, 'failed', statusCode)
}
