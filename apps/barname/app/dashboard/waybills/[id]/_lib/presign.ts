// Source: packages/core/s3/src/upload-helpers.ts (`presignedGetUrl`, card 31, BRB-M3) for URL
// construction. `NextResponse` stays here on purpose: `@atlas/s3` has no dependency on `next`
// (package.json: only `minio`), and adding one would tie a server-side package to a framework.
//
// The stored columns (`Delivery.signatureKey`, `Delivery.cargoPhotoKey`,
// `Discrepancy.photoKeys[]`) hold an **object key**, not a URL (schema line ۱۸۵), so nothing here
// may ever reach an `src` directly: the browser asks our own path, we check the row belongs to a
// waybill this viewer may see, and only then redirect to a short-lived presigned URL.
import { NextResponse } from 'next/server'
import { presignedGetUrl } from '@atlas/s3'
import { BUCKET } from '@/lib/server/upload'

/** Short on purpose: the URL ends up in the browser's image cache and in the Referer of nothing. */
const EXPIRY_SECONDS = 300

export function denied(status: 401 | 403 | 404): NextResponse {
  const body = { 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND' }[status]
  return NextResponse.json({ error: body }, { status })
}

export async function presignedRedirect(key: string): Promise<NextResponse> {
  const url = await presignedGetUrl({ bucket: BUCKET, key, expirySeconds: EXPIRY_SECONDS })
  const response = NextResponse.redirect(url, 302)
  // The redirect target expires; caching the ۳۰۲ would hand a stale, already-dead URL to the
  // next page view.
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
