import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { paymentInspect } from '@/bonyad/lib/clubs/access'
import { missing, serveReceipt } from '@/lib/storage'
import { receiptBinding } from '@/lib/storage/domain'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const { paymentId } = await context.params
  const payment = await db.paymentTransaction.findUnique({
    where: { id: paymentId },
    select: { id: true, organizationId: true, userId: true, method: true, receiptFileId: true },
  })
  if (!payment || !payment.receiptFileId || payment.method !== 'CARD_TO_CARD') return missing()
  if (payment.userId !== session.user.id) {
    const manager = await getItekafManagerScope(paymentInspect)
    if (!manager || manager.organizationId !== payment.organizationId) return missing()
  }
  const response = await serveReceipt(payment.receiptFileId, receiptBinding(payment.id, payment.organizationId))
  response.headers.set('Cache-Control', 'private, no-store, max-age=0')
  return response
}
