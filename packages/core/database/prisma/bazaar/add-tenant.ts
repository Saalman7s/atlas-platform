// افزودن یک سازمان (مستأجر) جدید به یک نصب موجود بازار.
//
// چرا جدا از seed.ts و seed-prod.js: هر دوی آن‌ها **bootstrap** نصب اول‌اند —
// `seed-prod.js` اگر SUPER_ADMIN داشته باشد کلاً skip می‌کند و `seed.ts` روی اسلاگ
// `aatilis` هاردکد است. این اسکریپت برعکس، برای نصب **زنده** است: سازمان دوم/سوم را
// کنار سازمان موجود می‌سازد بدون اینکه به دادهٔ فعلی دست بزند.
//
// ⚠️ نقش کاربر عمداً ADMIN است نه SUPER_ADMIN. طبق `apps/bazaar/lib/api-helpers.ts`
// (`getOrgFilter`) نقش SUPER_ADMIN فیلتر سازمان را null می‌کند، یعنی دادهٔ **همهٔ**
// سازمان‌ها را با هم می‌بیند. ادمین یک مستأجر هرگز نباید چنین دیدی داشته باشد.
//
// اجرا (روی هاست، نه داخل کانتینر):
//   BAZAAR_DATABASE_URL=... \
//   TENANT_NAME=آوین TENANT_SLUG=aaween TENANT_ADMIN_EMAIL=admin@aaween.local \
//   TENANT_ADMIN_PASSWORD=... TENANT_ADMIN_NAME='مدیر آوین' \
//   pnpm --filter @atlas/database db:add-tenant:bazaar
//
// متغیرها:
//   TENANT_NAME                نام سازمان                     (الزامی)
//   TENANT_SLUG                اسلاگ یکتا                     (الزامی)
//   TENANT_ADMIN_EMAIL         ایمیل ادمین سازمان             (الزامی)
//   TENANT_ADMIN_PASSWORD      رمز                            (پیش‌فرض: تصادفی و چاپ‌شده)
//   TENANT_ADMIN_NAME          نام نمایشی ادمین               (پیش‌فرض: مدیر <TENANT_NAME>)
//   TENANT_FEATURE_SPONSOR     «1» یعنی طرح شرکت پشتیبان روشن (پیش‌فرض: خاموش)
//   TENANT_FEATURE_EXHIBITION  «1» یعنی ماژول نمایشگاه روشن   (پیش‌فرض: خاموش)
//   TENANT_FEATURE_CAPITAL     «1» یعنی ماژول سرمایه/ذی‌نفعان روشن (پیش‌فرض: خاموش) —
//                              فقط برای سازمانی که واقعاً شریک/سرمایه‌گذار دارد
//   TENANT_CATEGORY            نام دستهٔ اولیه                (پیش‌فرض: عمومی)
//   TENANT_CATEGORY_PREFIX     پیشوند فارسی SKU دستهٔ اولیه   (پیش‌فرض: عمومی)
//   TENANT_SUPPLIER            نام تأمین‌کنندهٔ اولیه          (پیش‌فرض: تأمین‌کنندهٔ عمومی)
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role, type UnitDimension } from '@prisma/bazaar-client'

const adapter = new PrismaPg({ connectionString: process.env.BAZAAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

function required(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(`متغیر محیطی ${key} الزامی است`)
  return value
}

const NAME = required('TENANT_NAME')
const SLUG = required('TENANT_SLUG')
const ADMIN_EMAIL = required('TENANT_ADMIN_EMAIL')
const ADMIN_NAME = process.env.TENANT_ADMIN_NAME || `مدیر ${NAME}`
const FEATURE_SPONSOR = process.env.TENANT_FEATURE_SPONSOR === '1'
const FEATURE_EXHIBITION = process.env.TENANT_FEATURE_EXHIBITION === '1'
const FEATURE_CAPITAL = process.env.TENANT_FEATURE_CAPITAL === '1'
const CATEGORY = process.env.TENANT_CATEGORY || 'عمومی'
const CATEGORY_PREFIX = process.env.TENANT_CATEGORY_PREFIX || 'عمومی'
const SUPPLIER = process.env.TENANT_SUPPLIER || 'تأمین‌کنندهٔ عمومی'

// فاز ۲۷ کارت ۰۳ (Q23=الف): نُه واحد سیستمی هر سازمان — مقادیر از
// apps/bazaar/lib/units/catalog.ts (UNIT_CATALOG) کپی شده، نه import شده، چون این
// اسکریپت در packages/core/database است و نباید به apps/bazaar وابسته شود (تنها
// نقطهٔ دیگری که همین مقادیر دارد migration 20261110000200_unit_table است — هر سه جا
// باید با هم عوض شوند اگر کاتالوگ روزی تغییر کرد). decimals به‌ازای بُعد: WEIGHT/VOLUME=۳، COUNT=۰.
const SYSTEM_UNITS: Array<{ code: string; name: string; dimension: UnitDimension; factorToBase: number; decimals: number }> = [
  { code: 'GRAM', name: 'گرم', dimension: 'WEIGHT', factorToBase: 1, decimals: 3 },
  { code: 'KILOGRAM', name: 'کیلوگرم', dimension: 'WEIGHT', factorToBase: 1_000, decimals: 3 },
  { code: 'TON', name: 'تن', dimension: 'WEIGHT', factorToBase: 1_000_000, decimals: 3 },
  { code: 'ML', name: 'میلی‌لیتر', dimension: 'VOLUME', factorToBase: 1, decimals: 3 },
  { code: 'CC', name: 'سی‌سی', dimension: 'VOLUME', factorToBase: 1, decimals: 3 },
  { code: 'LITER', name: 'لیتر', dimension: 'VOLUME', factorToBase: 1_000, decimals: 3 },
  { code: 'PIECE', name: 'عدد', dimension: 'COUNT', factorToBase: 1, decimals: 0 },
  { code: 'PAIR', name: 'جفت', dimension: 'COUNT', factorToBase: 2, decimals: 0 },
  { code: 'DOZEN', name: 'دوجین', dimension: 'COUNT', factorToBase: 12, decimals: 0 },
]

function generatePassword(length = 14): string {
  // بدون کاراکترهای شبیه‌به‌هم (I, l, 1, O, 0)
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let password = ''
  for (let i = 0; i < length; i++) password += charset[crypto.randomInt(charset.length)]
  return password
}

async function main() {
  const org = await db.organization.upsert({
    where: { slug: SLUG },
    update: {},
    create: {
      name: NAME,
      slug: SLUG,
      storeDisplayName: NAME,
      featureSponsor: FEATURE_SPONSOR,
      featureExhibition: FEATURE_EXHIBITION,
      featureCapital: FEATURE_CAPITAL,
    },
  })
  console.log(`✅ سازمان: ${org.name} (${org.slug}) — ${org.id}`)

  // بدون دسته و تأمین‌کننده هیچ محصولی قابل ثبت نیست: Product.categoryId و
  // Product.supplierId هر دو اجباری‌اند، و Category علاوه بر آن skuPrefix و
  // numericCode یکتا لازم دارد که از UI حدس‌زدنی نیست.
  if ((await db.category.count({ where: { organizationId: org.id } })) === 0) {
    await db.category.create({
      data: {
        organizationId: org.id,
        name: CATEGORY,
        slug: 'general',
        skuPrefix: CATEGORY_PREFIX,
        numericCode: 1,
      },
    })
    console.log(`   • دستهٔ اولیه: ${CATEGORY} (پیشوند SKU: ${CATEGORY_PREFIX})`)
  }

  if ((await db.supplier.count({ where: { organizationId: org.id } })) === 0) {
    await db.supplier.create({ data: { organizationId: org.id, name: SUPPLIER } })
    console.log(`   • تأمین‌کنندهٔ اولیه: ${SUPPLIER}`)
  }

  // فاز ۲۷ کارت ۰۳ (Q23=الف): همان گارد count()===0 بالا — واحدهای سیستمی فقط یک‌بار.
  if ((await db.unit.count({ where: { organizationId: org.id } })) === 0) {
    await db.unit.createMany({
      data: SYSTEM_UNITS.map((u) => ({
        organizationId: org.id,
        code: u.code,
        name: u.name,
        dimension: u.dimension,
        factorToBase: u.factorToBase,
        decimals: u.decimals,
        isSystem: true,
      })),
    })
    console.log(`   • نُه واحد سیستمی (Q23=الف)`)
  }

  const existingUser = await db.user.findUnique({ where: { email: ADMIN_EMAIL } })
  if (existingUser) {
    console.log(`ℹ️  کاربر ${ADMIN_EMAIL} از قبل وجود دارد — رمزش دست‌نخورده ماند.`)
    return
  }

  const password = process.env.TENANT_ADMIN_PASSWORD || generatePassword()
  await db.user.create({
    data: {
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      password: await bcrypt.hash(password, 10),
      role: Role.ADMIN, // ⚠️ عمداً ADMIN — بالای فایل توضیح داده شد
      organizationId: org.id,
      isActive: true,
    },
  })

  console.log('')
  console.log('═══════════════════════════════════════════════════')
  console.log(`  🔑 ادمین سازمان «${NAME}» ساخته شد — این پیام فقط همین یک‌بار است:`)
  console.log(`     email:    ${ADMIN_EMAIL}`)
  console.log(`     password: ${password}`)
  console.log(`     نقش:      ADMIN (فقط دادهٔ همین سازمان)`)
  console.log('═══════════════════════════════════════════════════')
  console.log('')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
