// فاز ۲۱ — جدول مرجع استهلاکات مادهٔ ۱۴۹ ق.م.م (فقط‌خواندنی، سراسری).
// کپی از: apps/bazaar/app/api/asset-groups/route.ts (همان gate: requireAdmin + requireOrgId)
//
// ق۱۱ ۱: این جدول سراسری است و organizationId ندارد. هیچ POST/PATCH/DELETE وجود ندارد.
// GET فقط آخرین tableVersion را برمی‌گرداند (بند must کارت ۲۹).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  void req
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // آخرین نسخهٔ جدول — در حال حاضر فقط «1394-04-31» وجود دارد
  const latest = await db.taxDepreciationRate.findFirst({
    select: { tableVersion: true },
    orderBy: { tableVersion: 'desc' },
  })

  if (!latest) {
    return NextResponse.json({ success: true, data: { items: [] } })
  }

  const items = await db.taxDepreciationRate.findMany({
    where: { tableVersion: latest.tableVersion },
    select: {
      id: true,
      tableVersion: true,
      groupNo: true,
      groupTitle: true,
      rowNo: true,
      assetTitle: true,
      method: true,
      ratePercent: true,
      usefulLifeYears: true,
      note: true,
    },
    orderBy: [{ groupNo: 'asc' }, { rowNo: 'asc' }],
  })

  return NextResponse.json({ success: true, data: { items } })
}
