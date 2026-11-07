/**
 * Next.js instrumentation hook — یک‌بار موقع بالا آمدن سرور صدا زده می‌شود (رسمی Next.js، بدون
 * وابستگی تازه). زمان‌بند reconcile دوره‌ای خریدهای Zibal گیرکرده روی PENDING را اینجا راه می‌اندازد
 * (ETB-M13 کارت ۱۱) — دلیل انتخاب این مکانیزم در `lib/shares/zibal-reconcile.ts` (کامنت بالای فایل).
 *
 * `edge` runtime هم همین فایل را صدا می‌زند؛ Prisma/pg روی edge کار نمی‌کند، پس با `NEXT_RUNTIME`
 * فقط نمونهٔ Node.js اجرا می‌شود.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  // اجرای instrumentation در dev با هر hot-reload دوباره صدا زده می‌شود — بدون این نگهبان،
  // هر ذخیرهٔ فایل یک setInterval تازهٔ موازی اضافه می‌کرد.
  const g = globalThis as unknown as { __zibalReconcileTimer?: NodeJS.Timeout }
  if (g.__zibalReconcileTimer) return

  const { runZibalReconcile, RECONCILE_INTERVAL_MS } = await import('./lib/shares/zibal-reconcile')

  const tick = () => {
    runZibalReconcile().catch((e: unknown) => console.error('[zibal-reconcile] run failed:', e))
  }

  // بهبود نسبت به متن کارت: اولین تیک کوتاه بعد از بالا آمدن سرور (نه صبر تا ۵ دقیقهٔ اول) —
  // بعد از هر deploy/restart، ردیف‌های گیرکرده دیرتر از لازم بررسی نمی‌شوند. تأخیر کوتاه (۳۰ ثانیه)
  // فقط برای اینکه اتصال دیتابیس/env کاملاً بالا آمده باشد.
  const initialDelay = setTimeout(tick, 30_000)
  g.__zibalReconcileTimer = setInterval(tick, RECONCILE_INTERVAL_MS)
  // جلوگیری از نگه‌داشتن event loop زنده فقط به‌خاطر این تایمر (مثلاً در تست/اسکریپت یک‌باره)
  initialDelay.unref?.()
  g.__zibalReconcileTimer.unref?.()
}
