// فاز ۱۹ پ۳ کارت ۱۸c بند ۲ — قیمت امروزِ یک کالا، با شناسهٔ محصول، برای صفحهٔ فروش.
//
// چرا این مسیر لازم بود: `/api/invoices/lookup` و `/api/pos/product-search` هر دو
// همین قیمت را برمی‌گردانند ولی هر دو با بارکد/نام جست‌وجو می‌کنند، نه با productId.
// وقتی اپراتور علامت اشانتیونِ یک قلمِ «ادامه‌دادهٔ» یک پیش‌فاکتور را برمی‌دارد، تنها
// چیزی که در دست دارد همان productId قلم است — نه بارکد (فاکتور بارکد را اسنپ‌شات
// نمی‌کند، `page.tsx` در بارگذاریِ «ادامه» آن را `null` می‌گذارد) و نه نامی که بشود
// باهاش جست‌وجوی متنی زد (ممکن است چند کالای هم‌نام باشد). پس یک مسیر تازه، فقط با id.
//
// 🔴 قیمت «راهِ میان‌بر» نیست — همان خط‌لولهٔ `POST /api/invoices` (ستون خام product.price
// + resolveEffectiveDiscount با کمپین‌های فعال سازمان)، تا سبد و فاکتورِ واقعی هیچ‌وقت
// از هم جدا نیفتند. گیت نقش این‌جا لازم نیست: هر دو نقش همین قیمت را همین‌الان توی
// `/api/pos/product-search` می‌بینند؛ تنها نقشی که این مسیر را صدا می‌زند مدیر است
// (کلید اشانتیون فقط برای او رندر می‌شود)، ولی خودِ endpoint روی هر سشن معتبر باز است.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { resolveEffectiveDiscount } from '@/lib/pricing/resolve-effective-discount'
import { getOrgCampaigns } from '@/lib/pricing/active-campaigns.server'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const productId = req.nextUrl.searchParams.get('productId')?.trim()
  if (!productId) return jsonError('شناسهٔ کالا الزامی است', 400)

  const [product, campaigns] = await Promise.all([
    db.product.findFirst({
      where: { id: productId, organizationId },
      include: { category: { select: { discountPercent: true, path: true } } },
    }),
    getOrgCampaigns(organizationId),
  ])

  if (!product || !product.isActive) {
    return jsonError('کالا یافت نشد', 404)
  }

  const discount = resolveEffectiveDiscount({
    productPrice: product.price,
    productDiscountPercent: product.discountPercent,
    categoryId: product.categoryId,
    categoryPath: product.category.path,
    categoryDiscountPercent: product.category.discountPercent ?? 0, // card 27: until card 06's fold
    campaigns,
    now: new Date(),
  })

  return NextResponse.json({
    success: true,
    data: {
      productId: product.id,
      unitPrice: product.price ?? 0,
      discountPercent: discount.effectivePercent,
    },
  })
}
