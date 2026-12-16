/**
 * نهایی‌سازی تراکنش پرداخت — تنها نقطه‌ای که یک ردیف `PaymentTransaction` به PAID می‌رسد.
 * مشترک بین callback بازگشت کاربر و reconciler دوره‌ای (الگو: apps/etebar/lib/shares/payment-finalize.ts).
 *
 * ایمنی:
 *  – compare-and-set روی `status`؛ callback تکراری یا هم‌زمان فقط `ALREADY_PAID` می‌بیند.
 *  – مبلغ تاییدشدهٔ درگاه باید با مبلغ سفارش برابر باشد، وگرنه PAID نمی‌شود.
 *  – یکتایی `refNumber` از ثبت یک رسید برای دو تراکنش جلوگیری می‌کند.
 */
import { db, Prisma } from '@/bonyad/lib/db'

type PaymentStatusLike = 'PENDING' | 'PAID' | 'FAILED' | 'AWAITING_REVIEW' | 'REJECTED'

/** وضعیت‌هایی که نتیجهٔ تازهٔ درگاه می‌تواند عوضشان کند. PAID پایانه است. */
const PROCESSABLE: PaymentStatusLike[] = ['PENDING', 'FAILED']

export type FinalizeOutcome =
  | 'PAID'
  | 'ALREADY_PAID'
  | 'FAILED'
  | 'AMOUNT_MISMATCH'
  | 'AMOUNT_UNAVAILABLE'
  | 'REFERENCE_CONFLICT'
  | 'IGNORED'

/** compare-and-set helper: only PENDING/FAILED rows can move to a terminal state. */
async function markFailed(trackId: string, gatewayStatus: number | null): Promise<FinalizeOutcome> {
  const updated = await db.paymentTransaction.updateMany({
    where: { trackId, method: 'ZIBAL', status: { in: PROCESSABLE } },
    data: { status: 'FAILED', gatewayStatus },
  })
  if (updated.count) return 'FAILED'
  const current = await db.paymentTransaction.findUnique({ where: { trackId }, select: { status: true } })
  return current?.status === 'PAID' ? 'ALREADY_PAID' : 'IGNORED'
}

export interface FinalizePaymentInput {
  trackId: string
  /** `true` فقط از verify؛ هرگز از پارامترهای callback. */
  paid: boolean
  refNumber?: string
  cardNumber?: string
  gatewayStatus?: number | null
  /** مبلغ تأییدشدهٔ درگاه به ریال، لازم برای ثبت وضعیت پرداخت‌شده. */
  verifiedAmountRial?: number
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}

export async function finalizePaymentTransaction(input: FinalizePaymentInput): Promise<FinalizeOutcome> {
  const { trackId, paid, refNumber, cardNumber, gatewayStatus } = input

  const current = await db.paymentTransaction.findUnique({
    where: { trackId },
    select: { id: true, status: true, amountRial: true, method: true, applicationId: true },
  })
  if (!current) return 'IGNORED'
  if (current.method !== 'ZIBAL') return 'IGNORED'
  if (current.status === 'PAID') return 'ALREADY_PAID'

  if (!paid) {
    return markFailed(trackId, gatewayStatus ?? null)
  }

  if (input.verifiedAmountRial === undefined || !Number.isSafeInteger(input.verifiedAmountRial)) return 'AMOUNT_UNAVAILABLE'
  if (input.verifiedAmountRial !== current.amountRial) {
    // پول با مبلغ دیگری تایید شد — پرداخت را PAID نکن؛ بررسی دستی لازم است.
    const outcome = await markFailed(trackId, gatewayStatus ?? null)
    if (outcome !== 'FAILED') return outcome
    console.error(
      `[payments] amount mismatch trackId=${trackId}: expected ${current.amountRial}, verified ${input.verifiedAmountRial}`,
    )
    return 'AMOUNT_MISMATCH'
  }

  try {
    const updated = await db.paymentTransaction.updateMany({
      where: { trackId, method: 'ZIBAL', status: { in: PROCESSABLE } },
      data: {
        status: 'PAID',
        refNumber: refNumber ?? null,
        payerCardMask: cardNumber ?? null,
        gatewayStatus: gatewayStatus ?? null,
        paidAt: new Date(),
      },
    })
    if (updated.count > 0) {
      if (current.applicationId) {
        await db.itekafApplication.updateMany({
          where: { id: current.applicationId, status: 'APPROVED' },
          data: { status: 'COMPLETED' },
        })
      }
      return 'PAID'
    }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    console.warn(`[payments] duplicate refNumber for trackId=${trackId}`)
    const after = await db.paymentTransaction.findUnique({ where: { trackId }, select: { status: true } })
    return after?.status === 'PAID' ? 'ALREADY_PAID' : 'REFERENCE_CONFLICT'
  }

  const after = await db.paymentTransaction.findUnique({ where: { trackId }, select: { status: true } })
  return after?.status === 'PAID' ? 'ALREADY_PAID' : 'IGNORED'
}
