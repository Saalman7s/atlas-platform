// فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲ب) — «تأیید استهلاک دوره»: تأیید مدیر بر برداشتن قید
// استهلاک روی یک دورهٔ **بسته‌ی** `COVERED`. فقط POST — هیچ DELETE: «لغو تأیید»
// وجود ندارد (پاسخ ۰۴)، تأیید فقط با بازگشایی دوره پاک می‌شود (ق۱۲ بند ۴،
// lib/periods/reopen-period.ts، `clearDepreciationApproval`).
//
// الگوی guard/tenant-check از app/api/periods/[id]/reopen/route.ts (کارت ۱۵)، با
// `requireAdmin` به‌جای `requireSuperAdmin` — ق۱۲ بند ۱: «مدیر» یعنی ADMIN/SUPER_ADMIN.
//
// 🔴 همان قفل مشورتی بستن/بازگشایی (`periodCloseLockKey`، period-lock.ts) داخل یک
// `$transaction` — بدون این قفل یک بازگشایی هم‌زمان (که دقیقاً همین دو ستون را NULL
// می‌کند) می‌تواند بین خوانش «CLOSED+COVERED» این‌جا و نوشتن تأیید وسط بیفتد و روی
// دورهٔ تازه‌بازشده تأیید ثبت کند. قفل این پنجرهٔ رقابتی را می‌بندد، نه فقط یک
// updateMany شرطی تنها.
//
// ایدمپوتنت (ق۱۲ بند ۳): اگر از قبل تأیید شده — حتی هم‌زمان با یک POST دیگر —
// تأیید *اول* دست‌نخورده برمی‌گردد، نه خطا و نه بازنویسی.
import { NextRequest, NextResponse } from 'next/server'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { periodCloseLockKey } from '@/lib/periods/period-lock'

interface DepreciationApprovalResult {
  depreciationApprovedAt: Date
  depreciationApprovedById: string
  depreciationApprovedByName: string | null
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params

  // پیش‌بررسی راحتی، بدون قفل — همان الگوی close/route.ts و reopen/route.ts؛ تنها
  // خوانش معتبر همان است که داخل تراکنش، بعد از قفل مشورتی، زیر اجرا می‌شود.
  const existing = await db.accountingPeriod.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دورهٔ مالی یافت نشد', 404)

  try {
    const result = await db.$transaction<DepreciationApprovalResult>(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${periodCloseLockKey(organizationId)}))`

      const period = await tx.accountingPeriod.findFirst({
        where: { id, organizationId },
        include: { depreciationApprovedBy: { select: { name: true } } },
      })
      if (!period) throw new Error('PERIOD_NOT_FOUND')
      if (period.status !== 'CLOSED') throw new Error('PERIOD_NOT_CLOSED')
      if (period.depreciationCoverage !== 'COVERED') throw new Error('DEPRECIATION_NOT_COVERED')

      // ایدمپوتنت — تأیید اول دست‌نخورده می‌ماند، حتی اگر همین الان توسط یک درخواست
      // موازی (که از قفل بالا رد شده و زودتر commit کرده) ثبت شده باشد.
      if (period.depreciationApprovedAt && period.depreciationApprovedById) {
        return {
          depreciationApprovedAt: period.depreciationApprovedAt,
          depreciationApprovedById: period.depreciationApprovedById,
          depreciationApprovedByName: period.depreciationApprovedBy?.name ?? null,
        }
      }

      const now = new Date()
      await tx.accountingPeriod.update({
        where: { id: period.id },
        data: { depreciationApprovedAt: now, depreciationApprovedById: user.id },
      })

      return { depreciationApprovedAt: now, depreciationApprovedById: user.id, depreciationApprovedByName: user.name }
    })

    return NextResponse.json({ success: true, data: result })
  } catch (err) {
    const message = (err as Error).message
    if (message === 'PERIOD_NOT_FOUND') return jsonError('دورهٔ مالی یافت نشد', 404)
    if (message === 'PERIOD_NOT_CLOSED') {
      return jsonError('تأیید استهلاک فقط روی دورهٔ بسته ممکن است — این دوره باز است', 409)
    }
    if (message === 'DEPRECIATION_NOT_COVERED') {
      return jsonError(
        'استهلاک این دوره کامل محاسبه نشده (پوشش COVERED نیست) — تأیید ممکن نیست',
        409,
      )
    }
    throw err
  }
}
