// فاز ۱۰ بند ۶ (docs/bazaar/features/inventory.md): کاردکس هر کالا — تاریخچهٔ حرکت با
// ماندهٔ پس از هر حرکت. StockMove هیچ @relation‌ای به User/Invoice/SalesReturn/ImportBatch
// ندارد (عمداً — نگاه کن به تعریف مدل در schema.prisma)، پس نام کاربر با یک کوئری جدا
// join می‌شود، و سند مبدأ فقط به‌صورت نوع + شناسه نمایش داده می‌شود، نه لینک واقعی.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '../../products/_helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = getOrgFilter(user)
  if (user.role !== 'SUPER_ADMIN' && !organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const productId = sp.get('productId')
  if (!productId) return jsonError('productId الزامی است', 400)

  const product = await db.product.findFirst({
    where: { id: productId, ...(organizationId ? { organizationId } : {}) },
    select: { id: true, name: true, sku: true, unit: true, stockQty: true },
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
      note: m.note,
      createdById: m.createdById,
      createdByName: creatorNameById.get(m.createdById) ?? null,
      createdAt: m.createdAt,
    }
  })

  withBalance.reverse()

  return NextResponse.json({
    success: true,
    data: { product, moves: withBalance },
  })
}
