// «آیا این شخص مشمول طرح شرکت پشتیبان است؟» — تنها نقطهٔ تصمیم‌گیری سفیدلیست.
//
// چرا یک ماژول جدا: این پرسش در سه مسیر پرسیده می‌شود — استعلام صفحهٔ فروش، ثبت فاکتور
// نهایی (مصرف سقف)، و اتصال کد ملی به پیش‌فاکتور. اگر هرکدام منطق خودش را داشت، دیر یا
// زود یکی از مسیرها سخت‌گیرتر/شل‌تر از بقیه می‌شد و همان حفره‌ای می‌شد که سفیدلیست قرار
// بود ببندد.
//
// شکل و تجزیهٔ کلید در `member-key.ts` است (توابع خالص، قابل استفاده در کلاینت)؛
// این فایل فقط «چه کسی عضو است» را از دیتابیس می‌پرسد.
import type { SponsorMemberGroup } from '@prisma/bazaar-client'
import type { Tx } from '@/lib/db'
import { type MemberKey } from './member-key'

export {
  MEMBER_GROUP_LABEL,
  NATIONAL_ID_LENGTH,
  PERSONNEL_NO_LENGTH,
  isLookupKeyLength,
  normalizeDigits,
  parseMemberKey,
} from './member-key'
export type { MemberKey, MemberKeyKind } from './member-key'

export interface FoundMember {
  id: string
  fullName: string
  nationalId: string | null
  personnelNo: string | null
  group: SponsorMemberGroup
  /**
   * کلید یکتای این عضو برای دفترِ مصرف سقف (SponsorBeneficiary.nationalId).
   *
   * ⚠️ چرا از خود عضو گرفته می‌شود و نه از چیزی که اپراتور زد: یک نفر می‌تواند یک بار با
   * کد ملی و بار بعد با شمارهٔ پرسنلی خرید کند. اگر هرچه زده شد ذخیره می‌شد، دو ردیف
   * SponsorBeneficiary و در نتیجه **دو سقف ۵ میلیونی جدا** می‌گرفت و سقف بی‌معنی می‌شد.
   */
  ledgerKey: string
}

/**
 * جست‌وجوی عضو فعال با کلید **دقیق**. عمداً هیچ جست‌وجوی جزئی/شبیه‌سازی ندارد: صندوق
 * نباید بتواند فهرست پرسنل شرکت را براوز یا استخراج کند (شرط محرمانگی فاز ۸ در ROADMAP).
 */
export async function findSponsorMember(
  client: Tx,
  params: { organizationId: string; sponsorCompanyId: string; key: MemberKey },
): Promise<FoundMember | null> {
  const { organizationId, sponsorCompanyId, key } = params

  const member = await client.sponsorMember.findFirst({
    where: {
      organizationId,
      sponsorCompanyId,
      isActive: true,
      ...(key.kind === 'NATIONAL_ID' ? { nationalId: key.value } : { personnelNo: key.value }),
    },
    select: {
      id: true,
      fullName: true,
      nationalId: true,
      personnelNo: true,
      group: true,
    },
  })
  if (!member) return null

  return {
    ...member,
    // کد ملی مقدم است چون پایدارتر و بین‌سازمانی یکتاست؛ برای پیمانکارانِ بدون کد ملی
    // شمارهٔ پرسنلی جای آن را می‌گیرد. با پیشوند، تا اگر روزی شمارهٔ پرسنلی یک شرکت
    // ۱۰رقمی شد با کد ملی شخص دیگری اشتباه گرفته نشود.
    ledgerKey: member.nationalId ?? `P:${member.personnelNo}`,
  }
}
