// فاز ۲۷ کارت ۲۴ — فهرست پارتی‌های یک کالا (Q34=الف، Q28=الف).
// کپی از: apps/bazaar/app/api/inventory/discrepancies/route.ts (همان chain دسترسی،
// همان envelope `{ success, data }`) — فقط خواندن.
//
// GET /api/batches?productId=…
//   → { success, data: { product, warnDays, items: [...] } }
//
// 🔴 دسترسی: `requireAdmin`. متن کارت فقط برای «سریال‌های ناتمام» صریح است، ولی هر
// سه ردیف منوی انبار (`موجودی انبار`، `دفتر مغایرت`، و همین) `roles: ADMIN` دارند و
// مسیرهای آن‌ها `requireAdmin`اند؛ بازتر گرفتن این یکی یعنی اختراع یک سطح دسترسی
// تازه که کارت تصمیمش را نگرفته. بسته می‌ماند.
//
// 🔴 گیت `featureTracing` روی **خواندن** نیست: Q37=الف می‌گوید خاموش‌کردن کلید فقط
// صفحه‌ها را «پنهان» می‌کند و داده دست‌نخورده می‌ماند. منو ردیف را برمی‌دارد؛ اگر
// مدیری آدرس را مستقیم باز کند، داده‌اش را می‌بیند — پاک‌نشدن داده دقیقاً همین است.
// (نوشتن فرق دارد: `open-tracing` بدون کلید روشن رد می‌شود.)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'
import { classifyBatch } from '@/lib/tracking/expiry'
import { daysUntilExpiry } from './lib/expiry-days'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const productId = req.nextUrl.searchParams.get('productId')?.trim()
  if (!productId) return jsonError('کالا مشخص نشده است', 400)

  const [product, org] = await Promise.all([
    db.product.findFirst({
      where: { id: productId, organizationId },
      select: {
        id: true,
        name: true,
        unit: true,
        unitCode: true,
        stockQty: true,
        tracingMode: true,
      },
    }),
    db.organization.findUnique({
      where: { id: organizationId },
      select: { expiryWarnDays: true, featureTracing: true },
    }),
  ])
  if (!product) return jsonError('کالا یافت نشد', 404)

  const warnDays = org?.expiryWarnDays ?? 30
  const now = new Date()

  const rows = await db.productBatch.findMany({
    where: { organizationId, productId },
    select: {
      id: true,
      batchNo: true,
      kind: true,
      producedAt: true,
      expiresAt: true,
      qty: true,
      isUnknown: true,
      note: true,
      createdAt: true,
      createdById: true,
    },
    // ترتیب FEFO — همان ترتیبی که صندوق مصرف می‌کند (کارت ۰۹ `fefo.ts`): زودترین
    // انقضا اول، پارتی بی‌انقضا («نامعلوم (اولیه)») آخر.
    orderBy: [{ expiresAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
  })

  const items = rows.map((b) => ({
    ...b,
    status: classifyBatch({ expiresAt: b.expiresAt, now, warnDays }),
    daysUntilExpiry: daysUntilExpiry(b.expiresAt, now),
  }))

  return NextResponse.json({
    success: true,
    data: {
      product,
      warnDays,
      featureTracing: org?.featureTracing ?? false,
      items,
    },
  })
}
