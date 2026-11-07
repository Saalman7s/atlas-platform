import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { loadReceiptData } from '@/lib/shares/receipt'
import { renderReceiptPng } from '@/lib/shares/receipt-image'
import { getCachedReceiptPng, setCachedReceiptPng } from '@/lib/shares/receipt-cache'

// not edge — `@atlas/og`'s font loader uses `node:fs`.
export const runtime = 'nodejs'

/**
 * GET /api/shares/purchases/[id]/receipt — «فیش پرداختی» تصویری تراکنش خرید سهم (PACK.md).
 *
 * مجوز و واجدشرایط‌بودن هر دو در `loadReceiptData` بررسی می‌شود؛ هر شکست با ۴۰۴ پاسخ
 * داده می‌شود تا وجود/عدم‌وجود شناسهٔ خرید هم فاش نشود (PACK §"Security rule").
 *
 * Cache strategy (ETB-M15-02):
 * - PAID (final state): PNG stored in MinIO on first render; subsequent requests
 *   are served from cache without re-rendering. Cache-Control is immutable for the
 *   browser too — the MinIO key embeds the template version so a layout change
 *   produces a new key automatically.
 * - AWAITING_APPROVAL: content changes on coop approval (status flip + membershipNumber
 *   assigned), so never cached — always rendered fresh.
 *
 * Auth check always happens first (inside `loadReceiptData`), before the cache is
 * consulted. An attacker who guesses a purchase id still gets 404 if they have no
 * valid session or don't own / admin-access the purchase.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Auth + eligibility check — returns null for every failure (see receipt.ts)
  const data = await loadReceiptData(id)
  if (!data) return new Response(null, { status: 404 })

  const filename = data.refNumber ?? data.trackId ?? id
  const isFinal = data.status === 'PAID'

  if (isFinal) {
    // Try cache first — fail-open: any storage error falls through to render
    const cached = await getCachedReceiptPng(id)
    if (cached) {
      return new Response(new Uint8Array(cached), {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Content-Disposition': `attachment; filename="receipt-${filename}.png"`,
          // Immutable: the MinIO key already includes the template version, so
          // this URL's content never changes for a given purchase+template pair.
          'Cache-Control': 'private, max-age=31536000, immutable',
          'X-Receipt-Cache': 'HIT',
        },
      })
    }
  }

  // Render from scratch
  const buf = await renderReceiptPng(data, join(process.cwd(), 'public'))

  if (isFinal) {
    // Store in MinIO for future requests — errors are swallowed inside setCachedReceiptPng
    void setCachedReceiptPng(id, buf)
  }

  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="receipt-${filename}.png"`,
      'Cache-Control': isFinal
        ? 'private, max-age=31536000, immutable'  // safe: template version in MinIO key
        : 'private, no-store',                    // AWAITING_APPROVAL: content still mutable
      'X-Receipt-Cache': isFinal ? 'MISS' : 'SKIP',
    },
  })
}
