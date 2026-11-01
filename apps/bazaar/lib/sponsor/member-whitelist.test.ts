// سفیدلیست پرسنل شرکت پشتیبان (۱۴۰۵/۰۶/۱۳) — سه چیز را قفل می‌کند:
//
//  ۱) **فروش مشتری عادی نباید بشکند.** این مهم‌ترین تست این فایل است. دروازهٔ تازه‌ای که
//     جلوی غیرعضو را می‌گیرد، اگر بد نوشته شود، به‌جای «سهم شرکت صفر» تبدیل می‌شود به
//     «فروش رد شد» — و آن‌وقت صندوق نمایشگاه سر یک مشتری آزاد قفل می‌کند.
//     قرارداد صریح: `applySponsorSplitAndConsume` برای غیرعضو **null** برمی‌گرداند
//     (نه throw)، و مسیر ثبت فاکتور null را «سهم شرکت ندارد» می‌فهمد.
//  ۲) عضو فهرست سهم شرکت می‌گیرد.
//  ۳) یک نفر با دو کلید (کد ملی و شمارهٔ پرسنلی) **یک** سقف دارد، نه دو تا.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applySponsorSplitAndConsume } from './apply-split'

const DATABASE_URL =
  process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('سفیدلیست SponsorMember', () => {
  let organizationId: string
  let exhibitionId: string
  let sponsorCompanyId: string

  const ceilingPerPerson = 5_000_000
  const companyPercent = 40

  // عضو رسمی، با هر دو کلید — برای تست «یک نفر، یک سقف»
  const memberNationalId = '0084575948'
  const memberPersonnelNo = '104857'
  // کد ملی خوش‌شکل ولی خارج از فهرست — مشتری آزاد
  const outsiderNationalId = '0791785932'

  const invoice = { total: 1_000_000, discountAmount: 200_000, planEligibleBase: 1_000_000 }

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست سفیدلیست', slug: `whitelist-${Date.now()}` },
    })
    organizationId = org.id

    const exhibition = await db.exhibition.create({
      data: {
        organizationId,
        title: 'نمایشگاه تست سفیدلیست',
        startDate: new Date(),
        endDate: new Date(Date.now() + 86_400_000),
      },
    })
    exhibitionId = exhibition.id

    const company = await db.sponsorCompany.create({
      data: { organizationId, name: 'شرکت تست سفیدلیست' },
    })
    sponsorCompanyId = company.id

    await db.sponsorAgreement.create({
      data: { organizationId, sponsorCompanyId, exhibitionId: null, companyPercent, ceilingPerPerson },
    })

    await db.sponsorMember.create({
      data: {
        organizationId,
        sponsorCompanyId,
        nationalId: memberNationalId,
        personnelNo: memberPersonnelNo,
        fullName: 'عضو تست',
        group: 'OFFICIAL',
      },
    })
  })

  afterAll(async () => {
    await db.sponsorBeneficiary.deleteMany({ where: { organizationId } })
    await db.sponsorMember.deleteMany({ where: { organizationId } })
    await db.sponsorAgreement.deleteMany({ where: { organizationId } })
    await db.sponsorCompany.deleteMany({ where: { organizationId } })
    await db.exhibition.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('مشتری آزاد (کد ملی خارج از فهرست): null برمی‌گرداند، throw نمی‌کند — فروش ادامه دارد', async () => {
    const result = await db.$transaction((tx) =>
      applySponsorSplitAndConsume(tx, {
        organizationId,
        exhibitionId,
        sponsorCompanyId,
        nationalId: outsiderNationalId,
        invoice,
      }),
    )

    expect(result).toBeNull()

    // و هیچ ردیف ذی‌نفعی هم برایش ساخته نشده باشد — وگرنه فهرست از راه فروش آلوده می‌شود
    const beneficiaries = await db.sponsorBeneficiary.findMany({ where: { organizationId } })
    expect(beneficiaries).toHaveLength(0)
  })

  it('ورودی بی‌شکل (نه ۱۰ رقم نه ۶ رقم) هم null است، نه خطا', async () => {
    const result = await db.$transaction((tx) =>
      applySponsorSplitAndConsume(tx, {
        organizationId,
        exhibitionId,
        sponsorCompanyId,
        nationalId: 'not-a-key',
        invoice,
      }),
    )
    expect(result).toBeNull()
  })

  it('عضو فهرست: سهم شرکت می‌گیرد', async () => {
    const result = await db.$transaction((tx) =>
      applySponsorSplitAndConsume(tx, {
        organizationId,
        exhibitionId,
        sponsorCompanyId,
        nationalId: memberNationalId,
        invoice,
      }),
    )

    expect(result).not.toBeNull()
    expect(result!.sponsorAmount).toBe(400_000) // ۴۰٪ × ۱٬۰۰۰٬۰۰۰
    expect(result!.eligibleAmount).toBe(1_000_000)
  })

  it('همان شخص با شمارهٔ پرسنلی: همان سقف ادامه پیدا می‌کند، سقف دوم باز نمی‌شود', async () => {
    const result = await db.$transaction((tx) =>
      applySponsorSplitAndConsume(tx, {
        organizationId,
        exhibitionId,
        sponsorCompanyId,
        nationalId: memberPersonnelNo, // این بار با کلید دیگر
        invoice,
      }),
    )

    expect(result).not.toBeNull()

    // ⚠️ قلب این تست: باید **یک** ردیف ذی‌نفع باشد، نه دو تا. اگر کلید دفتر از ورودی
    // اپراتور گرفته می‌شد، این‌جا دو ردیف و دو سقف ۵ میلیونی جدا می‌داشتیم.
    const beneficiaries = await db.sponsorBeneficiary.findMany({ where: { organizationId } })
    expect(beneficiaries).toHaveLength(1)
    // دو فاکتور یک‌میلیونی روی همان سقف نشسته‌اند
    expect(beneficiaries[0]!.usedCeiling).toBe(2_000_000)
  })
})
