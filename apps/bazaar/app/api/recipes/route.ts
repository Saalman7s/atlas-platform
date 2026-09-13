// بازطراحی ۱۴۰۵/۰۶/۱۹ (سند بند ۳-۳): ترکیب محصول — ویژگی خودِ محصول، نه سند مستقل.
//
// ⚠️ ترکیب **اختیاری** است. سند صریح است: «می‌شود بدون ترکیب هم تولید ثبت کرد.» تولید
// موردی («این دفعه ۳۰ کیلو کره داشتیم، همان را روغن کردیم») نباید مجبور به تعریف ترکیب
// شود.
//
// ترکیب فقط **پیش‌فرض فرم تولید** را پر می‌کند — مقدار واقعی مصرف و تولید همیشه دست
// کاربر است. برای فهرست محصولات + وضعیت ترکیب، `/api/products/composition` را ببین.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { recipeCreateSchema } from '../production-orders/validation'
import { RECIPE_INCLUDE } from '@/lib/production/recipe-include'
import { convertDisplayQty } from '@/lib/units/convert-request-qty'


export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const q = (sp.get('q') ?? '').trim()
  // فرم تولید: «این محصول ترکیب دارد؟» — با یکتایی روی outputProductId حداکثر یک
  // ردیف برمی‌گردد.
  const outputProductId = sp.get('outputProductId')?.trim() || undefined

  const items = await db.recipe.findMany({
    where: {
      organizationId,
      ...(outputProductId ? { outputProductId } : {}),
      ...(q
        ? { outputProduct: { name: { contains: q, mode: 'insensitive' as const } } }
        : {}),
    },
    include: RECIPE_INCLUDE,
    orderBy: { outputProduct: { name: 'asc' } },
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  // مرز چندمستأجری: organizationId همیشه از سشن، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = recipeCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const productIds = [...new Set([data.outputProductId, ...data.inputs.map((i) => i.productId)])]
  const products = await db.product.findMany({
    where: { id: { in: productIds }, organizationId },
    select: { id: true, name: true, unitCode: true },
  })
  if (products.length !== productIds.length) return jsonError('یکی از کالاها یافت نشد', 404)
  const productById = new Map(products.map((p) => [p.id, p]))

  // همان دلیل سند تولید: `StockMove` مثبت و منفی روی یک کالا همدیگر را خنثی می‌کنند و
  // بهای خروجی به خودش ارجاع می‌دهد.
  if (data.inputs.some((i) => i.productId === data.outputProductId)) {
    return jsonError('کالای خروجی نمی‌تواند هم‌زمان ورودی همان ترکیب باشد', 422)
  }

  // بازطراحی ۱۴۰۵/۰۶/۱۹: هر محصول حداکثر یک ترکیب دارد (تست پذیرش ۴) — یکتایی روی
  // outputProductId، نه نام.
  const duplicate = await db.recipe.findFirst({
    where: { organizationId, outputProductId: data.outputProductId },
    select: { id: true },
  })
  if (duplicate) {
    return jsonError(
      `کالای «${productById.get(data.outputProductId)?.name}» از قبل ترکیب دارد — به‌جای ثبت جدید، همان را ویرایش کنید`,
      409,
    )
  }

  // فیچر «واحد واقعی اندازه‌گیری»: مقدارهای ترکیب نسبت به واحد نمایش خودِ هر کالا وارد
  // شده‌اند و پیش از ذخیره به واحد پایه تبدیل می‌شوند — دقیقاً مثل سند تولید.
  const outputProduct = productById.get(data.outputProductId)!
  const outputConverted = convertDisplayQty(data.outputQty, outputProduct.unitCode)
  if (!outputConverted.ok) return jsonError(`مقدار خروجی استاندارد: ${outputConverted.error}`, 422)

  const convertedInputs: Array<{ productId: string; qty: number }> = []
  for (const input of data.inputs) {
    const product = productById.get(input.productId)!
    const converted = convertDisplayQty(input.qty, product.unitCode)
    if (!converted.ok) return jsonError(`کالای «${product.name}»: ${converted.error}`, 422)
    convertedInputs.push({ productId: input.productId, qty: converted.qtyBase })
  }

  let recipe
  try {
    recipe = await db.recipe.create({
      data: {
        organizationId,
        name: outputProduct.name,
        outputProductId: data.outputProductId,
        outputQty: outputConverted.qtyBase,
        note: data.note?.trim() || null,
        createdById: user.id,
        inputs: { create: convertedInputs },
      },
      include: RECIPE_INCLUDE,
    })
  } catch (err) {
    // مسابقهٔ همزمانی روی همان محصول — همان پیام روشن، نه خطای خام دیتابیس
    if ((err as { code?: string }).code === 'P2002') {
      return jsonError(
        `کالای «${outputProduct.name}» از قبل ترکیب دارد — به‌جای ثبت جدید، همان را ویرایش کنید`,
        409,
      )
    }
    throw err
  }

  return NextResponse.json({ success: true, data: recipe }, { status: 201 })
}
