// فاز ۱۷ گام ۵ — بازگشایی دورهٔ بسته (POST) و پیش‌نمایش بازگشایی برای دیالوگ کارت ۱۰ (GET).
//
// ق۱۵ (۰۴، ۱۴۰۵/۰۷/۲۵): «نقش سوپرادمین کفایت است» — پس دروازهٔ دسترسی این مسیر
// `requireSuperAdmin` (`@/lib/api-helpers`) است، بالاترین سطح نقش، نه همان دروازهٔ
// مدیر معمولی که بقیهٔ گام ۵ همچنان دارد (ق۱۳ دست‌نخورده). منطق کامل در
// lib/periods/reopen-period.ts؛ این‌جا فقط session/
// نقش/ورودی و نگاشت خطا به کد HTTP — الگوی همان catch بلاک
// app/api/periods/[id]/close/route.ts (کارت ۰۶) و app/api/purchase-invoices/[id]/confirm/route.ts.
//
// ⚠️ `existing` پیش از فراخوانی `reopenPeriod` بدون قفل خوانده می‌شود — فقط برای یک
// ۴۰۴/۴۰۹ سریع، همان الگوی close/route.ts. تنها خوانش **معتبر** گیت (بلوکر/هشدار)
// همان است که داخل تراکنش، بعد از قفل مشورتی، در reopen-period.ts اجرا می‌شود؛ این‌جا
// فقط یک پیش‌بررسیِ راحتی است، نه مرجع.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { jsonError, requireOrgId, requireSession, requireSuperAdmin } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import {
  computeReopenGate,
  getPeriodReopenHistory,
  PeriodNotFoundError,
  reopenPeriod,
  ReopenBlockedError,
  ReopenWarningsNotAcknowledgedError,
} from '@/lib/periods/reopen-period'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params

  try {
    const gate = await computeReopenGate(db, { organizationId, periodId: id, actorRole: 'SUPER_ADMIN' })
    const history = await getPeriodReopenHistory(db, id)
    return NextResponse.json({
      success: true,
      data: { blockers: gate.blockers, warnings: gate.warnings, history },
    })
  } catch (err) {
    if (err instanceof PeriodNotFoundError) return jsonError('دورهٔ مالی یافت نشد', 404)
    throw err
  }
}

const reopenBodySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'دلیل بازگشایی باید حداقل ۱۰ نویسه باشد — شرط ۲ ۰۴ («بکاپ الزامی») بدون «چرا» بی‌ارزش است'),
  acknowledgedWarnings: z.array(z.string()).default([]),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params

  let rawBody: unknown
  const text = await req.text()
  try {
    rawBody = text.trim().length > 0 ? JSON.parse(text) : {}
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }
  const parsed = reopenBodySchema.safeParse(rawBody)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const existing = await db.accountingPeriod.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دورهٔ مالی یافت نشد', 404)
  if (existing.status !== 'CLOSED') {
    return jsonError('این دوره بسته نیست؛ بازگشایی فقط برای دورهٔ بسته معنا دارد', 409)
  }

  try {
    const { period, backupId } = await reopenPeriod(db, {
      periodId: id,
      organizationId,
      actorId: user.id,
      actorRole: 'SUPER_ADMIN',
      reason: parsed.data.reason,
      acknowledgedWarnings: parsed.data.acknowledgedWarnings,
    })

    return NextResponse.json({ success: true, data: { period, backupId } })
  } catch (err) {
    if (err instanceof ReopenBlockedError) {
      return NextResponse.json(
        { success: false, error: 'بازگشایی رد شد — پیش‌شرط‌ها برآورده نیست', blockers: err.blockers },
        { status: 409 },
      )
    }
    if (err instanceof ReopenWarningsNotAcknowledgedError) {
      return NextResponse.json(
        {
          success: false,
          error: 'اخطارهای بازگشایی باید دقیقاً همان‌هایی که الان نشان داده می‌شود تایید شود',
          warnings: err.warnings,
        },
        { status: 409 },
      )
    }
    if (err instanceof PeriodNotFoundError) return jsonError('دورهٔ مالی یافت نشد', 404)
    const message = (err as Error).message
    if (message === 'REOPEN_RACE_LOST') {
      return jsonError('این دوره هم‌زمان توسط عملیات دیگری تغییر کرد؛ دوباره تلاش کنید', 409)
    }
    throw err
  }
}
