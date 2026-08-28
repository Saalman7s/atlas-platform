// باقیماندهٔ سقف یک کد ملی/پرسنلی برای یک شرکت پشتیبان در یک نمایشگاه — بند ب-۵ فاز ۳،
// قدم ۳ («سیستم باقیماندهٔ سقف همان شخص را نشان می‌دهد»). فقط خواندنی — چیزی نمی‌سازد،
// چون ساخت SponsorBeneficiary باید زیر قفل هم‌زمانی و داخل تراکنش ثبت فاکتور باشد (بند ب-۴).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../_helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const exhibitionId = sp.get('exhibitionId')
  const sponsorCompanyId = sp.get('sponsorCompanyId')
  const nationalId = sp.get('nationalId')?.trim()

  if (!exhibitionId || !sponsorCompanyId || !nationalId) {
    return jsonError('exhibitionId، sponsorCompanyId و nationalId الزامی است', 400)
  }

  const agreement = await db.sponsorAgreement.findFirst({
    where: {
      organizationId,
      sponsorCompanyId,
      isActive: true,
      OR: [{ exhibitionId }, { exhibitionId: null }],
    },
    orderBy: [{ exhibitionId: 'desc' }], // مختص همین نمایشگاه (غیر null) اول
  })
  if (!agreement) return jsonError('قرارداد فعالی برای این شرکت/نمایشگاه یافت نشد', 404)

  const beneficiary = await db.sponsorBeneficiary.findUnique({
    where: { organizationId_exhibitionId_nationalId: { organizationId, exhibitionId, nationalId } },
  })

  const usedCeiling = beneficiary?.usedCeiling ?? 0
  const remainingCeiling = Math.max(0, agreement.ceilingPerPerson - usedCeiling)

  return NextResponse.json({
    success: true,
    data: {
      fullName: beneficiary?.fullName ?? null,
      usedCeiling,
      remainingCeiling,
      terms: {
        companyPercent: agreement.companyPercent,
        discountPercent: agreement.discountPercent,
        ceilingPerPerson: agreement.ceilingPerPerson,
      },
    },
  })
}
