// فاز ۱۷ گام ۳ (سند بند ۳-۳): فرمول تولید — قالب قابل استفادهٔ مجدد.
//
// ⚠️ فرمول **اختیاری** است. سند صریح است: «می‌شود بدون فرمول هم تولید ثبت کرد.» تولید
// موردی («این دفعه ۳۰ کیلو کره داشتیم، همان را روغن کردیم») نباید مجبور به ساخت فرمول
// شود، وگرنه فهرست فرمول‌ها پر از ردیف‌های یک‌بارمصرف می‌شود و بی‌فایده.
//
// فرمول فقط **پیش‌فرض فرم** را پر می‌کند — مقدار واقعی مصرف و تولید همیشه دست کاربر است.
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
  // مثل /api/expense-categories: پیش‌فرض فقط فعال‌ها، `?all=1` برای صفحهٔ مدیریت
  const includeInactive = sp.get('all') === '1'

  const items = await db.recipe.findMany({
    where: {
      organizationId,
      ...(includeInactive ? {} : { isActive: true }),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' as const } },
              { outputProduct: { name: { contains: q, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    },
    include: RECIPE_INCLUDE,
    orderBy: { name: 'asc' },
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
    return jsonError('کالای خروجی نمی‌تواند هم‌زمان ورودی همان فرمول باشد', 422)
  }

  const duplicate = await db.recipe.findFirst({
    where: { organizationId, name: data.name },
    select: { id: true },
  })
  if (duplicate) return jsonError('فرمولی با این نام از قبل هست', 409)

  // فیچر «واحد واقعی اندازه‌گیری»: مقدارهای فرمول نسبت به واحد نمایش خودِ هر کالا وارد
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

  const recipe = await db.recipe.create({
    data: {
      organizationId,
      name: data.name,
      outputProductId: data.outputProductId,
      outputQty: outputConverted.qtyBase,
      isActive: data.isActive ?? true,
      note: data.note?.trim() || null,
      createdById: user.id,
      inputs: { create: convertedInputs },
    },
    include: RECIPE_INCLUDE,
  })

  return NextResponse.json({ success: true, data: recipe }, { status: 201 })
}
