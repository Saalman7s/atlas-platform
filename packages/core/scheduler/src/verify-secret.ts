import { timingSafeEqual } from 'node:crypto'

/**
 * هدر `x-cron-secret` درخواست را با یک secret env مقایسه می‌کند (مقایسه‌ی timing-safe).
 * الگوی مصرف: app/api/cron/route.ts هر اپ این را با env مخصوص خودش صدا می‌زند —
 * هیچ secret مشترکی بین اپ‌ها نیست.
 */
export function verifyCronSecret(request: Request, expectedSecret: string | undefined): boolean {
  if (!expectedSecret) return false

  const provided = request.headers.get('x-cron-secret')
  if (!provided) return false

  const expectedBuf = Buffer.from(expectedSecret)
  const providedBuf = Buffer.from(provided)
  if (expectedBuf.length !== providedBuf.length) return false

  return timingSafeEqual(expectedBuf, providedBuf)
}
