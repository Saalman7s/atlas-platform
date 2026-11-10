// Source: apps/etebar/app/api/suppliers/route.ts:1-50 (zod body validation + `where` building +
// `Promise.all([findMany, count])` pagination shape). Dropped `@/lib/api-helpers`,
// `getOrgFilter`, `isCreditLocked` — none exist in this app; errors are plain
// `NextResponse.json({ error }, { status })` and tenant scoping goes through
// `@/lib/server/tenant`'s `scoped()`/`getCarrierId()` (card 6, ت۱) instead.
//
// POST is the number-allocating path (DECISIONS.md §ت۸-ت۱۰) — see the transaction below for why
// its ordering is load-bearing. GET is a general-purpose scoped list: this card owns the only
// path under `app/api/waybills/**`, and card 8 (`app/dashboard/waybills/**`, same wave, no api
// path of its own) has nothing else to call for its server-side DataGrid.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { currentUser } from '@atlas/auth'
import type { Role, WaybillStatus } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { can } from '@/lib/server/rbac'
import { claimClientUuid, nextWaybillNumber } from '@/lib/server/numbering'
import { logActivity } from '@/lib/server/activity-log'
import { sendSms } from '@/lib/server/sms'
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date'
import { waybillFormSchema } from '@/app/dashboard/issue/_components/waybill-schema'

// Whitelist = the form schema (destBranchId, sender/receiver, cargo, pieces, amount,
// freightMode) + `clientUuid`. `.strict()` rejects any other key — including `originBranchId` —
// with a 400 instead of silently dropping it (🔴 §ت۹: "متصدی فقط شهر خودش" is a server-side-only
// boundary, never trust-but-verify on a client-supplied branch).
const createWaybillSchema = waybillFormSchema
  .extend({ clientUuid: z.string().uuid('clientUuid نامعتبر است') })
  .strict()

function monthKeyOf(date: Date): string {
  // Never slice an ISO-8601 UTC string to get year-month — Tehran's +03:30 offset moves the end
  // of a Jalali day into the wrong Gregorian-sliced month, and card 10's monthly report groups
  // on this field. Jalali year/month come from `@atlas/persian-date` instead, below.
  const year = getJalaliYear(date)
  const month = getJalaliMonth(date)
  return `${year}-${String(month).padStart(2, '0')}`
}

/** `sessionUser.role` is typed `AtlasRole` by `@atlas/auth`; the runtime value is always one of
 * this app's four roles. Cast once here, never compare `=== 'ISSUER'` directly (TS2367). */
function roleOf(sessionUser: { role: unknown }): Role {
  return sessionUser.role as unknown as Role
}

const WAYBILL_STATUSES: readonly WaybillStatus[] = [
  'REGISTERED',
  'IN_TRANSIT',
  'AWAITING_DISTRIBUTION',
  'DELIVERED',
  'SHORTAGE',
  'LOST',
  'CLOSED',
]

function parseStatus(value: string | null): WaybillStatus | undefined {
  return WAYBILL_STATUSES.find((s) => s === value)
}

export async function GET(req: NextRequest) {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })

  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })
  const role = roleOf(sessionUser)

  const me = await db.user.findUnique({ where: { id: sessionUser.id }, select: { branchId: true } })

  const searchParams = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10) || 20))
  const search = searchParams.get('search')?.trim()
  const status = parseStatus(searchParams.get('status'))

  if (!can(role, 'waybill:view-other-cities') && !me?.branchId) {
    // No own branch resolved and not entitled to see other cities — empty result, not an error
    // and not an unscoped query.
    return NextResponse.json({
      success: true,
      data: { items: [], pagination: { page, limit, total: 0, totalPages: 0 } },
    })
  }

  const where = scoped(carrierId, {
    // §ت۹: ISSUER/CITY_AGENT never see other cities' waybills, even by guessing a filter param.
    ...(can(role, 'waybill:view-other-cities') ? {} : { originBranchId: me!.branchId as string }),
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { number: { contains: search, mode: 'insensitive' as const } },
            { senderName: { contains: search, mode: 'insensitive' as const } },
            { receiverName: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  })

  const [items, total] = await Promise.all([
    db.waybill.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        originBranch: { select: { name: true, city: { select: { name: true } } } },
        destBranch: { select: { name: true, city: { select: { name: true } } } },
      },
    }),
    db.waybill.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })

  const role = roleOf(sessionUser)
  if (role !== 'ISSUER') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })

  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })

  const body = await req.json().catch(() => null)
  if (body === null) return NextResponse.json({ error: 'بدنه‌ی درخواست نامعتبر است' }, { status: 400 })

  const parsed = createWaybillSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 400 })
  }
  const input = parsed.data

  // 🔴 originBranchId comes from the session, server-side, never from the request body.
  const me = await db.user.findUnique({ where: { id: sessionUser.id }, select: { branchId: true } })
  if (!me?.branchId) {
    return NextResponse.json({ error: 'کاربر به شعبه‌ای متصل نیست' }, { status: 400 })
  }
  const originBranchId = me.branchId

  if (input.destBranchId === originBranchId) {
    return NextResponse.json({ error: 'شعبه‌ی مقصد نمی‌تواند همان شعبه‌ی مبدأ باشد' }, { status: 400 })
  }
  const destBranch = await db.branch.findFirst({ where: { id: input.destBranchId, carrierId } })
  if (!destBranch) return NextResponse.json({ error: 'شعبه‌ی مقصد نامعتبر است' }, { status: 400 })

  const issuedAt = new Date()

  // card 19: read offline replay headers (sent by card 16's service worker)
  const isOffline = req.headers.get('x-barname-offline') === '1'
  const queuedAt = req.headers.get('x-barname-queued-at') ?? undefined

  const result = await db.$transaction(async (tx) => {
    // Offline-queue replay safety (card 16): a replayed POST with the same `clientUuid` must
    // never mint a second number — if a waybill with this `clientUuid` already exists, hand it
    // back unchanged and allocate nothing.
    const existing = await claimClientUuid(tx, input.clientUuid)
    if (existing) return { waybill: existing, isNew: false }

    const originBranch = await tx.branch.findUnique({
      where: { id: originBranchId },
      select: { id: true, numberPrefix: true },
    })
    if (!originBranch) throw new Error('ORIGIN_BRANCH_NOT_FOUND')

    const number = await nextWaybillNumber(tx, originBranch)

    const waybill = await tx.waybill.create({
      data: {
        carrierId,
        number,
        clientUuid: input.clientUuid,
        originBranchId,
        destBranchId: input.destBranchId,
        senderName: input.senderName,
        senderPhone: input.senderPhone,
        receiverName: input.receiverName,
        receiverPhone: input.receiverPhone,
        cargoDescription: input.cargoDescription,
        pieces: input.pieces,
        amount: input.amount,
        freightMode: input.freightMode,
        issuedByUserId: sessionUser.id,
        issuedAt,
        monthKey: monthKeyOf(issuedAt),
      },
    })

    await logActivity(tx, {
      userId: sessionUser.id,
      userEmail: sessionUser.phone ?? sessionUser.email ?? '',
      action: 'WAYBILL_ISSUED',
      entity: 'Waybill',
      entityId: waybill.id,
      description: `بارنامه ${waybill.number} صادر شد`,
      carrierId,
      offline: isOffline,
      queuedAt,
    })

    return { waybill, isNew: true }
  })

  if (result.isNew) {
    // ت۱۰: هیچ پیامک واقعی فرستاده نمی‌شود (`@atlas/sms` در devMode) — فقط یک ردیف
    // `SmsMessage` نوشته می‌شود که صندوق ساختگی کارت ۱۲ آن را نشان می‌دهد.
    await sendSms({
      carrierId,
      to: input.senderPhone,
      template: 'waybill_issued',
      body: `بارنامه شما با شماره ${result.waybill.number} ثبت شد.`,
      waybillId: result.waybill.id,
    })

    // Card 22, bug 2: the receiver never got a message at all — only the sender did. Same
    // devMode/`SmsMessage`-row behaviour as above, one more row per waybill, sent only on first
    // creation (never on a `clientUuid` replay — `result.isNew` guards both).
    const trackBaseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3017'
    await sendSms({
      carrierId,
      to: input.receiverPhone,
      template: 'waybill_issued_receiver',
      body: `بارنامه‌ای با شماره ${result.waybill.number} برای شما ارسال شد. پیگیری: ${trackBaseUrl}/track/${result.waybill.number}`,
      waybillId: result.waybill.id,
    })
  }

  return NextResponse.json({ success: true, data: result.waybill }, { status: result.isNew ? 201 : 200 })
}
