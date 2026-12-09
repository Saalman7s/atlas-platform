/**
 * Next.js instrumentation hook — یک‌بار موقع بالا آمدن سرور صدا زده می‌شود (رسمی Next.js، بدون
 * وابستگی تازه). زمان‌بند application پرداخت‌های PENDING گیرکرده را اینجا راه می‌اندازد
 * (الگو: apps/etebar/instrumentation.ts).
 *
 * `edge` runtime هم همین فایل را صدا می‌زند؛ Prisma/pg روی edge کار نمی‌کند، پس با `NEXT_RUNTIME`
 * فقط نمونهٔ Node.js اجرا می‌شود.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  console.log('[payments] instrumentation registered')

  // در dev هر hot-reload دوباره صدا زده می‌شود — بدون این نگهبان، هر ذخیرهٔ فایل یک تایمر موازی می‌ساخت.
  const g = globalThis as unknown as { __paymentReconcileTimer?: NodeJS.Timeout }
  if (g.__paymentReconcileTimer) return

  const { runPaymentReconcile, RECONCILE_INTERVAL_MS } = await import('./bonyad/lib/payments/reconcile')

  const tick = () => {
    runPaymentReconcile().catch((error: unknown) => console.error('[payments-reconcile] run failed:', error))
  }

  // اولین تیک ۳۰ ثانیه بعد از بالا آمدن سرور (اتصال دیتابیس/env کامل بالا آمده باشد).
  const initialDelay = setTimeout(tick, 30_000)
  g.__paymentReconcileTimer = setInterval(tick, RECONCILE_INTERVAL_MS)
  initialDelay.unref?.()
  g.__paymentReconcileTimer.unref?.()
}
