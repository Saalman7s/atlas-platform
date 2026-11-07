/**
 * MinIO-backed cache for final-state «فیش پرداختی» PNGs (ETB-M15-02).
 *
 * Only PAID (final) purchases are cached; AWAITING_APPROVAL purchases are
 * always rendered fresh because their content can change when the coop admin
 * approves the membership (status flips, membershipNumber is set).
 *
 * Cache key: `receipts/<purchaseId>-<RECEIPT_TEMPLATE_VERSION>.png`
 * Bumping RECEIPT_TEMPLATE_VERSION in receipt-image.tsx automatically
 * invalidates all previously cached receipts for every purchase — old objects
 * in MinIO become orphans and can be cleaned up with a lifecycle rule.
 *
 * Both operations are fail-open: any storage error on read returns `null`
 * (caller renders fresh), any error on write is logged and swallowed (the
 * freshly-rendered PNG is returned to the client regardless).
 */
import { Readable } from 'node:stream'
import { createS3Service } from '@atlas/s3'
import { RECEIPT_TEMPLATE_VERSION } from './receipt-image'

/** Bucket for cached receipt PNGs. Must exist or be auto-created by ensureBucket. */
const RECEIPT_CACHE_BUCKET = 'etebar-receipts'

function cacheKey(purchaseId: string): string {
  return `receipts/${purchaseId}-${RECEIPT_TEMPLATE_VERSION}.png`
}

function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    stream.on('data', (chunk: Buffer | string) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    stream.on('end', () => resolve(Buffer.concat(chunks)))
    stream.on('error', reject)
  })
}

/**
 * Try to retrieve a cached receipt PNG from MinIO.
 * Returns `null` on any error (cache miss or storage failure) so the caller
 * can fall back to rendering.
 */
export async function getCachedReceiptPng(purchaseId: string): Promise<Buffer | null> {
  try {
    const s3 = createS3Service()
    const stream = await s3.download(RECEIPT_CACHE_BUCKET, cacheKey(purchaseId))
    return await streamToBuffer(stream)
  } catch {
    // NotFound (cache miss) or any storage error — treat as miss
    return null
  }
}

/**
 * Store a rendered receipt PNG in MinIO for future cache hits.
 * Errors are logged and swallowed — the caller already has the PNG and can
 * return it to the client. This is intentionally fire-and-forget-compatible
 * (the caller may `void setCachedReceiptPng(...)` after responding).
 */
export async function setCachedReceiptPng(purchaseId: string, png: Buffer): Promise<void> {
  try {
    const s3 = createS3Service()
    await s3.upload({
      bucket: RECEIPT_CACHE_BUCKET,
      fileName: cacheKey(purchaseId),
      file: png,
      contentType: 'image/png',
      metadata: {
        'purchase-id': purchaseId,
        'template-version': RECEIPT_TEMPLATE_VERSION,
      },
    })
  } catch (err) {
    // Storage unavailable or config missing — log but do not bubble up.
    // The receipt was already rendered and will be returned to the client.
    console.error('[receipt-cache] write failed for', purchaseId, err)
  }
}
