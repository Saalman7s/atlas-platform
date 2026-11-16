// فاز ۲۷ کارت ۲۴ (Q31=الف + Q31-ج) — «پارتی‌های نزدیک انقضا»، همهٔ کالاها.
// کپی از: apps/bazaar/app/api/batches/route.ts (همان chain، همان envelope).
//
// GET /api/batches/near-expiry[?status=NEAR_EXPIRY|EXPIRED&search=&limit=]
//   → { success, data: { warnDays, items: [...] } }
//
// 🔴 `warnDays` از `Organization.expiryWarnDays` می‌آید و هیچ‌جا هاردکد نیست؛ در
// پاسخ هم برمی‌گردد تا صفحه بتواند بنویسد «آستانهٔ هشدار: ۳۰ روز» — متن کارت:
// «the day count visible so a store understands where 30 comes from».
//
// 🔴 `expiresAt = null` هرگز در این فهرست نیست (پارتی بی‌انقضا، مثل «نامعلوم
// (اولیه)» Q34) — نه به‌عنوان «نزدیک انقضا»، نه به‌عنوان «منقضی».
//
// افزودهٔ این کارت نسبت به متن: فیلتر `status=EXPIRED`. پیش‌فرض **دقیقاً** همان
// چیزی است که کارت خواسته (فقط داخل `warnDays`)؛ ولی پارتی منقضی‌شده در صندوق
// بلوکه می‌شود (Q31) و اگر هیچ فهرستی آن را نشان ندهد، فروشنده نمی‌فهمد کدام جعبه
// را باید کنار بگذارد. فیلتر صریح است، نه پیش‌فرض.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'
import { classifyBatch } from '@/lib/tracking/expiry'
import { daysUntilExpiry, expiredWindow, nearExpiryWindow } from '../lib/expiry-days'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const statusFilter = sp.get('status') === 'EXPIRED' ? 'EXPIRED' : 'NEAR_EXPIRY'
  const search = sp.get('search')?.trim() ?? ''
  const limit = Math.min(500, Math.max(1, parseInt(sp.get('limit') ?? '200')))

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { expiryWarnDays: true },
  })
  const warnDays = org?.expiryWarnDays ?? 30
  const now = new Date()

  // پنجرهٔ گشاد از ایندکس؛ فیلتر دقیق پایین‌تر (توضیحش در `lib/expiry-days.ts`).
  const window = statusFilter === 'EXPIRED' ? expiredWindow(now) : nearExpiryWindow(now, warnDays)

  const rows = await db.productBatch.findMany({
    where: {
      organizationId,
      expiresAt: { not: null, ...window },
      ...(search
        ? { product: { name: { contains: search, mode: 'insensitive' as const } } }
        : {}),
    },
    select: {
      id: true,
      batchNo: true,
      kind: true,
      producedAt: true,
      expiresAt: true,
      qty: true,
      isUnknown: true,
      product: { select: { id: true, name: true, unit: true, unitCode: true } },
    },
    orderBy: [{ expiresAt: 'asc' }],
    take: limit + 1,
  })

  const items = rows
    .map((b) => ({
      ...b,
      status: classifyBatch({ expiresAt: b.expiresAt, now, warnDays }),
      daysUntilExpiry: daysUntilExpiry(b.expiresAt, now),
    }))
    .filter((b) => b.status === statusFilter)
    .slice(0, limit)

  return NextResponse.json({
    success: true,
    data: { warnDays, status: statusFilter, items, truncated: rows.length > limit },
  })
}
