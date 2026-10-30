import { NextResponse } from 'next/server'
import type { SessionAreaEnvelope } from '@atlas/auth/session'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/api-helpers'
import { getEnrollmentSettings, isPurchaseClosed } from '@/lib/settings/enrollment-deadline'
import { isCreditModuleEnabled, landingCreditAction, type LandingCreditAction } from '@/lib/credit-module'
import { getCreditSummary } from '@/lib/utils/credit-calc'

// این مسیر هیچ‌وقت نباید کش شود — هر بار باید وضعیت نشست و سهام تازه را برگرداند.
export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const

// همان سه وضعیتی که `app/api/shares/me/route.ts` «باز» حساب می‌کند (REJECTED تا ثبت عودت وجه
// باز می‌ماند — SHAREHOLDER_REGISTER.md §۶).
const OPEN_PURCHASE_STATUSES = ['PENDING', 'AWAITING_APPROVAL', 'REJECTED'] as const

/**
 * وضعیت لندینگ برای کاربر واردشده (PACK.md §۷). بی فاز منفی: فقط فیلدهای مثبت/خنثی —
 * هیچ دلیل، پیام یا فیلد شخصی دیگری به کلاینت نمی‌رود.
 */
export type LandingShareState = {
  member: boolean
  shareQuantity: number | null
  purchaseOpen: boolean
  /** خرید باز (PENDING/AWAITING_APPROVAL/REJECTED) دارد؟ فقط وقتی member=true معنا دارد. */
  purchaseAwaitingApproval: boolean
  /**
   * دکمهٔ سوم هیرو (credit-module-toggle کارت ۰۵). فقط enum — هیچ عدد اعتباری (سقف، بدهی، مانده،
   * اقساط) به کلاینت نمی‌رود. خاموش یا غیرعضو ⇒ `{ enabled: false }` و هیچ پرس‌وجوی اعتباری نمی‌خورد.
   */
  credit: { enabled: false } | { enabled: true; action: LandingCreditAction }
}

/** وضعیت اعتبار عضو (PACK credit-module-toggle §۴). کلید خاموش ⇒ حتی یک پرس‌وجو هم نه. */
async function resolveCredit(personnelId: string | null): Promise<LandingShareState['credit']> {
  if (!personnelId || !(await isCreditModuleEnabled())) return { enabled: false }
  const [latest, open] = await Promise.all([
    db.creditRequest.findFirst({
      where: { personnelId, status: 'APPROVED' },
      orderBy: { approvedAt: 'desc' },
      select: { id: true },
    }),
    db.creditRequest.count({ where: { personnelId, status: { in: ['PENDING', 'FINANCIAL_REVIEW'] } } }),
  ])
  const summary = latest ? await getCreditSummary(personnelId) : null
  return {
    enabled: true,
    action: landingCreditAction({
      latestApprovedExists: !!latest,
      availableCredit: summary?.availableCredit ?? 0,
      hasOpenRequest: open > 0,
    }),
  }
}

/** GET /api/session/landing — جزیره‌ی نشست لندینگ (PACK.md §۷ · کارت ۰۱) */
export async function GET() {
  const user = await requireSession()
  if (!user) {
    return NextResponse.json({ signedIn: false } satisfies SessionAreaEnvelope<LandingShareState>, {
      status: 401,
      headers: NO_STORE_HEADERS,
    })
  }

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
    select: { id: true },
  })
  const share = personnel
    ? await db.share.findUnique({ where: { personnelId: personnel.id }, select: { id: true, quantity: true } })
    : null
  const purchaseOpen = !!personnel && !(user.role === 'PERSONNEL' && isPurchaseClosed(await getEnrollmentSettings()))
  // فقط وجود را می‌پرسیم (select: { id: true }) — نه وضعیت/دلیل/تاریخ خریدها؛ لندینگ هیچ‌کدام را نشان نمی‌دهد.
  const hasOpenPurchase = share
    ? !!(await db.sharePurchase.findFirst({
        where: { shareId: share.id, status: { in: [...OPEN_PURCHASE_STATUSES] } },
        select: { id: true },
      }))
    : false

  const data: LandingShareState = {
    member: !!personnel,
    shareQuantity: personnel ? share?.quantity ?? 0 : null,
    purchaseOpen,
    purchaseAwaitingApproval: !!personnel && hasOpenPurchase,
    credit: await resolveCredit(personnel?.id ?? null),
  }

  return NextResponse.json(
    { signedIn: true, displayName: user.name, data } satisfies SessionAreaEnvelope<LandingShareState>,
    { headers: NO_STORE_HEADERS },
  )
}
