/**
 * Reconcile دوره‌ای خریدهای Zibal که روی `PENDING` گیر کرده‌اند (ETB-M13 کارت ۱۱، سعید ۱۴۰۵/۰۸/۱۳):
 * عضو «محمدرضا ایزدپناه» روی یک خرید PENDING گیر کرد و مدیر تعاونی در لیست تأیید پیدایش نکرد؛
 * inquiry زیبال برای trackId 4888905426 برگرداند status=-1 — هرگز پرداخت نشده. ۵ ردیف مشابه در production.
 *
 * مکانیزم زمان‌بندی: `apps/etebar/instrumentation.ts` (هوک رسمی Next.js، بدون وابستگی/سرویس تازه) —
 * قبل از این کارت هیچ periodic-job‌ای در etebar نبود: نه BullMQ worker (فقط ai-print-api/kalapix-api/
 * kalapix-worker از packages/core/jobs استفاده می‌کنند، نه etebar؛ etebar هیچ‌جا ioredis/bullmq
 * ندارد)، نه instrumentation.ts، نه cron route. افزودن BullMQ/redis برای این یک job طبق متن کارت
 * («no new dependency or new container without stopping and reporting») توجیه نداشت.
 *
 * ایمنی re-entrant: قفل درون‌فرایندی (`reconcileRunning`) — production یک container می‌چرخاند
 * و scheduler یک `setInterval` در همان process است. `pg_try_advisory_lock` سطح session بود و
 * روی یک pool از connections کار نمی‌کرد: unlock ممکن بود روی connection متفاوتی اجرا شود،
 * lock را آزاد نکند، و بعد از آن هر تیک که به connection دیگری می‌رسید locked=false می‌دید
 * و reconciler سکوت می‌کرد (ETB-M13 کارت ۱۱b). قفل per-purchase درون تراکنش
 * (payment-finalize.ts) درست است و دست‌نخورده باقی ماند.
 */
import { db } from '@/lib/db'
import { inquiryZibalPayment, verifyZibalPayment } from '@/lib/zibal'
import { finalizeSharePurchasePayment, type SharePurchaseWithShare } from './payment-finalize'
import { classifyInquiryStatus } from './zibal-reconcile-policy'

/** فاصلهٔ اجرای تیک — سعید: «هر ۵ دقیقه اجرا بشه... ۳۰ دقیقه زیاد است». */
export const RECONCILE_INTERVAL_MS = 5 * 60 * 1000
/** حداقل سن ردیف PENDING قبل از اولین inquiry — رسیدن تازهٔ کاربر به درگاه را رقابت نکند. */
export const RECONCILE_MIN_AGE_MS = 5 * 60 * 1000
/**
 * مهلت نشست پرداخت زیبال. مستندات زیبال/کد پروژه مقدار دقیق را مشخص نکرد (جست‌وجوی وب هم به
 * صفحهٔ رسمی زیبال نرسید) — طبق خود کارت، fallback ۳۰ دقیقه از `createdAt`. بعد از این مهلت،
 * status=-1 یعنی دیگر هرگز تکمیل نمی‌شود، نه «هنوز در انتظار».
 */
export const ZIBAL_SESSION_LIFETIME_MS = 30 * 60 * 1000

/**
 * قفل re-entrant درون‌فرایندی — از اجرای هم‌زمان دو تیک در همان process جلوگیری می‌کند.
 * هر تیکی که `reconcileRunning === true` ببیند بی‌خطر رد می‌شود.
 */
let reconcileRunning = false

function log(message: string) {
  console.log(`[zibal-reconcile] ${message}`)
}

async function findFeeRowId(trackId: string): Promise<string | undefined> {
  const fee = await db.sharePurchase.findUnique({ where: { trackId: `${trackId}:fee` }, select: { id: true } })
  return fee?.id
}

/** یک خریدار + ردیف کارمزدش را بر اساس نتیجهٔ inquiry/verify نهایی می‌کند. هیچ خطایی بیرون نمی‌دهد. */
async function reconcileOne(
  purchase: SharePurchaseWithShare,
  now: number,
): Promise<'paid' | 'failed' | 'wait' | 'error'> {
  if (!purchase.trackId) return 'wait' // نباید برسد (query روی trackId not-null فیلتر شده) — صرفاً ایمنی تایپ

  const inquiry = await inquiryZibalPayment(purchase.trackId)
  if (!inquiry.ok) {
    // خطای شبکه/HTTP/JSON خودمان — هرگز FAILED نکن، تیک بعدی دوباره تلاش می‌کند.
    log(`inquiry error for trackId=${purchase.trackId}: ${JSON.stringify(inquiry.raw)}`)
    return 'error'
  }

  const ageMs = now - purchase.createdAt.getTime()
  const action = classifyInquiryStatus(inquiry.status, ageMs, ZIBAL_SESSION_LIFETIME_MS)

  if (action === 'WAIT') return 'wait'

  const rowIds = [purchase.id, await findFeeRowId(purchase.trackId)].filter((id): id is string => !!id)

  if (action === 'MARK_FAILED') {
    await finalizeSharePurchasePayment({ purchase, rowIds, paid: false, gatewayStatus: inquiry.status ?? null })
    return 'failed'
  }
  if (action === 'EXPIRE') {
    // از مهلت نشست گذشته و هنوز -1 — دیگر امیدی نیست؛ gatewayStatus=-1 طبق متن کارت.
    await finalizeSharePurchasePayment({ purchase, rowIds, paid: false, gatewayStatus: -1 })
    return 'failed'
  }

  // action === 'VERIFY_AND_FINALIZE' — «همان نهایی‌سازی callback: verify، سپس AWAITING_APPROVAL/PAID»
  const verifyResult = await verifyZibalPayment(purchase.trackId)
  if (!verifyResult.ok) {
    // verify هم‌مثل inquiry می‌تواند با خطای شبکه مواجه شود — خرید را FAILED نکن، تیک بعدی دوباره تلاش می‌کند.
    log(`verify error for trackId=${purchase.trackId} after inquiry status=${inquiry.status}`)
    return 'error'
  }
  const outcome = await finalizeSharePurchasePayment({
    purchase,
    rowIds,
    paid: verifyResult.paid,
    refNumber: verifyResult.refNumber,
    cardNumber: verifyResult.cardNumber,
    gatewayStatus: inquiry.status ?? null,
  })
  return outcome === 'PAID' || outcome === 'AWAITING_APPROVAL' || outcome === 'ALREADY_APPLIED' ? 'paid' : 'failed'
}

/**
 * یک تیک reconcile. چندبار هم‌زمان صدا زدن ایمن است — تیکی که هنوز در حال اجراست (قفل
 * `reconcileRunning`) باعث می‌شود فراخوانی جدید فوراً و بی‌خطر برگردد.
 */
export async function runZibalReconcile(): Promise<void> {
  if (reconcileRunning) return
  reconcileRunning = true

  try {
    const cutoff = new Date(Date.now() - RECONCILE_MIN_AGE_MS)
    const candidates = await db.sharePurchase.findMany({
      where: {
        status: 'PENDING',
        paymentMethod: 'ZIBAL',
        trackId: { not: null },
        NOT: { trackId: { endsWith: ':fee' } },
        createdAt: { lt: cutoff },
      },
      include: { share: true },
    })

    let paid = 0
    let failed = 0
    let stillPending = 0
    const now = Date.now()

    for (const purchase of candidates) {
      const result = await reconcileOne(purchase, now)
      if (result === 'paid') paid++
      else if (result === 'failed') failed++
      else stillPending++ // 'wait' و 'error' هر دو یعنی «همین‌طور رها کن، تیک بعدی دوباره چک کند»
    }

    if (paid > 0 || failed > 0) {
      log(`checked ${candidates.length}, paid ${paid}, failed ${failed}, still-pending ${stillPending}`)
    }
  } finally {
    reconcileRunning = false
  }
}
