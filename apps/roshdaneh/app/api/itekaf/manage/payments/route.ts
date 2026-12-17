import { NextResponse } from 'next/server'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { paymentInspect } from '@/bonyad/lib/clubs/access'
import { financialProjection, maskPhone } from '@/lib/governance/field-masking'
import { db } from '@/bonyad/lib/db'

export const runtime = 'nodejs'
const statuses = ['AWAITING_REVIEW', 'PAID', 'REJECTED'] as const

export async function GET(request: Request) {
  const manager = await getItekafManagerScope(paymentInspect)
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const requested = new URL(request.url).searchParams.get('status')
  const status = requested && (statuses as readonly string[]).includes(requested) ? requested as typeof statuses[number] : undefined
  const payments = await db.paymentTransaction.findMany({
    where: { organizationId: manager.organizationId, method: 'CARD_TO_CARD', ...(status ? { status } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true, amountRial: true, status: true, method: true, description: true,
      cardAccountId: true, destinationCardNumber: true, destinationCardHolder: true, destinationBankName: true,
      payerName: true, cardTransferRef: true, userNote: true,
      receiptMime: true, receiptOriginalName: true, receiptSize: true, receiptUploadedAt: true,
      reviewNote: true, reviewedById: true, reviewedAt: true, paidAt: true, createdAt: true,
      application: { select: { id: true, status: true, user: { select: { name: true, phone: true } }, program: { select: { title: true } } } },
    },
  })
  return NextResponse.json({ payments: payments.map((payment) => ({
    ...financialProjection(payment),
    application: payment.application && { ...payment.application, user: { ...payment.application.user, phone: maskPhone(payment.application.user.phone) } },
  })) }, { headers: { 'Cache-Control': 'private, no-store' } })
}
