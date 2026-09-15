import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { getIdentityStatus, type IdentitySnapshotPersonnel } from '@/lib/identity/status'

const LISTABLE_STATUSES = new Set(['AWAITING_APPROVAL', 'REJECTED'])

/**
 * GET /api/shares/purchases?status=AWAITING_APPROVAL|REJECTED
 * تب‌های «در انتظار تأیید» و «بازگشت وجه» پنل مدیر (SHAREHOLDER_REGISTER.md §۶) — فقط ردیف‌های
 * اصلی خرید سهم (نه ردیف کارمزد) با جزئیات کامل پرسنل برای تصمیم مدیر.
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const status = req.nextUrl.searchParams.get('status') ?? 'AWAITING_APPROVAL'
  if (!LISTABLE_STATUSES.has(status)) return jsonError('وضعیت نامعتبر است', 400)

  const orgFilter = getOrgFilter(user)

  const purchases = await db.sharePurchase.findMany({
    where: {
      status: status as 'AWAITING_APPROVAL' | 'REJECTED',
      quantity: { gt: 0 },
      share: orgFilter ? { organizationId: orgFilter } : undefined,
    },
    include: { share: true },
    orderBy: { createdAt: 'asc' },
  })

  const personnelIds = purchases.map((p) => p.share.personnelId)
  const personnel = await db.personnel.findMany({ where: { id: { in: personnelIds } } })
  const personnelById = new Map(personnel.map((p) => [p.id, p]))

  const items = purchases
    .map((purchase) => {
      const p = personnelById.get(purchase.share.personnelId)
      if (!p) return null
      return {
        id: purchase.id,
        personnelId: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        personnelCode: p.personnelCode,
        nationalCode: p.nationalCode,
        mobile: p.mobile,
        identityStatus: getIdentityStatus(p as IdentitySnapshotPersonnel),
        rosterStatus: p.rosterStatus,
        attendanceStatus: p.attendanceStatus,
        workPlace: p.workPlace,
        idIssuePlace: p.idIssuePlace,
        idBookletNumber: p.idBookletNumber,
        fatherName: p.fatherName,
        idBookletImageUrl: p.idBookletImageUrl,
        nationalCardImageUrl: p.nationalCardImageUrl,
        quantity: purchase.quantity,
        unitPrice: toDecimalString(purchase.unitPrice),
        totalAmount: toDecimalString(purchase.totalAmount),
        refNumber: purchase.refNumber,
        trackId: purchase.trackId,
        rejectReason: purchase.rejectReason,
        refundReference: purchase.refundReference,
        createdAt: purchase.createdAt,
        paidAt: purchase.paidAt,
        reviewedAt: purchase.reviewedAt,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x != null)

  return NextResponse.json({ success: true, data: { items } })
}
