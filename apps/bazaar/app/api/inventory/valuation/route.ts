// فاز ۱۷ گام ۵ (سند بند ۵-۴، «تنها نوشتن ماهانه») — اسنپ‌شات ارزش موجودی.
// الگو: apps/bazaar/app/api/inventory/count/route.ts — همان پوشه، همان دروازهٔ دسترسی
// (requireSession → requireAdmin → getOrgFilter/requireOrgId)، همان تقسیم
// GET پیش‌نمایش / POST commit، همان شکل $transaction. خواهرِ ارزش‌گذاریِ آن مسیر شمارش
// است، نه جایگزینش — این مسیر یک *مقدار* را ارزش‌گذاری می‌کند و هرگز StockMove
// نمی‌سازد/ویرایش/حذف نمی‌کند (کارت ۰۵ این فایل، بند «🔴 باید نشمارد»؛ گرپ پذیرش همین
// را اثبات می‌کند).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { endOfTehranDay } from '@/lib/reports/date-range'
import { computeStockValuation, writeValuationSnapshot } from '@/lib/inventory/write-valuation-snapshot'

const basisSchema = z.enum(['OPENING_SEED', 'MONTH_END', 'PERIOD_END'])

// رشتهٔ YYYY-MM-DD همان چیزی که JalaliDatePicker برمی‌گرداند (date-range.ts). یک تاریخ
// تقویمی هرگز نباید از toISOString عبور کند (AGENTS.md) — این‌جا هم برعکسش: رشتهٔ
// تقویمی را با افست ثابت تهران (date-range.ts) به «پایان همان روز تهران» تبدیل می‌کنیم،
// نه با new Date(str) خام که آن را نیمه‌شب UTC می‌خواند و در افست مثبت تهران یک روز
// زودتر می‌افتد — دقیقاً همان تلهٔ مستندشده.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

function parseAsOf(raw: string | null | undefined): Date | null {
  if (!raw || !DATE_ONLY.test(raw)) return null
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return null
  return endOfTehranDay(d)
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const asOf = parseAsOf(sp.get('asOf'))
  if (!asOf) return jsonError('asOf باید به شکل YYYY-MM-DD باشد', 422)

  const basisRaw = sp.get('basis')
  if (basisRaw !== null) {
    const basisParsed = basisSchema.safeParse(basisRaw)
    if (!basisParsed.success) return jsonError('basis نامعتبر است', 422)
  }

  // پیش‌نمایش است — هیچ‌چیز نوشته نمی‌شود، فقط همان تابعی که commit هم از آن
  // استفاده می‌کند روی db معمولی (بدون تراکنش) اجرا می‌شود.
  const valuation = await computeStockValuation(db, organizationId, asOf)

  return NextResponse.json({
    success: true,
    data: {
      asOf: asOf.toISOString(),
      totalValue: valuation.totalValue,
      uncostedProductCount: valuation.uncostedProductCount,
      negativeQtyProductCount: valuation.negativeQtyProductCount,
      lines: valuation.lines,
    },
  })
}

const commitSchema = z.object({
  asOf: z.string().regex(DATE_ONLY, 'asOf باید به شکل YYYY-MM-DD باشد'),
  basis: basisSchema,
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = commitSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const asOf = parseAsOf(parsed.data.asOf)
  if (!asOf) return jsonError('asOf باید به شکل YYYY-MM-DD باشد', 422)
  const basis = parsed.data.basis

  // 🔴 BRIEF ت۶ / ق۷: اسنپ‌شاتی که asOf آن داخل یک دورهٔ بسته‌شده می‌افتد رد می‌شود —
  // این عدد روی عددِ منجمد آن دوره اثر می‌گذارد و بازنویسی‌اش دقیقاً همان خطایی است که
  // ت۶ آن را ممنوع کرده. این چک پیش از باز شدن تراکنش نوشتن است، نه داخلش.
  const closedPeriod = await db.accountingPeriod.findFirst({
    where: { organizationId, status: 'CLOSED', startDate: { lte: asOf }, endDate: { gte: asOf } },
    select: { jalaliYear: true, quarter: true },
  })
  if (closedPeriod) {
    return jsonError(
      `دورهٔ ${closedPeriod.jalaliYear} فصل ${closedPeriod.quarter} بسته شده است؛ اسنپ‌شات این تاریخ قابل ثبت نیست`,
      409,
    )
  }

  try {
    const result = await db.$transaction((tx) =>
      writeValuationSnapshot(tx, { organizationId, asOf, basis, createdById: user.id }),
    )
    return NextResponse.json({ success: true, data: result }, { status: 201 })
  } catch (error: any) {
    // تکرار همان (asOf, basis) — @@unique([organizationId, asOf, basis]). هرگز upsert
    // یا delete-and-recreate، چون آن یعنی رونویسی خاموش عددی که ممکن است یک فصل بسته
    // روی آن بنا شده باشد (کارت این فایل). جایگزینیِ یک اسنپ‌شات دورهٔ باز عمداً این‌جا
    // نیست — از راه DELETE /api/inventory/valuation/[id]، که این کارت نمی‌سازد.
    if (error.code === 'P2002') {
      const existing = await db.inventoryValuationSnapshot.findFirst({
        where: { organizationId, asOf, basis },
        select: { id: true },
      })
      return NextResponse.json(
        {
          success: false,
          error: 'اسنپ‌شات این تاریخ قبلاً ثبت شده است',
          existingId: existing?.id ?? null,
        },
        { status: 409 },
      )
    }
    throw error
  }
}
