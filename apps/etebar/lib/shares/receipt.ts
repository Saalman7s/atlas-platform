/**
 * Receipt data loader for Zibal share-purchase receipts (PACK.md §"Security rule").
 *
 * Pure data module — no JSX, no next/og import.
 * Import this from both the route handler and the og-image generator.
 */
import { db } from '@/lib/db'
import { requireSession, getOrgFilter } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { getTenantName } from '@/lib/organization/tenant-name'
import { formatMembershipNumber } from '@/lib/utils/shares'

export type ReceiptData = {
  /** نام تعاونی — از getTenantName */
  tenantName: string
  /** نام کامل عضو: firstName + ' ' + lastName */
  holderName: string
  /** تعداد سهام خریداری‌شده */
  quantity: number
  /** قیمت هر سهم (ریال) */
  unitPrice: number
  /** کارمزد صدور سهام (ریال) */
  feeAmount: number
  /** مبلغ خالص سهام (بدون کارمزد) — totalAmount ردیف اصلی (ریال) */
  totalAmount: number
  /** جمع کل = totalAmount + کارمزد ردیف :fee (ریال) */
  grandTotal: number
  /** زمان پرداخت موفق */
  paidAt: Date | null
  /** شماره پیگیری زیبال (refNumber) */
  refNumber: string | null
  /** شناسه تراکنش زیبال (trackId) */
  trackId: string | null
  /** شماره کارت ماسک‌شده — فقط اگر زیبال برگردانده، وگرنه null */
  payerCardMask: string | null
  /** وضعیت: PAID یا AWAITING_APPROVAL */
  status: 'PAID' | 'AWAITING_APPROVAL'
  /** شماره عضویت فرمت‌شده (۵ رقم با صفر پیشرو) — null تا تأیید نشده */
  membershipNumber: string | null
}

/**
 * Load receipt data for a share purchase, enforcing both eligibility and authorization.
 *
 * Returns `null` for every failure mode (not found, not authorized, wrong status,
 * wrong payment method, fee row, zero quantity) so the route always answers 404
 * and never confirms whether a purchase id exists.
 */
export async function loadReceiptData(purchaseId: string): Promise<ReceiptData | null> {
  const user = await requireSession()
  if (!user) return null

  const purchase = await db.sharePurchase.findUnique({
    where: { id: purchaseId },
    select: {
      id: true,
      quantity: true,
      unitPrice: true,
      feeAmount: true,
      totalAmount: true,
      status: true,
      paymentMethod: true,
      trackId: true,
      refNumber: true,
      payerCardMask: true,
      paidAt: true,
      share: {
        select: {
          organizationId: true,
          membershipNumber: true,
          personnelId: true,
          purchases: {
            select: {
              trackId: true,
              totalAmount: true,
            },
          },
        },
      },
    },
  })

  if (!purchase) return null

  // --- Eligibility checks ---
  if (purchase.status !== 'PAID' && purchase.status !== 'AWAITING_APPROVAL') return null
  if (purchase.paymentMethod !== 'ZIBAL') return null
  if (purchase.quantity <= 0) return null
  if (purchase.trackId && purchase.trackId.endsWith(':fee')) return null

  const { share } = purchase

  // Load the personnel record separately (Share has no @relation back to Personnel)
  const personnel = await db.personnel.findUnique({
    where: { id: share.personnelId },
    select: {
      firstName: true,
      lastName: true,
      mobile: true,
      email: true,
    },
  })
  if (!personnel) return null

  // --- Authorization ---
  const isAdminRole = (IDENTITY_ADMIN_ROLES as readonly string[]).includes(user.role)
  if (isAdminRole) {
    // Admin: org filter must be null (SUPER_ADMIN sees all) or match
    const orgFilter = getOrgFilter(user)
    if (orgFilter !== null && orgFilter !== share.organizationId) return null
  } else {
    // Regular user: must be the personnel that owns the share
    const isOwner =
      (user.phone && personnel.mobile === user.phone) ||
      (user.email && personnel.email === user.email)
    if (!isOwner) return null
  }

  // --- Data assembly ---
  const tenantName = await getTenantName(share.organizationId)

  // Fee sibling row: trackId === `${purchase.trackId}:fee`
  let feeRowTotal = 0
  if (purchase.trackId) {
    const feeRow = share.purchases.find((p: { trackId: string | null; totalAmount: { toString(): string } }) => p.trackId === `${purchase.trackId}:fee`)
    if (feeRow) {
      feeRowTotal = Number(feeRow.totalAmount)
    }
  }

  const totalAmount = Number(purchase.totalAmount)
  const grandTotal = totalAmount + feeRowTotal

  return {
    tenantName,
    holderName: `${personnel.firstName} ${personnel.lastName}`,
    quantity: purchase.quantity,
    unitPrice: Number(purchase.unitPrice),
    feeAmount: Number(purchase.feeAmount),
    totalAmount,
    grandTotal,
    paidAt: purchase.paidAt,
    refNumber: purchase.refNumber,
    trackId: purchase.trackId,
    payerCardMask: purchase.payerCardMask ?? null,
    status: purchase.status as 'PAID' | 'AWAITING_APPROVAL',
    membershipNumber:
      share.membershipNumber != null ? formatMembershipNumber(share.membershipNumber) : null,
  }
}
