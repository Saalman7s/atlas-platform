// Source: apps/bazaar/app/api/products/route.ts (الگوی GET با محدودهٔ سازمان + جست‌وجو)
// جست‌وجوی کالا برای افزودن دستی به سبد /pos، وقتی اسکن ممکن نیست.
//
// ⚠️ باگ تا ۱۴۰۵/۰۶/۰۹: این‌جا `noBarcode: true` فیلتر می‌شد، یعنی فقط کالاهایی که
// **عمداً** «بدون بارکد» علامت خورده بودند پیدا می‌شدند. ولی حالت واقعی و شایع‌تر این
// است که کالا بارکد دارد و فقط اسکنش کار نمی‌کند: بارکد پاک شده، برچسب کنده شده،
// بارکدخوان آن یکی را نمی‌خواند، یا اصلاً هنوز بارکدش ثبت نشده (`noBarcode=false` و
// بدون هیچ ردیف barcodes). آن کالاها در جست‌وجو اصلاً نمی‌آمدند و اپراتور سر صندوق
// راهی برای فروششان نداشت.
//
// حالا همهٔ کالاهای فعال جست‌وجو می‌شوند و وضعیت بارکد هر کدام برگردانده می‌شود تا
// اپراتور بداند با چه چیزی طرف است.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { resolveEffectiveDiscount } from '@/lib/pricing/resolve-effective-discount'
import { getOrgCampaigns } from '@/lib/pricing/active-campaigns.server'
import { normalizeBarcode } from '@atlas/persian-text'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const q = req.nextUrl.searchParams.get('q')?.trim() ?? ''
  if (q.length < 1) return NextResponse.json({ success: true, data: [] })

  // اپراتور ممکن است نام بزند، یا SKU، یا حتی بارکدی که بارکدخوان نخوانده و دستی
  // تایپش می‌کند — هر سه باید کار کند. ارقام فارسی/عربی بارکد هم نرمال می‌شوند.
  const normalizedBarcode = normalizeBarcode(q)

  const items = await db.product.findMany({
    where: {
      organizationId,
      isActive: true,
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
        ...(normalizedBarcode
          ? [{ barcodes: { some: { barcode: { contains: normalizedBarcode } } } }]
          : []),
      ],
    },
    select: {
      id: true,
      name: true,
      sku: true,
      price: true,
      unit: true,
      // فیچر «واحد واقعی اندازه‌گیری»: فقط فرم فاکتور خرید از این استفاده می‌کند (برای
      // ورودی اعشاری و تبدیل به واحد پایه) — سمت /pos نادیده گرفته می‌شود، بدون تغییر رفتار.
      unitCode: true,
      discountPercent: true,
      categoryId: true,
      noBarcode: true,
      category: { select: { discountPercent: true, path: true } },
      // فقط برای این‌که بدانیم بارکد دارد یا نه — کل ردیف‌ها لازم نیست
      barcodes: { select: { id: true }, take: 1 },
    },
    // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: سقف ۲۵تایی قبلی برداشته شد — همهٔ نتایج برمی‌گردند و
    // فهرست کشویی زیرِ فیلد جست‌وجو (BarcodeScannerInput) خودش اسکرول می‌شود
    // (ScrollArea با max-h-72)، نه اینکه نتیجه‌ای بی‌صدا از فهرست بیفتد.
    orderBy: { name: 'asc' },
  })

  // پیش‌نمایش سبد — منبع حقیقت مبلغی همان resolveEffectiveDiscount سمت ثبت فاکتور است؛
  // این‌جا فقط درصد مؤثر برای نمایش/جمع سبد برمی‌گردد (docs/bazaar/features/price-campaigns.md)
  const campaigns = await getOrgCampaigns(organizationId)

  const data = items.map((item) => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    price: item.price,
    unit: item.unit,
    unitCode: item.unitCode,
    discountPercent: resolveEffectiveDiscount({
      productPrice: item.price,
      productDiscountPercent: item.discountPercent,
      categoryId: item.categoryId,
      categoryPath: item.category.path,
      categoryDiscountPercent: item.category.discountPercent ?? 0, // card 27: until card 06's fold
      campaigns,
    }).effectivePercent,
    /** «عمداً بدون بارکد» — با «بارکد دارد ولی هنوز ثبت نشده» فرق دارد */
    noBarcode: item.noBarcode,
    hasBarcode: item.barcodes.length > 0,
  }))

  return NextResponse.json({ success: true, data })
}
