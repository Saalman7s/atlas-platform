import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { resolveGatewayPayment } from '@/bonyad/lib/payments/reconcile'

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
    where: { trackId, purpose: 'ITEKAF' },
    select: { status: true, createdAt: true, method: true },
  })
  if (!payment || payment.method !== 'ZIBAL') return resultUrl(request, 'failed')
  if (payment.status === 'PAID') return resultUrl(request, 'success')

  try {
    const { result, code } = await resolveGatewayPayment({ trackId, createdAt: payment.createdAt })
    return resultUrl(request, result, code)
  } catch {
    return resultUrl(request, 'pending')
  }
}
