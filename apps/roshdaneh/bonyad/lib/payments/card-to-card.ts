import { randomUUID } from 'node:crypto'
import { db } from '@/bonyad/lib/db'
import { itekafFeeRial } from '@/bonyad/lib/itekaf/pricing'
import { isLevel2Approved } from '@/bonyad/lib/itekaf/eligibility'
import { retire, store } from '@/lib/storage'
import { receiptBinding } from '@/lib/storage/domain'

export type CardPaymentResult =
  | { ok: true; paymentId: string; status: 'AWAITING_REVIEW' }
  | { ok: false; status: number; error: string }

export type CardReviewResult =
  | { ok: true; paymentId: string; status: 'PAID' | 'REJECTED'; applicationStatus: 'COMPLETED' | 'APPROVED' }
  | { ok: false; status: number; error: string }

export interface ReceiptInput {
  buffer: Buffer
  mime: string
  size: number
  originalName: string
}

function isSerializationFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = 'code' in error ? String(error.code) : ''
  if (code === 'P2034' || code === '40001') return true
  const meta = 'meta' in error && error.meta && typeof error.meta === 'object' ? error.meta as { code?: unknown } : null
  if (meta && String(meta.code) === '40001') return true
  const message = 'message' in error ? String(error.message) : ''
  return message.includes('40001') || message.includes('could not serialize access')
}

export function sanitizeReceiptName(value: string): string {
  const name = value.split(/[\\/]/).pop()?.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120)
  return name || 'receipt'
}

export async function submitCardToCardPayment(input: {
  userId: string
  programId: string
  cardAccountId: string
  payerName?: string | null
  cardTransferRef?: string | null
  userNote?: string | null
  receipt: ReceiptInput
}): Promise<CardPaymentResult> {
  const application = await db.itekafApplication.findFirst({
    where: { programId: input.programId, userId: input.userId },
    select: {
      id: true, organizationId: true, status: true,
      program: { select: { title: true, startsAt: true } },
      user: { select: { registrationApplication: { select: { clubs: true, status: true } } } },
    },
  })
  if (!application) return { ok: false, status: 404, error: 'درخواست اعتکاف پیدا نشد.' }
  if (application.status === 'PAYMENT_REVIEW') return { ok: false, status: 409, error: 'فیش شما در حال بررسی است؛ نتیجه را از همین صفحه ببینید.' }
  if (application.status === 'COMPLETED') return { ok: false, status: 409, error: 'هزینهٔ این ثبت‌نام قبلاً پرداخت و تأیید شده است.' }
  if (application.status !== 'APPROVED') return { ok: false, status: 403, error: 'پرداخت پس از پذیرش درخواست اعتکاف در دسترس است.' }
  if (application.program.startsAt <= new Date()) return { ok: false, status: 409, error: 'پس از شروع برنامه امکان پرداخت وجود ندارد.' }
  if (!isLevel2Approved(application.user.registrationApplication)) {
    return { ok: false, status: 403, error: 'احراز هویت سطح ۲ شما تأیید نشده است؛ پرداخت ممکن نیست.' }
  }
  const amountRial = itekafFeeRial(application.user.registrationApplication?.clubs)
  if (amountRial <= 0) return { ok: false, status: 409, error: 'این برنامه هزینهٔ ثبت‌نام ندارد.' }

  const card = await db.cardToCardAccount.findFirst({
    where: { id: input.cardAccountId, organizationId: application.organizationId, isActive: true },
    select: { id: true, cardNumber: true, holderName: true, bankName: true },
  })
  if (!card) return { ok: false, status: 422, error: 'کارت مقصد انتخاب‌شده فعال نیست؛ صفحه را تازه‌سازی کنید.' }

  const paymentId = randomUUID()
  const binding = receiptBinding(paymentId, application.organizationId)
  const stored = await store(binding, { buffer: input.receipt.buffer, mime: input.receipt.mime })
  try {
    await db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "ItekafApplication"
        WHERE id = ${application.id}
          AND "organizationId" = ${application.organizationId}
          AND "userId" = ${input.userId}
          AND status = 'APPROVED'
        FOR UPDATE
      `
      if (!locked.length) throw new Error('ITEKAF_NOT_PAYABLE')
      const existing = await tx.paymentTransaction.findFirst({
        where: { applicationId: application.id, OR: [{ status: 'PAID' }, { status: 'AWAITING_REVIEW' }] },
        select: { status: true },
      })
      if (existing?.status === 'PAID') throw new Error('ITEKAF_ALREADY_PAID')
      if (existing) throw new Error('ITEKAF_RECEIPT_AWAITING')
      await tx.paymentTransaction.create({
        data: {
          id: paymentId,
          organizationId: application.organizationId,
          programId: input.programId,
          applicationId: application.id,
          userId: input.userId,
          amountRial,
          method: 'CARD_TO_CARD',
          status: 'AWAITING_REVIEW',
          purpose: 'ITEKAF',
          description: `هزینهٔ اعتکاف - ${application.program.title}`.slice(0, 250),
          cardAccountId: card.id,
          destinationCardNumber: card.cardNumber,
          destinationCardHolder: card.holderName,
          destinationBankName: card.bankName,
          payerName: input.payerName?.trim().slice(0, 100) || null,
          cardTransferRef: input.cardTransferRef?.trim().slice(0, 80) || null,
          userNote: input.userNote?.trim().slice(0, 500) || null,
          receiptFileId: stored.id,
          receiptMime: stored.mime,
          receiptOriginalName: sanitizeReceiptName(input.receipt.originalName),
          receiptSize: stored.size,
          receiptUploadedAt: new Date(),
        },
        select: { id: true },
      })
      await tx.itekafApplication.update({
        where: { id: application.id, status: 'APPROVED' },
        data: { status: 'PAYMENT_REVIEW' },
      })
    }, { isolationLevel: 'Serializable' })
    return { ok: true, paymentId, status: 'AWAITING_REVIEW' }
  } catch (error) {
    await retire(stored.id, binding)
    if (error instanceof Error) {
      if (error.message === 'ITEKAF_NOT_PAYABLE') return { ok: false, status: 409, error: 'درخواست در وضعیت قابل پرداخت نیست؛ صفحه را تازه‌سازی کنید.' }
      if (error.message === 'ITEKAF_ALREADY_PAID') return { ok: false, status: 409, error: 'هزینهٔ این ثبت‌نام قبلاً پرداخت شده است.' }
      if (error.message === 'ITEKAF_RECEIPT_AWAITING') return { ok: false, status: 409, error: 'فیش قبلی در انتظار بررسی است.' }
    }
    if (isSerializationFailure(error)) {
      return { ok: false, status: 409, error: 'هم‌زمان درخواست دیگری ثبت شد؛ دوباره تلاش کنید.' }
    }
    if (error instanceof Error && error.name === 'StorageUnavailable') throw error
    throw error
  }
}

export type ReviewAction = 'APPROVE' | 'REJECT'

export async function reviewCardToCardPayment(input: {
  organizationId: string
  reviewerId: string
  paymentId: string
  action: ReviewAction
  note?: string | null
}): Promise<CardReviewResult> {
  const note = input.note?.trim().slice(0, 500) || null
  if (input.action === 'REJECT' && (!note || note.length < 2)) {
    return { ok: false, status: 422, error: 'دلیل رد فیش را بنویسید تا برای کاربر نمایش داده شود.' }
  }
  try {
    const result = await db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "PaymentTransaction"
        WHERE id = ${input.paymentId}
          AND "organizationId" = ${input.organizationId}
          AND method = 'CARD_TO_CARD'
          AND status = 'AWAITING_REVIEW'
        FOR UPDATE
      `
      if (!locked.length) {
        const current = await tx.paymentTransaction.findFirst({
          where: { id: input.paymentId, organizationId: input.organizationId, method: 'CARD_TO_CARD' },
          select: { id: true, status: true },
        })
        if (!current) throw new Error('PAYMENT_NOT_FOUND')
        throw new Error('PAYMENT_ALREADY_REVIEWED')
      }
      const payment = await tx.paymentTransaction.findUniqueOrThrow({
        where: { id: input.paymentId },
        select: { id: true, applicationId: true, userId: true, amountRial: true, description: true, purpose: true, programId: true },
      })
      const application = payment.applicationId
        ? await tx.itekafApplication.findFirst({
            where: { id: payment.applicationId, organizationId: input.organizationId },
            select: { id: true, status: true },
          })
        : null
      if (!application || application.status !== 'PAYMENT_REVIEW') throw new Error('APPLICATION_STATE_CONFLICT')

      const approved = input.action === 'APPROVE'
      const update = await tx.paymentTransaction.updateMany({
        where: { id: payment.id, organizationId: input.organizationId, method: 'CARD_TO_CARD', status: 'AWAITING_REVIEW' },
        data: {
          status: approved ? 'PAID' : 'REJECTED',
          paidAt: approved ? new Date() : null,
          reviewedById: input.reviewerId,
          reviewedAt: new Date(),
          reviewNote: note,
        },
      })
      if (!update.count) throw new Error('PAYMENT_ALREADY_REVIEWED')
      const applicationStatus: 'COMPLETED' | 'APPROVED' = approved ? 'COMPLETED' : 'APPROVED'
      await tx.itekafApplication.updateMany({
        where: { id: application.id, organizationId: input.organizationId, status: 'PAYMENT_REVIEW' },
        data: { status: applicationStatus },
      })
      return { paymentStatus: approved ? 'PAID' as const : 'REJECTED' as const, applicationStatus }
    }, { isolationLevel: 'Serializable' })
    return { ok: true, paymentId: input.paymentId, status: result.paymentStatus, applicationStatus: result.applicationStatus }
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'PAYMENT_NOT_FOUND') return { ok: false, status: 404, error: 'تراکنش در مجموعهٔ جاری پیدا نشد.' }
      if (error.message === 'PAYMENT_ALREADY_REVIEWED') return { ok: false, status: 409, error: 'این واریزی قبلاً بررسی شده است؛ فهرست را تازه‌سازی کنید.' }
      if (error.message === 'APPLICATION_STATE_CONFLICT') return { ok: false, status: 409, error: 'وضعیت درخواست با این واریزی هم‌خوان نیست؛ صفحه را تازه‌سازی کنید.' }
    }
    if (isSerializationFailure(error)) {
      return { ok: false, status: 409, error: 'هم‌زمان درخواست دیگری بررسی شد؛ فهرست را تازه‌سازی کنید.' }
    }
    throw error
  }
}
