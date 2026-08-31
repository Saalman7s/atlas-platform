// Production bootstrap — creates the initial organization and SUPER_ADMIN account
// with a randomly generated password if no SUPER_ADMIN exists yet. Idempotent:
// safe to run on every container start, never touches an existing SUPER_ADMIN or
// resets its password. Runs as plain CommonJS (no tsx) since the prod runtime
// image does not ship a TS toolchain.
//
// ۱۴۰۵/۰۶/۰۹ — پارامتری شد. تا الان نام سازمان («آتیلیس»)، اسلاگ، و ایمیل ادمین در
// همین فایل ثابت بودند؛ نصب دوم روی یک فروشگاه دیگر یعنی ویرایش کد. حالا همه از
// متغیر محیطی می‌آیند و پیش‌فرض‌ها دقیقاً همان مقادیر قبلی‌اند، پس نصب موجود (تعاونی)
// هیچ تغییری نمی‌بیند.
//
// متغیرها:
//   BAZAAR_ORG_NAME           نام سازمان            (پیش‌فرض: آتیلیس)
//   BAZAAR_ORG_SLUG           اسلاگ یکتا            (پیش‌فرض: aatilis)
//   BAZAAR_ADMIN_EMAIL        ایمیل ادمین اولیه     (پیش‌فرض: admin@bazaar.aatilis.ir)
//   BAZAAR_ADMIN_PASSWORD     رمز دلخواه            (پیش‌فرض: تصادفی و چاپ‌شده در لاگ)
//   BAZAAR_ADMIN_NAME         نام نمایشی ادمین      (پیش‌فرض: Admin)
//   BAZAAR_FEATURE_SPONSOR    «0» یعنی طرح شرکت پشتیبان خاموش
//   BAZAAR_FEATURE_EXHIBITION «0» یعنی ماژول نمایشگاه خاموش
//   BAZAAR_SEED_CATEGORY      نام دستهٔ اولیه       (پیش‌فرض: عمومی)
//   BAZAAR_SEED_SUPPLIER      نام تأمین‌کنندهٔ اولیه (پیش‌فرض: تأمین‌کنندهٔ عمومی)
const { PrismaClient, Role } = require('@prisma/bazaar-client')
const { PrismaPg } = require('@prisma/adapter-pg')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')

const adapter = new PrismaPg({ connectionString: process.env.BAZAAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

const ORG_NAME = process.env.BAZAAR_ORG_NAME || 'آتیلیس'
const ORG_SLUG = process.env.BAZAAR_ORG_SLUG || 'aatilis'
const ADMIN_EMAIL = process.env.BAZAAR_ADMIN_EMAIL || 'admin@bazaar.aatilis.ir'
const ADMIN_NAME = process.env.BAZAAR_ADMIN_NAME || 'Admin'
const FEATURE_SPONSOR = process.env.BAZAAR_FEATURE_SPONSOR !== '0'
const FEATURE_EXHIBITION = process.env.BAZAAR_FEATURE_EXHIBITION !== '0'
const SEED_CATEGORY = process.env.BAZAAR_SEED_CATEGORY || 'عمومی'
const SEED_SUPPLIER = process.env.BAZAAR_SEED_SUPPLIER || 'تأمین‌کنندهٔ عمومی'

function generatePassword(length = 14) {
  // excludes visually ambiguous chars (I, l, 1, O, 0)
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += charset[crypto.randomInt(charset.length)]
  }
  return password
}

/**
 * ⚠️ بدون این، فروشگاه تازه از همان اول بلااستفاده است.
 * `Product.categoryId` و `Product.supplierId` هر دو اجباری‌اند، پس تا وقتی دست‌کم یک
 * دسته و یک تأمین‌کننده وجود نداشته باشد هیچ محصولی قابل ثبت نیست. `Category` هم
 * `skuPrefix` و `numericCode` یکتا لازم دارد که از UI حدس‌زدنی نیست.
 */
async function ensureStarterData(organizationId) {
  const categoryCount = await db.category.count({ where: { organizationId } })
  if (categoryCount === 0) {
    await db.category.create({
      data: {
        organizationId,
        name: SEED_CATEGORY,
        slug: 'general',
        skuPrefix: 'عمومی',
        numericCode: 1,
      },
    })
    console.log(`   • دستهٔ اولیه ساخته شد: ${SEED_CATEGORY}`)
  }

  const supplierCount = await db.supplier.count({ where: { organizationId } })
  if (supplierCount === 0) {
    await db.supplier.create({ data: { organizationId, name: SEED_SUPPLIER } })
    console.log(`   • تأمین‌کنندهٔ اولیه ساخته شد: ${SEED_SUPPLIER}`)
  }
}

async function main() {
  const existing = await db.user.findFirst({ where: { role: Role.SUPER_ADMIN } })
  if (existing) {
    console.log(`✅ SuperAdmin از قبل موجود است (${existing.email}) — bootstrap نادیده گرفته شد.`)
    // حتی روی نصب موجود هم مطمئن می‌شویم دسته/تأمین‌کننده هست — بی‌ضرر و idempotent
    if (existing.organizationId) await ensureStarterData(existing.organizationId)
    return
  }

  const org = await db.organization.upsert({
    where: { slug: ORG_SLUG },
    update: {},
    create: {
      name: ORG_NAME,
      slug: ORG_SLUG,
      storeDisplayName: ORG_NAME,
      featureSponsor: FEATURE_SPONSOR,
      featureExhibition: FEATURE_EXHIBITION,
    },
  })

  const password = process.env.BAZAAR_ADMIN_PASSWORD || generatePassword()
  const passwordHash = await bcrypt.hash(password, 10)

  await db.user.create({
    data: {
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      password: passwordHash,
      role: Role.SUPER_ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  await ensureStarterData(org.id)

  console.log('')
  console.log('═══════════════════════════════════════════════════')
  console.log('  🔑 SuperAdmin اولیه ساخته شد — این پیام فقط همین یک‌بار نمایش داده می‌شود:')
  console.log(`     سازمان: ${ORG_NAME} (${ORG_SLUG})`)
  console.log(`     email: ${ADMIN_EMAIL}`)
  console.log(`     password: ${password}`)
  console.log(`     طرح شرکت پشتیبان: ${FEATURE_SPONSOR ? 'روشن' : 'خاموش'}`)
  console.log(`     ماژول نمایشگاه: ${FEATURE_EXHIBITION ? 'روشن' : 'خاموش'}`)
  console.log('  همین حالا این پسورد را در جای امنی ذخیره کنید.')
  console.log('═══════════════════════════════════════════════════')
  console.log('')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
