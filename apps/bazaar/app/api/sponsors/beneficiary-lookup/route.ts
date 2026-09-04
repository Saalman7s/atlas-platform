// استعلام «این شخص مشمول طرح شرکت پشتیبان هست یا نه؟» + باقیماندهٔ سقفش — بند ب-۵ فاز ۳،
// قدم ۳. فقط خواندنی — چیزی نمی‌سازد، چون ساخت SponsorBeneficiary باید زیر قفل هم‌زمانی و
// داخل تراکنش ثبت فاکتور باشد (بند ب-۴).
//
// ۱۴۰۵/۰۶/۱۳ — سفیدلیست: تا پیش از این، این مسیر برای هر کد ملی «۰ مصرف‌شده، ۵ میلیون
// باقیمانده» برمی‌گرداند و عملاً یعنی «همه واجد شرایط‌اند». حالا اول عضویت در فهرست رسمی
// پرسنل شرکت بررسی می‌شود و اگر نبود، صریح `eligible: false` برمی‌گردد.
//
// ⚠️ محرمانگی (شرط ROADMAP فاز ۸): فقط تطبیق **دقیق** با یک کلید کامل. نه جست‌وجوی جزئی،
// نه فهرست‌گیری، نه شمارش. صندوق نباید بتواند فهرست پرسنل شرکت را استخراج کند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'
import { findSponsorMember, parseMemberKey, MEMBER_GROUP_LABEL } from '@/lib/sponsor/member-lookup'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const exhibitionId = sp.get('exhibitionId')
  const sponsorCompanyId = sp.get('sponsorCompanyId')
  const rawKey = sp.get('nationalId')?.trim()

  if (!exhibitionId || !sponsorCompanyId || !rawKey) {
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

  const terms = {
    companyPercent: agreement.companyPercent,
    ceilingPerPerson: agreement.ceilingPerPerson,
  }

  // ⚠️ «واجد شرایط نیست» یک وضعیت عادی کسب‌وکار است، نه خطا — پس ۲۰۰ برمی‌گردد با
  // eligible:false، نه ۴۰۴. با ۴۰۴، react-query آن را خطا می‌گرفت و کارت مشتری به‌جای
  // پیام روشن، حالت خطای عمومی نشان می‌داد.
  const key = parseMemberKey(rawKey)
  if (!key) {
    return NextResponse.json({
      success: true,
      data: {
        eligible: false,
        reason: 'INVALID_KEY' as const,
        member: null,
        usedCeiling: 0,
        remainingCeiling: 0,
        terms,
      },
    })
  }

  const member = await findSponsorMember(db, { organizationId, sponsorCompanyId, key })
  if (!member) {
    return NextResponse.json({
      success: true,
      data: {
        eligible: false,
        reason: 'NOT_IN_ROSTER' as const,
        member: null,
        usedCeiling: 0,
        remainingCeiling: 0,
        terms,
      },
    })
  }

  // سقف روی «کلید دفترِ» عضو خوانده می‌شود، نه روی چیزی که اپراتور زد — وگرنه همان شخص
  // با کد ملی و با شمارهٔ پرسنلی دو باقیماندهٔ متفاوت می‌دید.
  const beneficiary = await db.sponsorBeneficiary.findUnique({
    where: {
      organizationId_exhibitionId_nationalId: {
        organizationId,
        exhibitionId,
        nationalId: member.ledgerKey,
      },
    },
  })

  const usedCeiling = beneficiary?.usedCeiling ?? 0
  const remainingCeiling = Math.max(0, agreement.ceilingPerPerson - usedCeiling)

  return NextResponse.json({
    success: true,
    data: {
      eligible: true,
      reason: null,
      member: {
        fullName: member.fullName,
        group: member.group,
        groupLabel: MEMBER_GROUP_LABEL[member.group],
        // ⚠️ کد ملی **کامل** برمی‌گردد، پوشیده نه (تصمیم سعید، ۱۴۰۵/۰۶/۱۳): اپراتور موقع
        // گرفتن امضای فرم کاغذی باید کد ملی روی کارت شخص را با این تطبیق دهد. با نمایش
        // نیمه‌پوشیده این تطبیق ممکن نبود و کل هدف کارت تأیید از بین می‌رفت.
        // جبرانش در لایهٔ دسترسی است: این مسیر کارمند لاگین‌کرده می‌خواهد و فقط با کلید
        // کامل و دقیق یک نتیجه می‌دهد — نه فهرست، نه جست‌وجوی جزئی.
        matchedBy: key.kind,
        nationalId: member.nationalId,
        personnelNo: member.personnelNo,
      },
      // سازگاری با مصرف‌کنندهٔ قبلی که `fullName` سطح‌بالا می‌خواند
      fullName: member.fullName,
      usedCeiling,
      remainingCeiling,
      terms,
    },
  })
}
