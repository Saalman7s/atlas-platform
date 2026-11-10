// فاز ۲۷ کارت ۰۲ (docs/bazaar/tasks/phase-27/cards/02.md): گزارش هم‌پیش‌وهم‌پس‌از
// migration ۲۰۲۶۱۱۱۰۰۰۰۱۰۰ («category_leaf_only») — «همان گزارشی که اعلامِ کارت
// است» (کارت §live installs). این فایل فقط می‌خواند — هیچ `UPDATE`، هیچ نوشتنی در
// هیچ مسیری ندارد.
//
// هر دو بار با همین فایل اجرا می‌شود:
//   - قبل از migration: همان شرط واجد‌شرطی («حداقل یک زیرگروه AND حداقل یک کالای
//     مستقیم») که migration استفاده می‌کند هنوز صادق است، پس گروه‌ها و کالاهایی که
//     قرار است منتقل شوند این‌جا لیست می‌شوند — این لیست همان چیزی است که ۰۴ باید
//     قبل از اجرای migration روی هر نصب ببیند.
//   - بعد از migration: کالاها دیگر مستقیم روی گروه پدر نیستند (به زیرگروه تازه
//     منتقل شدند)، پس همان شرط صفر ردیف برمی‌گرداند — تأیید اینکه migration تمام
//     گروه‌های واجد‌شرط را پوشش داده و idempotent است.
//
// الگوی نگهبان DB: rial-migration-report.ts (کارت ۰۲ فاز rial) — پیش‌فرض
// bazaar_p27_verify، برای هر DB دیگری (در نهایت یکی از سه نصب) عمداً باید
// ALLOW_DB=<همان‌نام> داده شود.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'

const DEFAULT_DB_NAME = 'bazaar_p27_verify'

function assertKnownDatabaseUrl(): string {
  const url = process.env.BAZAAR_DATABASE_URL
  if (!url) {
    console.error('🔴 BAZAAR_DATABASE_URL تنظیم نشده — این گزارش بدون آن اصلاً اجرا نمی‌شود.')
    process.exit(1)
  }
  let dbName: string
  try {
    dbName = new URL(url).pathname.replace(/^\//, '')
  } catch {
    console.error(`🔴 BAZAAR_DATABASE_URL نامعتبر است: ${url}`)
    process.exit(1)
  }
  const allowed = process.env.ALLOW_DB || DEFAULT_DB_NAME
  if (dbName !== allowed) {
    console.error(
      `🔴 رد شد: این گزارش فقط روی «${allowed}» اجازهٔ خوانده‌شدن دارد (دیتابیس درخواستی: «${dbName}»).\n` +
        `   برای یک دیتابیس دیگر عمداً ALLOW_DB=${dbName} بدهید — این گزارش چیزی نمی‌نویسد، پس` +
        '   ریسک واقعی فقط خواندن داده‌ی اشتباه و نتیجه‌گیری غلط است.',
    )
    process.exit(1)
  }
  return url
}

const DATABASE_URL = assertKnownDatabaseUrl()
const adapter = new PrismaPg({ connectionString: DATABASE_URL })
const db = new PrismaClient({ adapter })

type QualifyingGroup = {
  id: string
  organizationId: string
  organizationSlug: string
  name: string
  slug: string
}

type MovedItem = {
  sku: string
  name: string
}

async function main() {
  console.log('\n=== گزارش مهاجرت برگ‌سازی گروه — migration 20261110000100_category_leaf_only ===')
  console.log(`دیتابیس: ${new URL(DATABASE_URL).pathname.replace(/^\//, '')}\n`)

  // همان شرط دقیق migration.sql: حداقل یک زیرگروه AND حداقل یک کالای مستقیم.
  const qualifying = await db.$queryRawUnsafe<QualifyingGroup[]>(`
    SELECT p."id", p."organizationId", o."slug" AS "organizationSlug", p."name", p."slug"
    FROM "Category" p
    JOIN "Organization" o ON o."id" = p."organizationId"
    WHERE EXISTS (SELECT 1 FROM "Category" c WHERE c."parentId" = p."id")
      AND EXISTS (SELECT 1 FROM "Product" pr WHERE pr."categoryId" = p."id")
    ORDER BY o."slug", p."name"
  `)

  if (qualifying.length === 0) {
    console.log('✅ هیچ گروهی هم‌زمان کالای مستقیم و زیرگروه ندارد — چیزی برای مهاجرت نیست.')
    console.log('   (اگر این گزارش بعد از اجرای migration است، یعنی migration تمام شده و idempotent است.)\n')
    await db.$disconnect()
    return
  }

  console.log(`🔴 ${qualifying.length} گروه واجد شرط — هرکدام یک زیرگروه «— عمومی» می‌گیرد و کالاهایش منتقل می‌شوند:\n`)

  const byOrg = new Map<string, QualifyingGroup[]>()
  for (const g of qualifying) {
    const list = byOrg.get(g.organizationSlug) ?? []
    list.push(g)
    byOrg.set(g.organizationSlug, list)
  }

  let totalItems = 0
  for (const [orgSlug, groups] of byOrg) {
    console.log(`--- سازمان: ${orgSlug} ---`)
    for (const g of groups) {
      const newChildName = `${g.name} — عمومی`
      const items = await db.$queryRawUnsafe<MovedItem[]>(
        'SELECT "sku", "name" FROM "Product" WHERE "categoryId" = $1 ORDER BY "sku"',
        g.id,
      )
      totalItems += items.length
      console.log(`  گروه «${g.name}» (slug=${g.slug}) → زیرگروه تازه «${newChildName}»`)
      console.table(
        items.map((it) => ({ sku: it.sku, name: it.name, 'گروه قبل': g.name, 'گروه بعد': newChildName })),
      )
    }
  }

  console.log(`\nجمع: ${qualifying.length} گروه، ${totalItems} کالای منتقل‌شونده.\n`)
  await db.$disconnect()
}

main().catch(async (err) => {
  console.error('🔴 گزارش با خطا متوقف شد:', err)
  await db.$disconnect()
  process.exit(1)
})
