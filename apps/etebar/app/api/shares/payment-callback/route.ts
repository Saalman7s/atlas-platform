import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyZibalPayment } from '@/lib/zibal'
import { finalizeSharePurchasePayment } from '@/lib/shares/payment-finalize'

/** `?status=` زیبال روی callback → عدد معتبر یا `null` (پارام غایب/نامعتبر) */
function parseZibalStatus(raw: string | null): number | null {
  if (raw == null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

/**
 * کد عددی callback (`status`) را به‌عنوان `code` روی fail URL اضافه می‌کند.
 * Dialog از `getZibalStatusMessage` خودش پیام می‌سازد — هرگز متن آزاد در URL قرار نمی‌گیرد.
 * کد `null`/`undefined` ⇒ آدرس بدون تغییر (dialog پیام عمومی نشان می‌دهد).
 */
function failUrlWithCode(base: string, statusCode: number | null | undefined): string {
  return statusCode != null ? `${base}&code=${statusCode}` : base
}

/**
 * GET /api/shares/payment-callback
 * زیبال کاربر را به این آدرس با query params برمی‌گرداند — همیشه سمت سرور verify می‌کنیم،
 * هرگز فقط به همین query param اعتماد نمی‌کنیم.
 */
export async function GET(req: NextRequest) {
  const trackId = req.nextUrl.searchParams.get('trackId') ?? req.nextUrl.searchParams.get('Authority')
  const successParam = req.nextUrl.searchParams.get('success')
  // زیبال این کد را روی query param `status` برمی‌گرداند — جدول در lib/zibal.ts (getZibalStatusMessage)
  const statusCode = parseZibalStatus(req.nextUrl.searchParams.get('status'))
  const baseUrl = process.env.NEXTAUTH_URL ?? req.nextUrl.origin
  const failUrl = `${baseUrl}/dashboard/my-shares?payment=failed`
  const successUrl = `${baseUrl}/dashboard/my-shares?payment=success`

  if (!trackId) return NextResponse.redirect(failUrl)

  const purchase = await db.sharePurchase.findUnique({ where: { trackId }, include: { share: true } })
  // ردیف کارمزد (`…:fee`) هرگز مستقیم پردازش نمی‌شود — همیشه همراه ردیف اصلی
  if (!purchase || trackId.endsWith(':fee')) return NextResponse.redirect(failUrl)

  // خرید سهام و کارمزد صدور دو رکورد مجزا هستن ولی با یک پرداخت زیبال تسویه می‌شن
  const feePurchase = await db.sharePurchase.findUnique({ where: { trackId: `${trackId}:fee` } })
  const rowIds = [purchase.id, feePurchase?.id].filter((id): id is string => !!id)

  /**
   * callback تکراری (رفرش مرورگر، دکمهٔ بازگشت، دو درخواست هم‌زمان) نباید وضعیت نهایی را عوض کند:
   * بدون این، خرید REJECTED/REFUNDED با رفرش آدرس callback دوباره AWAITING_APPROVAL می‌شد، و دو
   * callback هم‌زمان سهم را دو بار اضافه می‌کردند. فقط PENDING/CANCELLED (پرداخت دیرهنگامِ خرید
   * منقضی‌شده) و FAILED (تلاش دوباره بعد از خطای verify) قابل پردازش‌اند؛ اعمال زیر قفل همان
   * پرسنل (مشترک با purchase/route.ts) و با compare-and-set وضعیت.
   */
  const PROCESSABLE = ['PENDING', 'CANCELLED', 'FAILED'] as const
  if (purchase.status === 'PAID' || purchase.status === 'AWAITING_APPROVAL') return NextResponse.redirect(successUrl)
  if (!(PROCESSABLE as readonly string[]).includes(purchase.status)) return NextResponse.redirect(failUrl)

  if (successParam != null && Number(successParam) !== 1) {
    await db.sharePurchase.updateMany({
      where: { id: { in: rowIds }, status: 'PENDING' },
      data: { status: 'FAILED', gatewayStatus: statusCode },
    })
    return NextResponse.redirect(failUrlWithCode(failUrl, statusCode))
  }

  const verifyResult = await verifyZibalPayment(trackId)
  if (!verifyResult.ok) {
    // نتیجه نامعلوم (خطای شبکه) — خرید را FAILED نکن؛ ممکن است پول کسر شده باشد و callback بعدی درستش کند
    return NextResponse.redirect(failUrl)
  }
  // `gatewayStatus` فقط کد callback (`status`) را نگه می‌دارد — فضای کد verify (`result`) جداست
  // و با این جدول قابل نگاشت نیست؛ ادغام هر دو در یک ستون پیام اشتباه می‌دهد.
  const gatewayStatus = statusCode

  // نهایی‌سازی مشترک با reconciler دوره‌ای (lib/shares/zibal-reconcile.ts، ETB-M13 کارت ۱۱) —
  // همان قفل advisory + compare-and-set که قبلاً اینجا بود، حالا در lib/shares/payment-finalize.ts.
  const outcome = await finalizeSharePurchasePayment({
    purchase,
    rowIds,
    paid: verifyResult.paid,
    refNumber: verifyResult.refNumber,
    cardNumber: verifyResult.cardNumber,
    gatewayStatus,
  })

  // همان نگاشت قبلی: فقط شاخهٔ 'FAILED' (پرداخت‌نشده) کد را روی URL می‌گذارد؛ رد/نادیده‌گرفتن از
  // مسیر پرداخت‌شده (سقف سهم/تکراری/رقابت) مثل قبل بدون کد بود.
  if (outcome === 'FAILED') return NextResponse.redirect(failUrlWithCode(failUrl, gatewayStatus))
  if (outcome === 'REJECTED_OVER_CAP' || outcome === 'REJECTED_DUPLICATE' || outcome === 'IGNORED') {
    return NextResponse.redirect(failUrl)
  }

  return NextResponse.redirect(successUrl)
}
