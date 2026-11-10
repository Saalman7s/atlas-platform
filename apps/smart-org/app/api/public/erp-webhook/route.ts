// POST /api/public/erp-webhook — receives ERPNext webhook events and writes
// Notification rows via lib/pm/notify.ts (SMO-M42 card 9).
//
// Auth: HMAC-SHA256 over the raw request body, compared to
// X-Frappe-Webhook-Signature (base64). `/api/public/**` bypasses the
// session-cookie gate in proxy.ts (the only guard here is HMAC).
//
// Design notes (card 9):
//  - Body is read with req.text() — req.json() would re-parse and break the
//    signature (ERPNext signs the exact bytes it sends).
//  - No Content-Type header arrives from Frappe (python-requests default) so
//    we never check it; JSON.parse is called manually on the text.
//  - Signature verified with crypto.timingSafeEqual (constant-time).
//  - Multiple ErpSiteLink rows are tried in order; first match wins
//    (supporting future multi-site setups without a site-identity header).
//  - Internal errors after a valid signature always return 200 {"ok":true} —
//    Frappe has no retry queue and fills its Webhook Error Log on non-2xx.
//  - No secrets logged or returned.
import 'server-only'
import { createHmac, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { decryptTenantToken } from '@/lib/ai/crypto'
import { handleErpEvent } from '@/lib/pm/notify'

export const dynamic = 'force-dynamic'

function verifySignature(raw: string, secret: string, header: string | null): boolean {
  if (!header) return false
  const expected = createHmac('sha256', secret).update(raw, 'utf8').digest('base64')
  try {
    const a = Buffer.from(expected, 'utf8')
    const b = Buffer.from(header, 'utf8')
    // Lengths must match for timingSafeEqual; if they differ the signature
    // is definitely wrong — no need for constant-time comparison.
    if (a.length !== b.length) return false
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  const sigHeader = req.headers.get('x-frappe-webhook-signature')
  const raw = await req.text()

  // Fetch all site links — typically one; we try each secret.
  const siteLinks = await db.erpSiteLink.findMany({ select: { webhookSecretEnc: true } })
  if (siteLinks.length === 0) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let verified = false
  for (const link of siteLinks) {
    let secret: string
    try {
      secret = decryptTenantToken(link.webhookSecretEnc)
    } catch {
      continue
    }
    if (verifySignature(raw, secret, sigHeader)) {
      verified = true
      break
    }
  }

  if (!verified) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Parse body — Frappe sends pretty-printed JSON, no content-type.
  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(raw)
  } catch {
    // Malformed body after a valid HMAC is odd but not our fault; log and OK.
    console.error('[erp-webhook] body parse failed after valid HMAC')
    return NextResponse.json({ ok: true })
  }

  // handleErpEvent is fire-and-forget relative to the response — Frappe's
  // 5-second timeout requires us to respond quickly. We await here but catch
  // all errors so a notification failure never causes a Frappe retry.
  try {
    await handleErpEvent(payload)
  } catch (err) {
    console.error('[erp-webhook] handleErpEvent error:', err instanceof Error ? err.message : err)
  }

  return NextResponse.json({ ok: true })
}
