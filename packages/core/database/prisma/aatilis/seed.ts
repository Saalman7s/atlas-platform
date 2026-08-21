import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/aatilis-client'

const adapter = new PrismaPg({ connectionString: process.env.AATILIS_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding aatilis database...')
  const password = await bcrypt.hash('xyuntkCz2VkumHI2Tdiw', 10)

  await db.user.upsert({
    where: { email: 'admin@aatilis.ir' },
    update: { password, name: 'Admin', role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@aatilis.ir',
      name: 'Admin',
      role: 'ADMIN',
      password,
      isActive: true,
    },
  })

  // پلن‌های قیمت‌گذاری — منبع: سند فروش «پلن‌های تمدید میزبانی و پشتیبانی سایت»
  // (/سندها/فروش/میزبانی-و-پشتیبانی/پلن-های-تمدید-میزبانی-و-پشتیبانی.md، تاریخ ۱۴۰۵/۰۵/۰۷)
  // قیمت‌ها سالانه‌اند. سایت‌ها/پهنای‌باند اعدادی هستند که در سند فروش صراحتاً نیامده‌اند
  // و بر اساس جایگاه هر پلن و کد hardcoded قبلی (PLAN_LIMITS در api/sites/route.ts) انتخاب شده‌اند.
  const pricingPlans = [
    {
      plan: 'BASIC' as const,
      nameFa: 'پایه',
      descriptionFa: 'مناسب سایت‌های معرفی/ساده',
      priceTomanAnnual: 3_800_000,
      diskQuotaMb: 2048, // ۲ گیگ
      bandwidthMb: 10_240, // ۱۰ گیگ در ماه
      sitesLimit: 1,
      sortOrder: 1,
      features: [
        'فضای هاست ۲ گیگ',
        'SSL رایگان',
        'بک‌آپ هفتگی',
        'رفع خطای فنی سایت',
        'به‌روزرسانی امنیتی وردپرس/پلاگین ماهانه',
        'پاسخگویی از طریق ایتا — تا ۴۸ ساعت',
        'یادآوری تمدید دامنه',
      ],
    },
    {
      plan: 'GROWTH' as const,
      nameFa: 'رشد',
      descriptionFa: 'مناسب سایت‌های فروشگاهی با درگاه پرداخت/دیتابیس سفارش',
      priceTomanAnnual: 6_800_000,
      diskQuotaMb: 5120, // ۵ گیگ
      bandwidthMb: 30_720, // ۳۰ گیگ در ماه
      sitesLimit: 3,
      sortOrder: 2,
      features: [
        'فضای هاست ۵ گیگ',
        'SSL رایگان',
        'بک‌آپ روزانه',
        'مانیتورینگ آپتایم',
        'رفع خطای فنی سایت',
        'به‌روزرسانی امنیتی وردپرس/پلاگین دوهفته‌ای',
        'تغییرات جزئی محتوا تا ۱ ساعت در ماه',
        'پاسخگویی از طریق ایتا و تماس — تا ۲۴ ساعت',
        'انجام تمدید دامنه',
      ],
    },
    {
      plan: 'PRO' as const,
      nameFa: 'حرفه‌ای',
      descriptionFa: 'مناسب کسب‌وکارهایی که به بالاترین سطح پشتیبانی نیاز دارند',
      priceTomanAnnual: 12_800_000,
      diskQuotaMb: 10_240, // ۱۰ گیگ + CDN
      bandwidthMb: 102_400, // ۱۰۰ گیگ در ماه
      sitesLimit: 10,
      sortOrder: 3,
      features: [
        'فضای هاست ۱۰ گیگ + CDN',
        'SSL Wildcard',
        'بک‌آپ روزانه + نسخه ابری',
        'مانیتورینگ آپتایم + هشدار لحظه‌ای',
        'رفع خطای فنی سایت با اولویت',
        'به‌روزرسانی امنیتی وردپرس/پلاگین هفتگی',
        'تغییرات جزئی محتوا تا ۳ ساعت در ماه',
        'پاسخگویی آنلاین — تا ۱۲ ساعت',
        'انجام تمدید دامنه + پیگیری',
      ],
    },
    {
      plan: 'ENTERPRISE' as const,
      nameFa: 'سازمانی',
      descriptionFa: 'قیمت‌گذاری اختصاصی بر اساس نیاز — تماس بگیرید',
      priceTomanAnnual: null, // تماس بگیرید — قیمت ثابت در سند فروش وجود ندارد
      diskQuotaMb: 51_200, // پیش‌فرض قابل‌تنظیم از پنل ادمین آینده
      bandwidthMb: 512_000,
      sitesLimit: 999_999, // عملاً نامحدود — هم‌راستا با PLAN_LIMITS.ENTERPRISE قبلی
      sortOrder: 4,
      features: [
        'فضا، پهنای‌باند و تعداد سایت اختصاصی',
        'SLA و پشتیبانی اختصاصی',
        'قیمت‌گذاری بر اساس نیاز سازمان',
      ],
    },
  ]

  for (const p of pricingPlans) {
    await db.pricingPlan.upsert({
      where: { plan: p.plan },
      update: p,
      create: p,
    })
  }

  console.log('✅ Aatilis seed complete!')
  console.log('   🔑 Email: admin@aatilis.ir / xyuntkCz2VkumHI2Tdiw')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
