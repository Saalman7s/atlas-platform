// Source: apps/etebar/app/api/suppliers/route.ts:24-50 (the `where`-build shape only).
//
// 🔴 SECURITY CRITICAL: this is a PUBLIC route (no session, no login).
//    The `select` below is an exhaustive allow-list. Every field in this file has been
//    reviewed. Personal/financial fields (کرایه، فرستنده/گیرنده/امضا/عکس بار) are never
//    fetched here. Never use `include` without an explicit nested `select` in this file.
//
// Carrier resolution: the demo runs with a single carrier; we query the first active one
// rather than reading a host header, because there is no host→carrier mapping yet (§ت۱).
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/barname-client'
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ number: string }> },
) {
  const { number } = await params

  // Single-carrier fallback (§ت۱) — no host-based mapping yet in this demo.
  const carrier = await db.carrier.findFirst({
    where: { isActive: true },
    select: { id: true },
  })
  if (!carrier) {
    return NextResponse.json({ error: 'سرویس در دسترس نیست' }, { status: 503 })
  }

  // Carrier-scoped (§ت۱) — even a public endpoint must not leak another carrier's data.
  const where = scoped<Prisma.WaybillWhereInput>(carrier.id, { number })

  const waybill = await db.waybill.findFirst({
    where,
    // ✅ EXPLICIT ALLOW-LIST — the only fields this endpoint ever sends.
    // Do NOT omit this `select`. One missing line is a data leak.
    select: {
      number: true,
      status: true,
      issuedAt: true,
      pieces: true,
      originBranch: { select: { city: { select: { name: true } } } },
      destBranch: { select: { city: { select: { name: true } } } },
      delivery: { select: { deliveredAt: true } },
    },
  })

  // Unknown number: same shape, same timing for every miss — no hint about carrier or city.
  if (!waybill) {
    return NextResponse.json(
      { error: 'بارنامه‌ای با این شماره پیدا نشد' },
      { status: 404 },
    )
  }

  return NextResponse.json({
    number: waybill.number,
    status: waybill.status,
    issuedAt: waybill.issuedAt.toISOString(),
    pieces: waybill.pieces,
    originCity: waybill.originBranch.city.name,
    destCity: waybill.destBranch.city.name,
    deliveredAt: waybill.delivery?.deliveredAt?.toISOString() ?? null,
  })
}
