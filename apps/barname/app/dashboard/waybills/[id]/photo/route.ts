// Source: ../signature/route.ts (same pattern, same guard)
//
// Beyond the card: the detail page's «تحویل‌گیرنده و امضا» tab also carries `Delivery.cargoPhotoKey`
// and the «کسری و مفقودی» tab carries `Discrepancy.photoKeys[]` — all object keys, exactly like the
// signature (schema lines ۱۸۵، ۲۰۵). Without a resolver they could only be rendered as a count, so
// this is the signature route generalised to the other two columns rather than a second mechanism:
// no key is accepted from the client, only `kind` + a record id that must belong to this waybill.
import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { resolveWaybillViewer, waybillScope } from '../../_lib/waybill-access'
import { denied, presignedRedirect } from '../_lib/presign'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await resolveWaybillViewer()
  if ('denied' in result) return denied(result.denied)

  const { id } = await params
  const kind = req.nextUrl.searchParams.get('kind') ?? 'cargo'

  const waybill = await db.waybill.findFirst({
    where: waybillScope(result.viewer, id),
    select: { id: true, delivery: { select: { cargoPhotoKey: true } } },
  })
  if (!waybill) return denied(404)

  if (kind === 'cargo') {
    const key = waybill.delivery?.cargoPhotoKey
    return key ? presignedRedirect(key) : denied(404)
  }

  if (kind === 'discrepancy') {
    const discrepancyId = req.nextUrl.searchParams.get('discrepancyId') ?? ''
    const index = Number(req.nextUrl.searchParams.get('index') ?? '0')
    if (!discrepancyId || !Number.isInteger(index) || index < 0) return denied(404)

    // `waybillId` is part of the `where`, so a discrepancy id belonging to another waybill — even
    // one inside the same carrier — cannot be read through this waybill's path.
    const discrepancy = await db.discrepancy.findFirst({
      where: { id: discrepancyId, waybillId: waybill.id, carrierId: result.viewer.carrierId },
      select: { photoKeys: true },
    })
    const key = discrepancy?.photoKeys[index]
    return key ? presignedRedirect(key) : denied(404)
  }

  return denied(404)
}
