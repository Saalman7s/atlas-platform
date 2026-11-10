// فاز ۲۷ کارت ۱۰ — GET /api/categories/[id]/subtree
// Q3=ب: شمارش زیردرخت برای صفحهٔ تأیید جابه‌جایی (کارت ۱۱ نمایش می‌دهد).
import { NextRequest, NextResponse } from 'next/server'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { getSubtreeCounts } from '@/lib/categories/subtree-counts.server'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params

  const counts = await getSubtreeCounts(organizationId, id)
  return NextResponse.json({ success: true, data: counts })
}
