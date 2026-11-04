import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { loadReceiptData } from '@/lib/shares/receipt'
import { renderReceiptPng } from '@/lib/shares/receipt-image'

// not edge — `@atlas/og`'s font loader uses `node:fs`.
export const runtime = 'nodejs'

/**
 * GET /api/shares/purchases/[id]/receipt — «فیش پرداختی» تصویری تراکنش خرید سهم (PACK.md).
 * مجوز و واجدشرایط‌بودن هر دو در `loadReceiptData` بررسی می‌شود؛ هر شکست با ۴۰۴ پاسخ
 * داده می‌شود تا وجود/عدم‌وجود شناسهٔ خرید هم فاش نشود (PACK §"Security rule").
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const data = await loadReceiptData(id)
  if (!data) return new Response(null, { status: 404 })

  const buf = await renderReceiptPng(data, join(process.cwd(), 'public'))
  const filename = data.refNumber ?? data.trackId ?? id

  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="receipt-${filename}.png"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
