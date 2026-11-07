// بازگرداندن قیمت پایهٔ ۳۳ کالای جشنوارهٔ افتتاحیهٔ سازمان «آوین» (اسلاگ aaween).
//
// مسئله: چون تا امروز راهی برای «کمپین قیمت جشنواره» نبود، قیمت تبلیغ‌شدهٔ جشنواره مستقیم
// در Product.price نوشته شده بود — یعنی قیمت پایه گم شده. این اسکریپت Product.price هر
// ۳۳ کالا را به قیمت پایه برمی‌گرداند؛ کمپین («جشنوارهٔ افتتاحیه»، ۲۰٪ + گرد به ۵٬۰۰۰ −
// ۱٬۰۰۰، docs/bazaar/features/price-campaigns.md) از همان قیمت پایه دوباره قیمت جشنواره را
// می‌سازد — یعنی مشتری همان عدد قبلی را می‌بیند، ولی حالا فیش تخفیف را هم نشان می‌دهد.
//
// ⚠️ «کلوچه قندی دوقلو» (۱۹۰٬۰۰۰) عمداً در این فهرست نیست — قیمت پایه‌اش معلوم نیست.
//
// 🔴 کارت ۱۶ (ریال، ۱۴۰۵/۰۸/۱۱): همهٔ ۳۳ قیمت پایه/جشنواره زیر و دو پارامتر کمپین
// (roundStep، charmDelta) اینجا ×۱۰ شدند — این اعداد حالا **ریال**اند، نه تومان. کارت ۰۲
// همین پک همین مهاجرت را از قبل روی خودِ دیتابیس (ستون Product.price) زده؛ یعنی اگر این
// اسکریپت روزی اجرا شود، نباید *قبلش* دوباره یک تبدیل ۱۰ برابری دیگر روی دیتابیس زده شود —
// این فایل و دیتابیس باید همزمان، فقط یک‌بار، ریالی باشند.
//
// 🔴 اجرا نشده — به تصمیم سعید. پیش از اجرا:
//   ۱. کمپین «جشنوارهٔ افتتاحیه» را از صفحهٔ /price-campaigns بسازید (percent=20,
//      roundStep=50000, charmDelta=10000, startsAt=تاریخ واقعی شروع جشنواره، دامنه: خالی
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
  ['روغن زرد گاوی اعلاء ۶۷۰ گرمی', 8_100_000, 6_490_000],
  ['روغن زرد گاوی اعلاء ۱ کیلوگرمی', 11_700_000, 9_340_000],
  ['روغن آفتابگردان ۱ لیتری', 8_900_000, 7_090_000],
  ['روغن زیتون خالص بی‌بو ۱ لیتری', 8_900_000, 7_090_000],
  ['روغن کنجد ۱ لیتری', 10_400_000, 8_290_000],
  ['شیره انگور ۶۵۰ گرمی', 2_400_000, 1_890_000],
  ['شیره خرما ۶۵۰ گرمی', 2_400_000, 1_890_000],
  ['شیره توت ۶۵۰ گرمی', 2_400_000, 1_890_000],
  ['سه شیره (انگور، خرما، توت) ۶۵۰ گرمی', 2_800_000, 2_240_000],
  ['شیره نبات اصل ۱ کیلوگرمی', 1_800_000, 1_440_000],
  ['رب انار و آلوچه ۴۵۰ گرمی', 1_900_000, 1_490_000],
  ['ارده کنجد دو آتشه ۵۰۰ گرمی', 4_800_000, 3_840_000],
  ['عسل طبیعی بهاره ۱ کیلوگرمی', 6_900_000, 5_490_000],
  ['عسل طبیعی با موم ۵۰۰ گرمی', 3_900_000, 3_090_000],
  ['کلوچه قندی ۴۷۰ گرمی', 1_850_000, 1_490_000],
  ['کلوچه قندی ۲۳۰ گرمی', 990_000, 790_000],
  ['کلوچه شکلاتی ۴۷۰ گرمی', 1_950_000, 1_540_000],
  ['کلوچه نارگیلی ۴۷۰ گرمی', 2_150_000, 1_690_000],
  ['کلوچه کنجدی ۴۷۰ گرمی', 2_050_000, 1_640_000],
  ['کلوچه گردویی کنجدی ۴۷۰ گرمی', 2_450_000, 1_940_000],
  ['کلوچه زنجبیلی ۴۷۰ گرمی', 1_850_000, 1_490_000],
  ['کلوچه زنجبیلی ۲۳۰ گرمی', 990_000, 790_000],
  ['کلوچه کشمشی ۴۷۰ گرمی', 2_150_000, 1_690_000],
  ['کلوچه کشمشی ۲۳۰ گرمی', 1_150_000, 890_000],
  ['کلوچه خرمایی', 1_250_000, 990_000],
  ['نخودی', 3_350_000, 2_690_000],
  ['قره‌قوروت شتر ۱۵۰ گرمی', 950_000, 740_000],
  ['قره‌قوروت سه‌رنگ گاوی ۱۲۰ گرمی', 550_000, 440_000],
  ['کنجد خام', 1_350_000, 1_090_000],
  ['خرما پیارم ۵۰۰ گرمی', 3_700_000, 2_940_000],
  ['پر گل محمدی ۱۵ گرمی', 390_000, 290_000],
  ['چای کوهی ۱۰ گرمی', 250_000, 190_000],
  ['زیره سیاه ۵۰ گرمی', 1_290_000, 1_040_000],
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
