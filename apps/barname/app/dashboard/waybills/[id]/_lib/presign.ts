// Source: apps/etebar/app/api/upload/route.ts:1-20 (`createS3Service` from `@atlas/s3`)
//
// The stored columns (`Delivery.signatureKey`, `Delivery.cargoPhotoKey`,
// `Discrepancy.photoKeys[]`) hold an **object key**, not a URL (schema line ۱۸۵), so nothing here
// may ever reach an `src` directly: the browser asks our own path, we check the row belongs to a
// waybill this viewer may see, and only then redirect to a short-lived presigned URL.
import { NextResponse } from 'next/server'
import { createS3Service } from '@atlas/s3'

/**
 * Mirrors `apps/barname/lib/server/upload.ts:8`, which writes every object of this app into this
 * bucket but does not export the constant (card ۶'s path — card ۸ does not edit it).
 */
const BUCKET = 'barname'

/** Short on purpose: the URL ends up in the browser's image cache and in the Referer of nothing. */
const EXPIRY_SECONDS = 300

export function denied(status: 401 | 403 | 404): NextResponse {
  const body = { 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND' }[status]
  return NextResponse.json({ error: body }, { status })
}

export async function presignedRedirect(key: string): Promise<NextResponse> {
  const s3 = createS3Service()
  const url = await s3.getPresignedUrl({
    bucket: BUCKET,
    fileName: key,
    expirySeconds: EXPIRY_SECONDS,
  })
  const response = NextResponse.redirect(url, 302)
  // The redirect target expires; caching the ۳۰۲ would hand a stale, already-dead URL to the
  // next page view.
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
