// Source: apps/bazaar/app/api/brands/[id]/route.ts (همان الگو، بدون حذف — فقط غیرفعال‌سازی چون
// SponsorAgreement/SponsorBeneficiary/Invoice به این ردیف ارجاع می‌دهند)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.sponsorCompany.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('شرکت پشتیبان یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const { name, isActive } = (body ?? {}) as Record<string, unknown>
  const data: { name?: string; isActive?: boolean } = {}

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) return jsonError('نام شرکت الزامی است', 422)
    const conflicting = await db.sponsorCompany.findFirst({
      where: { organizationId, name: { equals: name.trim(), mode: 'insensitive' }, id: { not: id } },
    })
    if (conflicting) return jsonError(`شرکتی با نام «${name.trim()}» قبلاً ثبت شده است`, 409)
    data.name = name.trim()
  }
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') return jsonError('isActive باید boolean باشد', 422)
    data.isActive = isActive
  }

  const company = await db.sponsorCompany.update({ where: { id }, data })
  return NextResponse.json({ success: true, data: company })
}
