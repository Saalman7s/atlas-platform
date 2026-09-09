// بازگرداندن قیمت پایهٔ ۳۳ کالای جشنوارهٔ افتتاحیهٔ سازمان «آوین» (اسلاگ aaween).
//
// مسئله: چون تا امروز راهی برای «کمپین قیمت جشنواره» نبود، قیمت تبلیغ‌شدهٔ جشنواره مستقیم
// در Product.price نوشته شده بود — یعنی قیمت پایه گم شده. این اسکریپت Product.price هر
// ۳۳ کالا را به قیمت پایه برمی‌گرداند؛ کمپین («جشنوارهٔ افتتاحیه»، ۲۰٪ + گرد به ۵٬۰۰۰ −
// ۱٬۰۰۰، docs/bazaar/features/price-campaigns.md) از همان قیمت پایه دوباره قیمت جشنواره را
// می‌سازد — یعنی مشتری همان عدد قبلی را می‌بیند، ولی حالا فیش تخفیف را هم نشان می‌دهد.
//
// ⚠️ «کلوچه قندی دوقلو» (۱۹٬۰۰۰) عمداً در این فهرست نیست — قیمت پایه‌اش معلوم نیست.
//
// 🔴 اجرا نشده — به تصمیم سعید. پیش از اجرا:
//   ۱. کمپین «جشنوارهٔ افتتاحیه» را از صفحهٔ /price-campaigns بسازید (percent=20,
//      roundStep=5000, charmDelta=1000, startsAt=تاریخ واقعی شروع جشنواره، دامنه: خالی
//      یا دسته‌های مربوط)، یا با POST به /api/price-campaigns.
//   ۲. اول DRY RUN (پیش‌فرض) را اجرا کنید — فقط چاپ می‌کند، چیزی نمی‌نویسد:
//        BAZAAR_DATABASE_URL=... TENANT_SLUG=aaween \
//        pnpm --filter @atlas/database db:restore-aaween-avin-prices:bazaar
//   ۳. اگر خروجی درست بود (هر ۳۳ ردیف پیدا شد و قیمت فعلی‌شان با ستون «جشنواره» زیر
//      یکی بود)، با APPLY=1 واقعاً بنویسید:
//        BAZAAR_DATABASE_URL=... TENANT_SLUG=aaween APPLY=1 \
//        pnpm --filter @atlas/database db:restore-aaween-avin-prices:bazaar
//
// اگر نام یک کالا در دیتابیس دقیقاً با ستون «نام» زیر یکی نبود (فاصله/نیم‌فاصله/رقم
// فارسی-عربی فرق کند)، آن ردیف «یافت نشد» چاپ می‌شود و به هیچ‌چیز دست نمی‌زند — دستی
// تطبیق بدهید (نام دقیق را در جدول زیر اصلاح کنید) و دوباره اجرا کنید.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'

const adapter = new PrismaPg({ connectionString: process.env.BAZAAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

const TENANT_SLUG = process.env.TENANT_SLUG || 'aaween'
const APPLY = process.env.APPLY === '1'

// نام (دقیقاً مطابق Product.name) → [قیمت پایه، قیمت جشنواره — فقط برای راستی‌آزمایی]
const ROWS: [string, number, number][] = [
  ['روغن زرد گاوی اعلاء ۶۷۰ گرمی', 810_000, 649_000],
  ['روغن زرد گاوی اعلاء ۱ کیلوگرمی', 1_170_000, 934_000],
  ['روغن آفتابگردان ۱ لیتری', 890_000, 709_000],
  ['روغن زیتون خالص بی‌بو ۱ لیتری', 890_000, 709_000],
  ['روغن کنجد ۱ لیتری', 1_040_000, 829_000],
  ['شیره انگور ۶۵۰ گرمی', 240_000, 189_000],
  ['شیره خرما ۶۵۰ گرمی', 240_000, 189_000],
  ['شیره توت ۶۵۰ گرمی', 240_000, 189_000],
  ['سه شیره (انگور، خرما، توت) ۶۵۰ گرمی', 280_000, 224_000],
  ['شیره نبات اصل ۱ کیلوگرمی', 180_000, 144_000],
  ['رب انار و آلوچه ۴۵۰ گرمی', 190_000, 149_000],
  ['ارده کنجد دو آتشه ۵۰۰ گرمی', 480_000, 384_000],
  ['عسل طبیعی بهاره ۱ کیلوگرمی', 690_000, 549_000],
  ['عسل طبیعی با موم ۵۰۰ گرمی', 390_000, 309_000],
  ['کلوچه قندی ۴۷۰ گرمی', 185_000, 149_000],
  ['کلوچه قندی ۲۳۰ گرمی', 99_000, 79_000],
  ['کلوچه شکلاتی ۴۷۰ گرمی', 195_000, 154_000],
  ['کلوچه نارگیلی ۴۷۰ گرمی', 215_000, 169_000],
  ['کلوچه کنجدی ۴۷۰ گرمی', 205_000, 164_000],
  ['کلوچه گردویی کنجدی ۴۷۰ گرمی', 245_000, 194_000],
  ['کلوچه زنجبیلی ۴۷۰ گرمی', 185_000, 149_000],
  ['کلوچه زنجبیلی ۲۳۰ گرمی', 99_000, 79_000],
  ['کلوچه کشمشی ۴۷۰ گرمی', 215_000, 169_000],
  ['کلوچه کشمشی ۲۳۰ گرمی', 115_000, 89_000],
  ['کلوچه خرمایی', 125_000, 99_000],
  ['نخودی', 335_000, 269_000],
  ['قره‌قوروت شتر ۱۵۰ گرمی', 95_000, 74_000],
  ['قره‌قوروت سه‌رنگ گاوی ۱۲۰ گرمی', 55_000, 44_000],
  ['کنجد خام', 135_000, 109_000],
  ['خرما پیارم ۵۰۰ گرمی', 370_000, 294_000],
  ['پر گل محمدی ۱۵ گرمی', 39_000, 29_000],
  ['چای کوهی ۱۰ گرمی', 25_000, 19_000],
  ['زیره سیاه ۵۰ گرمی', 129_000, 104_000],
]
async function main() {
  const org = await db.organization.findUnique({ where: { slug: TENANT_SLUG } })
  if (!org) throw new Error(`سازمانی با اسلاگ «${TENANT_SLUG}» یافت نشد`)

  console.log(`${APPLY ? '🔴 اجرای واقعی' : '🔎 DRY RUN (چیزی نوشته نمی‌شود)'} — سازمان: ${org.name} (${org.id})`)
  console.log('')

  let found = 0
  let mismatched = 0
  let missing = 0

  for (const [name, basePrice, festivalPrice] of ROWS) {
    const product = await db.product.findFirst({ where: { organizationId: org.id, name } })
    if (!product) {
      console.log(`❌ یافت نشد: «${name}»`)
      missing++
      continue
    }
    found++
    const currentMatchesFestival = product.price === festivalPrice
    const currentMatchesBase = product.price === basePrice
    const flag = currentMatchesFestival ? '' : currentMatchesBase ? ' (از قبل پایه است)' : ' ⚠️ قیمت فعلی با هیچ‌کدام یکی نیست'
    if (!currentMatchesFestival && !currentMatchesBase) mismatched++
    console.log(
      `${currentMatchesFestival ? '✅' : 'ℹ️ '} ${name}: فعلی=${product.price ?? '—'} → پایه=${basePrice}${flag}`,
    )

    if (APPLY && product.price !== basePrice) {
      await db.product.update({ where: { id: product.id }, data: { price: basePrice } })
    }
  }

  console.log('')
  console.log(`جمع: ${found}/${ROWS.length} پیدا شد، ${missing} یافت نشد، ${mismatched} قیمت فعلی‌شان با جدول نمی‌خواند.`)
  if (!APPLY) {
    console.log('این DRY RUN بود — چیزی نوشته نشد. برای نوشتن واقعی با APPLY=1 دوباره اجرا کنید.')
  } else {
    console.log('✅ قیمت پایهٔ کالاهای پیداشده نوشته شد.')
  }
  if (missing > 0) {
    console.log(`⚠️ ${missing} کالا یافت نشد — نام‌شان را با Product.name واقعی تطبیق دهید و دوباره اجرا کنید.`)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
