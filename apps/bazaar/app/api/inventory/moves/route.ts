// فاز ۱۰ بند ۶ (docs/bazaar/features/inventory.md): کاردکس هر کالا — تاریخچهٔ حرکت با
// ماندهٔ پس از هر حرکت. StockMove هیچ @relation‌ای به User/Invoice/SalesReturn/ImportBatch
// ندارد (عمداً — نگاه کن به تعریف مدل در schema.prisma)، پس نام کاربر با یک کوئری جدا
// join می‌شود، و سند مبدأ فقط به‌صورت نوع + شناسه نمایش داده می‌شود، نه لینک واقعی.
//
// فاز ۲۷ کارت ۱۸: `batchId` هم همین الگو را می‌گیرد — بدون @relation، فقط لینک سبک.
// 🔴 مانده (`balanceAfter`) همیشه روی **کل تاریخچهٔ کالا** حساب می‌شود، نه فقط حرکت‌های
// همان پارتی — فیلتر اختیاری `?batchId=` فقط خروجی را بعد از محاسبهٔ مانده کوتاه می‌کند،
// وگرنه مانده‌های نمایش‌دادهٔ یک پارتی با واقعیت کل کالا جور درنمی‌آمد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const productId = sp.get('productId')
  if (!productId) return jsonError('productId الزامی است', 400)
  const batchIdFilter = sp.get('batchId')

  const product = await db.product.findFirst({
    where: { id: productId, organizationId },
    select: { id: true, name: true, sku: true, unit: true, unitCode: true, stockQty: true },
  })
  if (!product) return jsonError('کالا یافت نشد', 404)

  // ماندهٔ هر حرکت به کل تاریخچه وابسته است، پس همه را صعودی می‌خوانیم و مانده را
  // انباشته حساب می‌کنیم؛ نمایش نهایی نزولی (جدیدترین بالا) است.
  const moves = await db.stockMove.findMany({
    where: { productId: product.id },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })

  const createdByIds = [...new Set(moves.map((m) => m.createdById))]
  const creators = createdByIds.length
    ? await db.user.findMany({ where: { id: { in: createdByIds } }, select: { id: true, name: true } })
    : []
  const creatorNameById = new Map(creators.map((c) => [c.id, c.name]))

  // کارت ۱۸: برچسب پارتی — همان الگوی نام سازنده بالا، یک کوئری جدا روی شناسه‌های یکتا.
  const batchIds = [...new Set(moves.map((m) => m.batchId).filter((id): id is string => id !== null))]
  const batches = batchIds.length
    ? await db.productBatch.findMany({ where: { id: { in: batchIds } }, select: { id: true, batchNo: true } })
    : []
  const batchLabelById = new Map(batches.map((b) => [b.id, b.batchNo]))

  let balance = 0
  const withBalance = moves.map((m) => {
    balance += m.qty
    return {
      id: m.id,
      type: m.type,
      qty: m.qty,
      unitCost: m.unitCost,
      balanceAfter: balance,
      invoiceId: m.invoiceId,
      salesReturnId: m.salesReturnId,
      importBatchId: m.importBatchId,
      batchId: m.batchId,
      batchLabel: m.batchId ? (batchLabelById.get(m.batchId) ?? null) : null,
      note: m.note,
      createdById: m.createdById,
      createdByName: creatorNameById.get(m.createdById) ?? null,
      createdAt: m.createdAt,
    }
  })

  withBalance.reverse()

  // فیلتر اختیاری *بعد* از محاسبهٔ مانده (کامنت بالای فایل) — مانده همیشه روی کل
  // تاریخچهٔ کالا می‌ماند، فقط فهرست نمایش‌دادهٔ خروجی کوتاه می‌شود.
  const filteredMoves = batchIdFilter ? withBalance.filter((m) => m.batchId === batchIdFilter) : withBalance

  return NextResponse.json({
    success: true,
    data: { product, moves: filteredMoves },
  })
}
