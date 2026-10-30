import { NextResponse } from 'next/server'
import type { SessionAreaEnvelope } from '@atlas/auth/session'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/api-helpers'
import { getEnrollmentSettings, isPurchaseClosed } from '@/lib/settings/enrollment-deadline'

// این مسیر هیچ‌وقت نباید کش شود — هر بار باید وضعیت نشست و سهام تازه را برگرداند.
export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const

/**
 * وضعیت لندینگ برای کاربر واردشده (PACK.md §۷). بی فاز منفی: فقط سه فیلد مثبت/خنثی —
 * هیچ دلیل، پیام یا فیلد شخصی دیگری به کلاینت نمی‌رود.
 */
export type LandingShareState = {
  member: boolean
  shareQuantity: number | null
  purchaseOpen: boolean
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
    ? await db.share.findUnique({ where: { personnelId: personnel.id }, select: { quantity: true } })
    : null
  const purchaseOpen = !!personnel && !(user.role === 'PERSONNEL' && isPurchaseClosed(await getEnrollmentSettings()))

  const data: LandingShareState = {
    member: !!personnel,
    shareQuantity: personnel ? share?.quantity ?? 0 : null,
    purchaseOpen,
  }

  return NextResponse.json(
    { signedIn: true, displayName: user.name, data } satisfies SessionAreaEnvelope<LandingShareState>,
    { headers: NO_STORE_HEADERS },
  )
}
