// تقسیم پرداخت با شرکت پشتیبان، زیر قفل هم‌زمانی — فاز ۳ بخش ب-۴.
// همان الگوی قفل شمارهٔ فاکتور در apps/bazaar/app/api/invoices/route.ts: این‌جا کلید قفل
// (organizationId, exhibitionId, nationalId) است، نه organizationId تنها — چون رقابت واقعی
// روی سقف یک نفر است، نه کل سازمان؛ قفل گسترده‌تر از لازم توان هم‌زمانی را بی‌خودی می‌کشد.
//
// راه‌حل تثبیت‌شده (پیوست ب-۴): تلاش مجدد به‌تنهایی کافی نیست — دو اپراتور هم‌زمان هر دو
// همان «مصرف‌شدهٔ قبلی» را می‌خوانند و هر دو زیر سقف حساب می‌کنند. pg_advisory_xact_lock
// سریال‌سازی واقعی ایجاد می‌کند: دومی تا پایان تراکنش اولی معطل می‌ماند و مقدار به‌روز را می‌خواند.
import type { Prisma } from '@prisma/bazaar-client'
import { computeSponsorSplit, type SponsorTerms } from '../pricing/compute-sponsor-split'

export interface SponsorSplitResult {
  beneficiaryId: string
  sponsorAmount: number
  customerAmount: number
  discountAmount: number
  eligibleAmount: number
}

/**
 * فقط داخل تراکنشی صدا زده شود که فاکتور CONFIRMED در همان تراکنش ثبت می‌شود — سقف فقط با
 * فاکتور CONFIRMED مصرف می‌شود (بند ب-۳)، نه پیش‌فاکتور.
 */
export async function applySponsorSplitAndConsume(
  tx: Prisma.TransactionClient,
  params: { organizationId: string; exhibitionId: string; sponsorCompanyId: string; nationalId: string; invoiceTotal: number },
): Promise<SponsorSplitResult | null> {
  const { organizationId, exhibitionId, sponsorCompanyId, nationalId, invoiceTotal } = params

  const lockKey = `sponsor:${organizationId}:${exhibitionId}:${nationalId}`
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`

  const agreement = await tx.sponsorAgreement.findFirst({
    where: {
      organizationId,
      sponsorCompanyId,
      isActive: true,
      OR: [{ exhibitionId }, { exhibitionId: null }],
    },
    orderBy: [{ exhibitionId: 'desc' }], // مختص همین نمایشگاه، بر پیش‌فرض شرکت اولویت دارد
  })
  if (!agreement) return null

  const beneficiary = await tx.sponsorBeneficiary.upsert({
    where: { organizationId_exhibitionId_nationalId: { organizationId, exhibitionId, nationalId } },
    update: {},
    create: { organizationId, exhibitionId, nationalId, sponsorCompanyId, usedCeiling: 0 },
  })

  const terms: SponsorTerms = {
    companyPercent: agreement.companyPercent,
    discountPercent: agreement.discountPercent,
    ceilingPerPerson: agreement.ceilingPerPerson,
  }
  const split = computeSponsorSplit(invoiceTotal, beneficiary.usedCeiling, terms)

  await tx.sponsorBeneficiary.update({
    where: { id: beneficiary.id },
    data: { usedCeiling: { increment: split.eligibleAmount } },
  })

  return {
    beneficiaryId: beneficiary.id,
    sponsorAmount: split.sponsorAmount,
    customerAmount: split.customerAmount,
    discountAmount: split.discountAmount,
    eligibleAmount: split.eligibleAmount,
  }
}

/** لغو فاکتور CONFIRMED‌ای که سهم شرکت داشت — سهمش باید به سقف برگردد (بند ب-۳). */
export async function releaseSponsorSplit(
  tx: Prisma.TransactionClient,
  params: { organizationId: string; exhibitionId: string; nationalId: string; beneficiaryId: string; eligibleAmount: number },
) {
  const { organizationId, exhibitionId, nationalId, beneficiaryId, eligibleAmount } = params
  if (eligibleAmount <= 0) return

  const lockKey = `sponsor:${organizationId}:${exhibitionId}:${nationalId}`
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`

  await tx.sponsorBeneficiary.update({
    where: { id: beneficiaryId },
    data: { usedCeiling: { decrement: eligibleAmount } },
  })
}

/**
 * مشتری در همین نمایشگاهِ دارای قرارداد فعال خرید کرده ولی کد ملی نداده — شرکت شریک نیست
 * (سهم شرکت صفر)، ولی تخفیف ما طبق تصمیم سعید همچنان اعمال می‌شود. درصد از همان قرارداد
 * انتخاب‌شده می‌آید، نه هاردکد — اگر اصلاً نمایشگاه/قراردادی انتخاب نشده، این تابع صدا زده
 * نمی‌شود و فروش کاملاً عادی (بدون هیچ تخفیف خودکاری) ثبت می‌شود.
 */
export function defaultSplitWithoutSponsor(
  invoiceTotal: number,
  discountPercent: number,
): { discountAmount: number; customerAmount: number } {
  const total = Math.max(0, Math.round(invoiceTotal))
  const discountAmount = Math.round((discountPercent / 100) * total)
  return { discountAmount, customerAmount: total - discountAmount }
}
