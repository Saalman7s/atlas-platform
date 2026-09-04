// Source: apps/bazaar/app/api/products/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { releaseSponsorSplit } from '@/lib/sponsor/apply-split'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const invoice = await db.invoice.findFirst({
    where: { id, organizationId },
    include: {
      items: true,
      // فاز ۵: برگشتی‌های قبلی برای محاسبهٔ موجودی قابل‌برگشت و سهم‌های باقیمانده
      salesReturns: { include: { items: true } },
      // فاز ۱۲: صفحهٔ چاپ فیش به روش‌های پرداخت نیاز دارد
      payments: true,
      // «اصلاح/ادامه خرید» کد ملی و شرکت پشتیبان را از این‌جا برمی‌گرداند — Invoice
      // ستون nationalId ندارد و تنها مرجعش همین رابطه است (۱۴۰۵/۰۶/۱۲)
      beneficiary: { select: { nationalId: true, sponsorCompanyId: true, fullName: true } },
    },
  })
  if (!invoice) return jsonError('فاکتور یافت نشد', 404)

  return NextResponse.json({ success: true, data: invoice })
}

// تبدیل پیش‌فاکتور (DRAFT) به فاکتور (CONFIRMED) — تنها انتقال مجاز این متد
export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.invoice.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('فاکتور یافت نشد', 404)

  if (existing.status !== 'DRAFT') {
    return jsonError('فقط پیش‌فاکتور را می‌توان به فاکتور تبدیل کرد', 409)
  }

  // ⚠️ پیش‌نویس‌های ذخیرهٔ خودکار (بیمهٔ قطعی برق، app/api/invoices/autosave/route.ts)
  // عمداً شمارهٔ غیرعددی `AUTO-<tabId>` دارند تا تولیدکنندهٔ شمارهٔ فاکتور آن‌ها را
  // نبیند. مسیر عادی («ادامهٔ خرید» در POS) همیشه یک فاکتور تازه با شمارهٔ واقعی
  // می‌سازد و این ردیف را حذف می‌کند — ولی دکمهٔ «پرداخت» همین صفحه می‌تواند مستقیم
  // همین ردیف AUTO- را تأیید کند. بدون این چک، آن فاکتور برای همیشه با شمارهٔ
  // AUTO-... در فهرست می‌ماند، نه یک شمارهٔ ترتیبی واقعی.
  const needsRealNumber = !/^[0-9]+$/.test(existing.number)

  const MAX_ATTEMPTS = 5
  let lastConflict: unknown = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      // فاز ۱۰ بند ۳: تبدیل پیش‌فاکتور به فاکتور همان لحظه‌ای است که فروش واقعاً موجودی
      // را کم می‌کند — تا این‌جا پیش‌فاکتور هنوز حرکتی نساخته بود.
      const invoice = await db.$transaction(async (tx) => {
        let number = existing.number
        if (needsRealNumber) {
          // همان الگوی POST /api/invoices — قفل مشورتی + MAX(عددی)+۱، تا شمارهٔ واقعی
          // زیر بار هم‌زمان هم یکتا و پیوسته بماند.
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId}))`
          const rows = await tx.$queryRaw<{ max: bigint | null }[]>`
            SELECT MAX(CAST("number" AS BIGINT)) AS max
            FROM "Invoice"
            WHERE "organizationId" = ${organizationId}
              AND "number" ~ '^[0-9]+$'
          `
          number = String(Number(rows[0]?.max ?? 0) + 1)
        }

        const updated = await tx.invoice.update({
          where: { id },
          data: { status: 'CONFIRMED', confirmedAt: new Date(), number },
          include: { items: true },
        })

        for (const item of updated.items) {
          await applyStockMove(tx, {
            organizationId,
            productId: item.productId,
            type: 'SALE',
            qty: -item.qty,
            invoiceId: updated.id,
            createdById: user.id,
          })
        }

        return updated
      })

      return NextResponse.json({ success: true, data: invoice })
    } catch (error: any) {
      if (needsRealNumber && error.code === 'P2002') {
        lastConflict = error
        continue
      }
      throw error
    }
  }

  console.error('[invoices] تبدیل پیش‌نویس به شمارهٔ یکتا پس از %d تلاش ناموفق بود', MAX_ATTEMPTS, lastConflict)
  return jsonError('تبدیل به فاکتور به‌دلیل تراکم هم‌زمان ناموفق بود، دوباره تلاش کنید', 409)
}

// حذف = لغو نرم (status=CANCELLED)، هرگز hard delete — مطابق قاعدهٔ فاز ۱
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.invoice.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('فاکتور یافت نشد', 404)

  if (existing.status === 'CANCELLED') {
    return jsonError('این فاکتور قبلاً لغو شده است', 409)
  }

  // اگر این فاکتور از سقف شرکت پشتیبان مصرف کرده بود (فقط CONFIRMED می‌تواند)، سهمش باید
  // به سقف برگردد (بند ب-۳) — زیر همان قفل هم‌زمانی، داخل همان تراکنش لغو
  const invoice = await db.$transaction(async (tx) => {
    if (existing.status === 'CONFIRMED' && existing.beneficiaryId && existing.exhibitionId) {
      const beneficiary = await tx.sponsorBeneficiary.findUnique({ where: { id: existing.beneficiaryId } })
      if (beneficiary) {
        await releaseSponsorSplit(tx, {
          organizationId,
          exhibitionId: existing.exhibitionId,
          nationalId: beneficiary.nationalId,
          beneficiaryId: existing.beneficiaryId,
          eligibleAmount: existing.eligibleAmount,
        })
      }
    }

    const updated = await tx.invoice.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { items: true },
    })

    // فاز ۱۰ بند ۳: ابطال فاکتور حرکت معکوس می‌سازد، حرکت SALE قبلی حذف نمی‌شود — فقط
    // اگر واقعاً CONFIRMED بود موجودی کم شده بود؛ ابطال یک DRAFT چیزی برای برگرداندن ندارد.
    if (existing.status === 'CONFIRMED') {
      for (const item of updated.items) {
        await applyStockMove(tx, {
          organizationId,
          productId: item.productId,
          type: 'SALE',
          qty: item.qty,
          invoiceId: updated.id,
          note: 'ابطال فاکتور — حرکت معکوس',
          createdById: user.id,
        })
      }
    }

    return updated
  })

  return NextResponse.json({ success: true, data: invoice })
}
