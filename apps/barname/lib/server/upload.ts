// Source: packages/core/s3/src/upload-helpers.ts (card 31, BRB-M3). The actual put logic (data-URL
// decoding, `File` → buffer, `safeExt`/`randomSuffix`) lives in `@atlas/s3` now — this file keeps
// only barname's own bucket name and the two app-facing signatures, so nothing that imports
// `@/lib/server/upload` has to change.
import { putDataUrlObject, putFileObject } from '@atlas/s3'

/** Bucket name for all barname objects (signatures + photos). Exported so card 8's
 * `waybills/[id]/_lib/presign.ts` can reference the same constant without mirroring the literal. */
export const BUCKET = 'barname'

/**
 * Decodes card 4's `SignaturePad` PNG data URL and stores it under `signatures/`.
 */
export async function putSignature(dataUrl: string, waybillId: string): Promise<string> {
  return putDataUrlObject({ bucket: BUCKET, prefix: 'signatures/', dataUrl, baseName: waybillId })
}

/**
 * Stores a cargo/discrepancy photo (`multipart/form-data` `File`) under `photos/`. Reused by
 * card 9's discrepancy flow — the key, not a URL, is what every photo field in the schema stores.
 */
export async function putPhoto(file: File, waybillId: string): Promise<string> {
  return putFileObject({ bucket: BUCKET, prefix: 'photos/', file, baseName: waybillId })
}
