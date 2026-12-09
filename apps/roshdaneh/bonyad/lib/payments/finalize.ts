/**
 * نهایی‌سازی تراکنش پرداخت — تنها نقطه‌ای که یک ردیف `PaymentTransaction` به PAID می‌رسد.
 * مشترک بین callback بازگشت کاربر و reconciler دوره‌ای (الگو: apps/etebar/lib/shares/payment-finalize.ts).
 *
 * ایمنی:
 *  – compare-and-set روی `status`؛ callback تکراری یا هم‌زمان فقط `ALREADY_PAID` می‌بیند.
 *  – مبلغ تاییدشدهٔ درگاه باید با مبلغ سفارش برابر باشد، وگرنه PAID نمی‌شود.
 *  – code خطای یکتایی `refNumber` (callback دوباره برای همان پرداخت) نتیجه را خراب نمی‌کند.
 */
import { db, Prisma } from '@/bonyad/lib/db'

type PaymentStatusLike = 'PENDING' | 'PAID' | 'FAILED'

/** وضعیت‌هایی که نتیجهٔ تازهٔ درگاه می‌تواند عوضشان کند. PAID پایانه است. */
const PROCESSABLE: PaymentStatusLike[] = ['PENDING', 'FAILED']

export type FinalizeOutcome =
  | 'PAID'
  | 'ALREADY_PAID'
  | 'FAILED'
  | 'AMOUNT_MISMATCH'
  | 'IGNORED'

/** compare-and-set helper: only PENDING/FAILED rows can move to a terminal state. */
async function markFailed(trackId: string, gatewayStatus: number | null): Promise<void> {
  await db.paymentTransaction.updateMany({
    where: { trackId, status: { in: PROCESSABLE } },
    data: { status: 'FAILED', gatewayStatus },
  })
}

export interface FinalizePaymentInput {
  trackId: string
  /** `true` فقط از verify؛ هرگز از پارامترهای callback. */
  paid: boolean
  refNumber?: string
  cardNumber?: string
  gatewayStatus?: number | null
  /** مبلغ تاییدشدهٔ درگاه (ریال)؛ اگر بیاید و برابر نباشد، پرداخت پذیرفته نمی‌شود. */
  verifiedAmountRial?: number
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}

export async function finalizePaymentTransaction(input: FinalizePaymentInput): Promise<FinalizeOutcome> {
  const { trackId, paid, refNumber, cardNumber, gatewayStatus } = input

  const current = await db.paymentTransaction.findUnique({
    where: { trackId },
    select: { id: true, status: true, amountRial: true },
  })
  if (!current) return 'IGNORED'
  if (current.status === 'PAID') return 'ALREADY_PAID'

  if (!paid) {
    await markFailed(trackId, gatewayStatus ?? null)
    return 'FAILED'
  }

  if (input.verifiedAmountRial != null && input.verifiedAmountRial !== current.amountRial) {
    // پول با مبلغ دیگری تایید شد — پرداخت را PAID نکن؛ بررسی دستی لازم است.
    await markFailed(trackId, gatewayStatus ?? null)
    console.error(
      `[payments] amount mismatch trackId=${trackId}: expected ${current.amountRial}, verified ${input.verifiedAmountRial}`,
    )
    return 'AMOUNT_MISMATCH'
  }

  try {
    const updated = await db.paymentTransaction.updateMany({
      where: { trackId, status: { in: PROCESSABLE } },
      data: {
        status: 'PAID',
        refNumber: refNumber ?? null,
        payerCardMask: cardNumber ?? null,
        gatewayStatus: gatewayStatus ?? null,
        paidAt: new Date(),
      },
    })
    if (updated.count > 0) return 'PAID'
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    // همان refNumber قبلاً روی ردیف دیگری ثبت شده — تایید دوبارهٔ callback است.
    console.warn(`[payments] duplicate refNumber for trackId=${trackId}`)
    return 'ALREADY_PAID'
  }

  const after = await db.paymentTransaction.findUnique({ where: { trackId }, select: { status: true } })
  return after?.status === 'PAID' ? 'ALREADY_PAID' : 'IGNORED'
}
