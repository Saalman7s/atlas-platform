// قراردادهای فعال برای یک نمایشگاه مشخص — برای پرکردن کشوی «شرکت پشتیبان» در /pos.
// ممکن است چند شرکت هم‌زمان برای یک نمایشگاه قرارداد فعال داشته باشند؛ به‌ازای هر شرکت،
// قرارداد مختص همین نمایشگاه (اگر باشد) بر قرارداد پیش‌فرض شرکت (exhibitionId=null) اولویت دارد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../_helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const exhibitionId = req.nextUrl.searchParams.get('exhibitionId')
  if (!exhibitionId) return jsonError('exhibitionId الزامی است', 400)

  const agreements = await db.sponsorAgreement.findMany({
    where: {
      organizationId,
      isActive: true,
      sponsorCompany: { isActive: true },
      OR: [{ exhibitionId }, { exhibitionId: null }],
    },
    include: { sponsorCompany: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  })

  const byCompany = new Map<string, (typeof agreements)[number]>()
  for (const agreement of agreements) {
    const key = agreement.sponsorCompanyId
    const current = byCompany.get(key)
    // مختص همین نمایشگاه، بر پیش‌فرض (exhibitionId=null) اولویت دارد
    if (!current || (agreement.exhibitionId === exhibitionId && current.exhibitionId !== exhibitionId)) {
      byCompany.set(key, agreement)
    }
  }

  const items = Array.from(byCompany.values()).map((a) => ({
    agreementId: a.id,
    sponsorCompanyId: a.sponsorCompanyId,
    sponsorCompanyName: a.sponsorCompany.name,
    companyPercent: a.companyPercent,
    discountPercent: a.discountPercent,
    ceilingPerPerson: a.ceilingPerPerson,
  }))

  return NextResponse.json({ success: true, data: { items } })
}
