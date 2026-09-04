// تقسیم پرداخت با شرکت پشتیبان، زیر قفل هم‌زمانی — فاز ۳ بخش ب-۴، اصلاح‌شده طبق پیوست ۱.
// همان الگوی قفل شمارهٔ فاکتور در apps/bazaar/app/api/invoices/route.ts: این‌جا کلید قفل
// (organizationId, exhibitionId, nationalId) است، نه organizationId تنها — چون رقابت واقعی
// روی سقف یک نفر است، نه کل سازمان؛ قفل گسترده‌تر از لازم توان هم‌زمانی را بی‌خودی می‌کشد.
//
// راه‌حل تثبیت‌شده (پیوست ب-۴): تلاش مجدد به‌تنهایی کافی نیست — دو اپراتور هم‌زمان هر دو
// همان «مصرف‌شدهٔ قبلی» را می‌خوانند و هر دو زیر سقف حساب می‌کنند. pg_advisory_xact_lock
// سریال‌سازی واقعی ایجاد می‌کند: دومی تا پایان تراکنش اولی معطل می‌ماند و مقدار به‌روز را می‌خواند.
import type { Prisma } from '@prisma/bazaar-client'
import { computeSponsorSplit, type InvoiceTotals, type SponsorTerms } from '../pricing/compute-sponsor-split'
import { findSponsorMember, parseMemberKey } from './member-lookup'

export interface SponsorSplitResult {
  beneficiaryId: string
  memberId: string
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
  params: {
    organizationId: string
    exhibitionId: string
    sponsorCompanyId: string
    nationalId: string
    invoice: InvoiceTotals
  },
): Promise<SponsorSplitResult | null> {
  const { organizationId, exhibitionId, sponsorCompanyId, nationalId, invoice } = params

  // ─── دروازهٔ سفیدلیست ───────────────────────────────────────────────────────
  // ⚠️ پیش از این، این تابع با upsert برای **هر** کد ملی یک ذی‌نفع می‌ساخت. حالا فقط
  // کسی که در فهرست رسمی پرسنل شرکت هست سهم شرکت می‌گیرد. پیش‌نمایش صفحهٔ فروش هم
  // همین شرط را دارد، ولی تصمیم واقعی این‌جاست — کلاینت هرگز مرجع نیست.
  const key = parseMemberKey(nationalId)
  if (!key) return null

  const member = await findSponsorMember(tx, { organizationId, sponsorCompanyId, key })
  if (!member) return null

  // قفل روی کلید دفترِ عضو است، نه روی چیزی که اپراتور زد: وگرنه دو اپراتور که یکی
  // کد ملی و دیگری شمارهٔ پرسنلیِ همان شخص را می‌زنند روی دو قفل جدا می‌نشستند و
  // هر دو کل سقف را می‌دیدند.
  const lockKey = `sponsor:${organizationId}:${exhibitionId}:${member.ledgerKey}`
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
    where: {
      organizationId_exhibitionId_nationalId: {
        organizationId,
        exhibitionId,
        nationalId: member.ledgerKey,
      },
    },
    update: { memberId: member.id, fullName: member.fullName },
    create: {
      organizationId,
      exhibitionId,
      nationalId: member.ledgerKey,
      sponsorCompanyId,
      memberId: member.id,
      fullName: member.fullName,
      usedCeiling: 0,
    },
  })

  const terms: SponsorTerms = {
    companyPercent: agreement.companyPercent,
    ceilingPerPerson: agreement.ceilingPerPerson,
  }
  const split = computeSponsorSplit(invoice, beneficiary.usedCeiling, terms)

  await tx.sponsorBeneficiary.update({
    where: { id: beneficiary.id },
    data: { usedCeiling: { increment: split.eligibleAmount } },
  })

  return {
    beneficiaryId: beneficiary.id,
    memberId: member.id,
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

  // ⚠️ `nationalId` این‌جا باید همان `SponsorBeneficiary.nationalId` (کلید دفتر) باشد،
  // نه چیزی که اپراتور موقع فروش زده بود — فراخوان‌ها آن را از خود ردیف ذی‌نفع می‌خوانند.
  // اگر کلید دیگری بدهند، قفل روی یک نام دیگر بسته می‌شود و برگشتِ سقف با فروش هم‌زمانِ
  // همان شخص سریال نمی‌شود.
  const lockKey = `sponsor:${organizationId}:${exhibitionId}:${nationalId}`
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`

  await tx.sponsorBeneficiary.update({
    where: { id: beneficiaryId },
    data: { usedCeiling: { decrement: eligibleAmount } },
  })
}

/**
 * فقط **ثبت** کد ملی روی یک پیش‌فاکتور/پیش‌نویس — بدون مصرف سقف.
 *
 * چرا لازم شد (۱۴۰۵/۰۶/۱۲، گزارش سعید): مدل Invoice ستون `nationalId` ندارد؛ کد ملی
 * فقط از راه `beneficiaryId` به فاکتور وصل است و آن هم تا امروز فقط در مسیر CONFIRMED
 * پر می‌شد. نتیجه این بود که «اصلاح/ادامه خرید» روی یک پیش‌فاکتور، کد ملی و شرکت
 * پشتیبان را برنمی‌گرداند — چون اصلاً جایی ذخیره نشده بود.
 *
 * ⚠️ عمداً `usedCeiling` را دست نمی‌زند. بند ب-۳ سرِ جایش می‌ماند: سقف فقط با فاکتور
 * CONFIRMED مصرف می‌شود. این‌جا صرفاً همان ردیف مرجع (سازمان، نمایشگاه، کد ملی) ساخته
 * یا پیدا می‌شود تا پیش‌فاکتور بتواند به آن اشاره کند.
 */
export async function linkBeneficiaryWithoutConsuming(
  tx: Prisma.TransactionClient,
  params: {
    organizationId: string
    exhibitionId: string
    sponsorCompanyId: string
    nationalId: string
  },
): Promise<string | null> {
  const { organizationId, exhibitionId, sponsorCompanyId, nationalId } = params

  // همان دروازهٔ سفیدلیستِ مسیر مصرف — تا پیش‌فاکتور نتواند به کسی وصل شود که موقع
  // تأیید نهایی رد می‌شود. غیرعضو اصلاً ردیف ذی‌نفع نمی‌گیرد.
  const key = parseMemberKey(nationalId)
  if (!key) return null

  const member = await findSponsorMember(tx, { organizationId, sponsorCompanyId, key })
  if (!member) return null

  // بدون قرارداد فعال، ثبت کد ملی روی پیش‌فاکتور معنی ندارد — همان شرطی که مسیر
  // مصرف سقف هم می‌گذارد، تا پیش‌نمایش و ثبت نهایی یک رفتار داشته باشند
  const agreement = await tx.sponsorAgreement.findFirst({
    where: {
      organizationId,
      sponsorCompanyId,
      isActive: true,
      OR: [{ exhibitionId }, { exhibitionId: null }],
    },
    orderBy: [{ exhibitionId: 'desc' }],
  })
  if (!agreement) return null

  const beneficiary = await tx.sponsorBeneficiary.upsert({
    where: {
      organizationId_exhibitionId_nationalId: {
        organizationId,
        exhibitionId,
        nationalId: member.ledgerKey,
      },
    },
    update: { memberId: member.id, fullName: member.fullName },
    create: {
      organizationId,
      exhibitionId,
      nationalId: member.ledgerKey,
      sponsorCompanyId,
      memberId: member.id,
      fullName: member.fullName,
      usedCeiling: 0,
    },
  })

  return beneficiary.id
}
