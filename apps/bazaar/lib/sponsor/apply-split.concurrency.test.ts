// تست پذیرش بند ب-۴ فاز ۳: «۱۰ فاکتور هم‌زمان برای یک کد ملی که مجموعشان از سقف رد می‌شود →
// مجموع sponsorAmount نباید از ۴۰٪ × سقف بیشتر شود. تست خودکار، نه بررسی چشمی.»
// همان کلاس باگی که در این پروژه دو بار قبلاً رخ داد (شماره‌گذاری فاکتور، تولید SKU) — راه‌حل
// تثبیت‌شده pg_advisory_xact_lock است؛ این تست مستقیماً روی دیتابیس واقعی چک می‌کند که
// applySponsorSplitAndConsume زیر رقابت واقعی هم سقف را رعایت می‌کند، نه فقط تک‌رشته‌ای.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applySponsorSplitAndConsume } from './apply-split'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('applySponsorSplitAndConsume — تلهٔ هم‌زمانی سقف (بند ب-۴)', () => {
  let organizationId: string
  let exhibitionId: string
  let sponsorCompanyId: string
  // ۱۴۰۵/۰۶/۱۳ — با آمدن سفیدلیست، این دیگر نمی‌تواند یک رشتهٔ دلخواه باشد: کلید باید
  // ۱۰ رقم (کد ملی) یا ۶ رقم (شمارهٔ پرسنلی) باشد و صاحبش در SponsorMember موجود باشد،
  // وگرنه تابع null برمی‌گرداند و تست هم‌زمانی چیزی را نمی‌سنجد.
  const nationalId = '0069587412'
  const ceilingPerPerson = 5_000_000
  const companyPercent = 40

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست هم‌زمانی فاز ۳', slug: `phase3-concurrency-${Date.now()}` },
    })
    organizationId = org.id

    const exhibition = await db.exhibition.create({
      data: {
        organizationId,
        title: 'نمایشگاه تست هم‌زمانی',
        startDate: new Date(),
        endDate: new Date(Date.now() + 86_400_000),
      },
    })
    exhibitionId = exhibition.id

    const company = await db.sponsorCompany.create({ data: { organizationId, name: 'شرکت تست هم‌زمانی' } })
    sponsorCompanyId = company.id

    await db.sponsorAgreement.create({
      data: { organizationId, sponsorCompanyId, exhibitionId: null, companyPercent, ceilingPerPerson },
    })

    await db.sponsorMember.create({
      data: {
        organizationId,
        sponsorCompanyId,
        nationalId,
        fullName: 'شخص تست هم‌زمانی',
        group: 'OFFICIAL',
      },
    })
  })

  afterAll(async () => {
    await db.invoice.deleteMany({ where: { organizationId } })
    await db.sponsorBeneficiary.deleteMany({ where: { organizationId } })
    await db.sponsorMember.deleteMany({ where: { organizationId } })
    await db.sponsorAgreement.deleteMany({ where: { organizationId } })
    await db.sponsorCompany.deleteMany({ where: { organizationId } })
    await db.exhibition.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('۱۰ فاکتور هم‌زمان یک میلیونی برای یک کد ملی — مجموع سهم شرکت هرگز از ۴۰٪×سقف رد نمی‌شود', async () => {
    // هر فاکتور تماماً لوازم‌التحریر است — پایهٔ مشمول = کل فاکتور
    const invoice = { total: 1_000_000, discountAmount: 200_000, planEligibleBase: 1_000_000 }

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        db.$transaction(
          (tx) => applySponsorSplitAndConsume(tx, { organizationId, exhibitionId, sponsorCompanyId, nationalId, invoice }),
          { timeout: 20_000 },
        ),
      ),
    )

    expect(results.every((r) => r !== null)).toBe(true)

    const totalSponsor = results.reduce((sum, r) => sum + (r?.sponsorAmount ?? 0), 0)
    const totalEligible = results.reduce((sum, r) => sum + (r?.eligibleAmount ?? 0), 0)

    // معیار پذیرش دقیق سند: مجموع sponsorAmount نباید از ۴۰٪×سقف بیشتر شود
    expect(totalSponsor).toBeLessThanOrEqual((companyPercent / 100) * ceilingPerPerson)
    // مبلغ مشمول هم هرگز نباید از خودِ سقف بگذرد — این چیزی است که lock واقعاً تضمینش می‌کند
    expect(totalEligible).toBeLessThanOrEqual(ceilingPerPerson)
    // با ۱۰ فاکتور یک‌میلیونی رقیب روی سقف ۵ میلیونی، دقیقاً سقف باید کامل مصرف شده باشد —
    // یعنی lock هیچ فرصتی برای دور زدن سقف باقی نگذاشته (نه کمتر، نه بیشتر)
    expect(totalEligible).toBe(ceilingPerPerson)
    expect(totalSponsor).toBe((companyPercent / 100) * ceilingPerPerson)

    const beneficiary = await db.sponsorBeneficiary.findUnique({
      where: { organizationId_exhibitionId_nationalId: { organizationId, exhibitionId, nationalId } },
    })
    expect(beneficiary?.usedCeiling).toBe(totalEligible)
  }, 30_000)
})
