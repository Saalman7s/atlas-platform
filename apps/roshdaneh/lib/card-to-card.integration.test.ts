import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'
import { db as socialDb } from '@/lib/db'
import { reviewCardToCardPayment, sanitizeReceiptName, submitCardToCardPayment } from '@/bonyad/lib/payments/card-to-card'
import { finalizePaymentTransaction } from '@/bonyad/lib/payments/finalize'
import { normalizeCardNumber, normalizeIban, formatCardNumber } from '@/bonyad/lib/payments/card-accounts'
import { activeFile } from '@/lib/storage'
import { receiptBinding } from '@/lib/storage/domain'
import { seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

const enabled = Boolean(process.env.ROSHDANEH_S3_BUCKET && process.env.S3_ENDPOINT && process.env.ROSHDANEH_TEST_DATABASE_URL)
const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n')
let png: Buffer

let orgId = ''
let otherOrgId = ''
let userId = ''
let otherUserId = ''
let managerId = ''
let programId = ''
let applicationId = ''
let cardId = ''
let inactiveCardId = ''

async function createFixture() {
  const key = randomUUID()
  const org = await db.organization.create({ data: { name: 'سازمان آزمایشی کارت', slug: `cc-${key}` } })
  const otherOrg = await db.organization.create({ data: { name: 'سازمان دیگر', slug: `cc-other-${key}` } })
  const user = await db.user.create({ data: { name: 'عضو آزمایشی', email: `member-${key}@example.com`, password: '!', organizationId: org.id } })
  const otherUser = await db.user.create({ data: { name: 'عضو دیگر', email: `other-${key}@example.com`, password: '!', organizationId: otherOrg.id } })
  const manager = await db.user.create({ data: { name: 'مدیر مجموعه', email: `manager-${key}@example.com`, password: '!', organizationId: org.id } })
  await db.organizationMembership.create({ data: { userId: manager.id, organizationId: org.id, role: 'ADMIN', active: true } })
  await seedLevelTwo(manager.id, org.id)
  const now = new Date()
  const program = await db.itekafProgram.create({
    data: {
      organizationId: org.id, slug: `prog-${key}`, title: 'اعتکاف آزمایشی',
      startsAt: new Date(now.getTime() + 86_400_000), endsAt: new Date(now.getTime() + 172_800_000),
      registrationOpensAt: now, registrationClosesAt: new Date(now.getTime() + 43_200_000), feeAmountRial: 10_000_000, status: 'OPEN',
    },
  })
  await db.registrationApplication.create({
    data: { userId: user.id, organizationId: org.id, membershipKind: 'TRAINEE', membershipReason: 'آزمون', consentAt: new Date(), clubs: ['harakat'], status: 'APPROVED' },
  })
  const application = await db.itekafApplication.create({ data: { organizationId: org.id, programId: program.id, userId: user.id, status: 'APPROVED' } })
  const card = await db.cardToCardAccount.create({ data: { organizationId: org.id, cardNumber: '6037997512345678', holderName: 'مؤسسه حرکت', bankName: 'ملی', isActive: true } })
  const inactiveCard = await db.cardToCardAccount.create({ data: { organizationId: org.id, cardNumber: '6037997512345679', holderName: 'کارت غیرفعال', isActive: false } })
  orgId = org.id; otherOrgId = otherOrg.id; userId = user.id; otherUserId = otherUser.id; managerId = manager.id
  programId = program.id; applicationId = application.id; cardId = card.id; inactiveCardId = inactiveCard.id
}

describe('card-to-card helpers', () => {
  it('normalizes card numbers, sheba and receipt names', () => {
    expect(normalizeCardNumber('۶۰۳۷-۹۹۷۵ ۱۲۳۴.۵۶۷۸')).toBe('6037997512345678')
    expect(normalizeIban('IR12 3456 7890 1234 5678 9012 34')).toBe('IR123456789012345678901234')
    expect(normalizeIban('123456789012345678901234')).toBe('IR123456789012345678901234')
    expect(normalizeIban('bad')).toBe('')
    expect(formatCardNumber('6037997512345678')).toBe('6037 9975 1234 5678')
    expect(sanitizeReceiptName('../../etc/passwd')).toBe('passwd')
    expect(sanitizeReceiptName('\u0000')).toBe('receipt')
  })
})

afterAll(async () => {
  if (orgId) {
    await socialDb.storedFile.deleteMany({ where: { purpose: 'receipt', scopeId: { in: [orgId, otherOrgId] } } })
    await db.organization.deleteMany({ where: { id: { in: [orgId, otherOrgId].filter(Boolean) } } })
  }
  const ids = [userId, otherUserId, managerId].filter(Boolean)
  if (ids.length) await db.user.deleteMany({ where: { id: { in: ids } } })
})

describe.skipIf(!enabled)('card-to-card payment workflow', () => {
  beforeAll(async () => {
    png = await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 230, g: 230, b: 230 } } }).png().toBuffer()
    await createFixture()
  })

  it('rejects a disabled destination card and invalid receipt files', async () => {
    const disabled = await submitCardToCardPayment({
      userId, programId, cardAccountId: inactiveCardId,
      receipt: { buffer: pdf, mime: 'application/pdf', size: pdf.length, originalName: 'receipt.pdf' },
    })
    expect(disabled).toMatchObject({ ok: false, status: 422 })
    await expect(submitCardToCardPayment({
      userId, programId, cardAccountId: cardId,
      receipt: { buffer: Buffer.from('not an image'), mime: 'image/png', size: 12, originalName: 'x.png' },
    })).rejects.toMatchObject({ status: 422 })
    expect(await db.paymentTransaction.count({ where: { applicationId } })).toBe(0)
    expect((await db.itekafApplication.findUniqueOrThrow({ where: { id: applicationId } })).status).toBe('APPROVED')
  })

  it('submits a receipt privately, prevents duplicates and rejects without a note', async () => {
    const result = await submitCardToCardPayment({
      userId, programId, cardAccountId: cardId, payerName: 'علی رضایی', cardTransferRef: 'TR123',
      userNote: 'واریز از کارت خودم',
      receipt: { buffer: pdf, mime: 'application/pdf', size: pdf.length, originalName: 'receipt.pdf' },
    })
    expect(result).toMatchObject({ ok: true, status: 'AWAITING_REVIEW' })
    if (!result.ok) throw new Error('submit failed')
    const payment = await db.paymentTransaction.findUniqueOrThrow({ where: { id: result.paymentId } })
    expect(payment).toMatchObject({
      method: 'CARD_TO_CARD', status: 'AWAITING_REVIEW', amountRial: 10_000_000,
      destinationCardNumber: '6037997512345678', destinationCardHolder: 'مؤسسه حرکت', destinationBankName: 'ملی',
      payerName: 'علی رضایی', cardTransferRef: 'TR123', receiptMime: 'application/pdf', receiptOriginalName: 'receipt.pdf',
    })
    expect(payment.paidAt).toBeNull()
    expect((await db.itekafApplication.findUniqueOrThrow({ where: { id: applicationId } })).status).toBe('PAYMENT_REVIEW')
    expect(await activeFile(payment.receiptFileId!, receiptBinding(payment.id, orgId))).toBeTruthy()

    const duplicate = await submitCardToCardPayment({
      userId, programId, cardAccountId: cardId,
      receipt: { buffer: pdf, mime: 'application/pdf', size: pdf.length, originalName: 'second.pdf' },
    })
    expect(duplicate).toMatchObject({ ok: false, status: 409 })
    expect(await db.paymentTransaction.count({ where: { applicationId } })).toBe(1)

    const noNote = await reviewCardToCardPayment({ organizationId: orgId, reviewerId: managerId, paymentId: payment.id, action: 'REJECT', note: ' ' })
    expect(noNote).toMatchObject({ ok: false, status: 422 })
    const crossOrg = await reviewCardToCardPayment({ organizationId: otherOrgId, reviewerId: managerId, paymentId: payment.id, action: 'APPROVE' })
    expect(crossOrg).toMatchObject({ ok: false, status: 404 })

    // Card changes after submission must not modify the payment snapshot.
    await db.cardToCardAccount.update({ where: { id: cardId }, data: { cardNumber: '6037997512340000', holderName: 'تغییر یافته' } })
    const rejected = await reviewCardToCardPayment({ organizationId: orgId, reviewerId: managerId, paymentId: payment.id, action: 'REJECT', note: 'مبلغ واریزی مطابقت ندارد' })
    expect(rejected).toMatchObject({ ok: true, status: 'REJECTED', applicationStatus: 'APPROVED' })
    const afterReject = await db.paymentTransaction.findUniqueOrThrow({ where: { id: payment.id } })
    expect(afterReject.status).toBe('REJECTED')
    expect(afterReject.reviewNote).toBe('مبلغ واریزی مطابقت ندارد')
    expect(afterReject.reviewedById).toBe(managerId)
    expect(afterReject.destinationCardNumber).toBe('6037997512345678')
    expect(afterReject.destinationCardHolder).toBe('مؤسسه حرکت')
    expect((await db.itekafApplication.findUniqueOrThrow({ where: { id: applicationId } })).status).toBe('APPROVED')

    // A rejected card-to-card row is never finalized by the Zibal path.
    const cardTrack = `track-${randomUUID()}`
    await db.paymentTransaction.update({ where: { id: payment.id }, data: { trackId: cardTrack } })
    const guard = await finalizePaymentTransaction({ trackId: cardTrack, paid: true, verifiedAmountRial: afterReject.amountRial })
    expect(guard).toBe('IGNORED')
    expect((await db.paymentTransaction.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('REJECTED')
  })

  it('allows resubmission after rejection and handles concurrent approvals exactly once', async () => {
    const second = await submitCardToCardPayment({
      userId, programId, cardAccountId: cardId,
      receipt: { buffer: png, mime: 'image/png', size: png.length, originalName: 'receipt.png' },
    })
    expect(second).toMatchObject({ ok: true, status: 'AWAITING_REVIEW' })
    if (!second.ok) throw new Error('resubmit failed')
    expect(await db.paymentTransaction.count({ where: { applicationId } })).toBe(2)

    const [a, b] = await Promise.all([
      reviewCardToCardPayment({ organizationId: orgId, reviewerId: managerId, paymentId: second.paymentId, action: 'APPROVE', note: 'تأیید شد' }),
      reviewCardToCardPayment({ organizationId: orgId, reviewerId: managerId, paymentId: second.paymentId, action: 'APPROVE', note: 'تأیید دوباره' }),
    ])
    const outcomes = [a, b]
    expect(outcomes.filter((item) => item.ok)).toHaveLength(1)
    expect(outcomes.filter((item) => !item.ok && item.status === 409)).toHaveLength(1)
    const paid = await db.paymentTransaction.findUniqueOrThrow({ where: { id: second.paymentId } })
    expect(paid.status).toBe('PAID')
    expect(paid.paidAt).toBeTruthy()
    expect(paid.reviewedById).toBe(managerId)
    expect((await db.itekafApplication.findUniqueOrThrow({ where: { id: applicationId } })).status).toBe('COMPLETED')
    const third = await submitCardToCardPayment({
      userId, programId, cardAccountId: cardId,
      receipt: { buffer: png, mime: 'image/png', size: png.length, originalName: 'third.png' },
    })
    expect(third).toMatchObject({ ok: false, status: 409 })
  })

  it('protects the private receipt endpoint by owner and organization manager role', async () => {
    const payment = await db.paymentTransaction.findFirstOrThrow({ where: { applicationId, status: 'PAID' } })
    const { GET } = await import('@/app/api/itekaf/payments/[paymentId]/receipt/route')
    const { getServerSession } = await import('next-auth')
    const mock = getServerSession as unknown as { mockReset: () => void; mockResolvedValue: (v: unknown) => void }
    const context = { params: Promise.resolve({ paymentId: payment.id }) }

    mock.mockReset()
    mock.mockResolvedValue(null)
    expect((await GET(new Request('http://localhost/x'), context)).status).toBe(401)

    mock.mockResolvedValue({ user: { id: otherUserId, role: 'OPERATOR', organizationId: otherOrgId } })
    expect((await GET(new Request('http://localhost/x'), context)).status).toBe(404)

    mock.mockResolvedValue({ user: { id: managerId, role: 'ADMIN', organizationId: orgId } })
    const managerResponse = await GET(new Request('http://localhost/x'), context)
    expect(managerResponse.status).toBe(200)
    expect(managerResponse.headers.get('content-type')).toBe('image/png')
    expect(managerResponse.headers.get('cache-control')).toContain('private, no-store')

    mock.mockResolvedValue({ user: { id: userId, role: 'OPERATOR', organizationId: orgId } })
    const ownerResponse = await GET(new Request('http://localhost/x'), context)
    expect(ownerResponse.status).toBe(200)
    expect((await ownerResponse.arrayBuffer()).byteLength).toBe(png.length)
  })

  it('completes an approved application automatically when Zibal finalizes PAID', async () => {
    const key = randomUUID()
    const org = await db.organization.create({ data: { name: 'زیبال آزمایشی', slug: `zb-${key}` } })
    const user = await db.user.create({ data: { name: 'عضو زیبال', email: `zb-${key}@example.com`, password: '!', organizationId: org.id } })
    try {
      const now = new Date()
      const program = await db.itekafProgram.create({
        data: {
          organizationId: org.id, slug: `zbp-${key}`, title: 'برنامه زیبال',
          startsAt: new Date(now.getTime() + 86_400_000), endsAt: new Date(now.getTime() + 172_800_000),
          registrationOpensAt: now, registrationClosesAt: new Date(now.getTime() + 43_200_000), feeAmountRial: 10_000_000, status: 'OPEN',
        },
      })
      const application = await db.itekafApplication.create({ data: { organizationId: org.id, programId: program.id, userId: user.id, status: 'APPROVED' } })
      const trackId = `zibal-${key}`
      const payment = await db.paymentTransaction.create({
        data: { organizationId: org.id, programId: program.id, applicationId: application.id, userId: user.id, amountRial: 10_000_000, description: 'هزینه اعتکاف', purpose: 'ITEKAF', status: 'PENDING', method: 'ZIBAL', trackId },
      })
      expect(await finalizePaymentTransaction({ trackId, paid: true, refNumber: `ref-${key}`, verifiedAmountRial: 10_000_000 })).toBe('PAID')
      expect((await db.paymentTransaction.findUniqueOrThrow({ where: { id: payment.id } })).method).toBe('ZIBAL')
      expect((await db.itekafApplication.findUniqueOrThrow({ where: { id: application.id } })).status).toBe('COMPLETED')
      expect(await finalizePaymentTransaction({ trackId, paid: true, refNumber: `ref-${key}`, verifiedAmountRial: 10_000_000 })).toBe('ALREADY_PAID')
    } finally {
      await db.organization.deleteMany({ where: { id: org.id } })
      await db.user.deleteMany({ where: { id: user.id } })
    }
  })
})
