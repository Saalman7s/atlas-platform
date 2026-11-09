// Source: apps/etebar/app/api/upload/route.ts:1-20 (`createS3Service` from `@atlas/s3`)
//
// GET only — the whole waybills area has no write surface (پیوست۱ بند۲). This is not under
// `app/api/**` on purpose: card ۷ owns `app/api/waybills/**`, and this handler is a leaf of the
// detail page it serves (`app/dashboard/waybills/**`).
import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { resolveWaybillViewer, waybillScope } from '../../_lib/waybill-access'
import { denied, presignedRedirect } from '../_lib/presign'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await resolveWaybillViewer()
  if ('denied' in result) return denied(result.denied)

  const { id } = await params
  const waybill = await db.waybill.findFirst({
    // Same scope as the page: another carrier's or another city's signature is a ۴۰۴, decided by
    // the query (ت۱، §ت۹) — the object key never leaves the server either way.
    where: waybillScope(result.viewer, id),
    select: { delivery: { select: { signatureKey: true } } },
  })

  const key = waybill?.delivery?.signatureKey
  if (!key) return denied(404)

  return presignedRedirect(key)
}
