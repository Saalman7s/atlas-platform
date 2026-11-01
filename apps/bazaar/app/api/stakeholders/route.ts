// فاز ۱۷ گام ۴ (سند بند ۳-۴): ذی‌نفعان — شریک و سرمایه‌گذار.
//
// ⚠️ تلهٔ ۶-۸: سرمایه، آورده و سود فقط ADMIN/SUPER_ADMIN. اپراتور صندوق نباید ببیند
// چه کسی چقدر آورده. همهٔ متدهای این مسیر پشت `requireAdmin`‌اند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { sumRial } from '@/lib/money/decimal'

const createSchema = z.object({
  name: z.string().trim().min(1, 'نام ذی‌نفع الزامی است'),
  kind: z.enum(['PARTNER', 'INVESTOR']),
  managementSharePercent: z.number().int().min(0).max(100).optional(),
  title: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  userId: z.string().trim().nullable().optional(),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const includeInactive = req.nextUrl.searchParams.get('all') === '1'

  const items = await db.stakeholder.findMany({
    where: { organizationId, ...(includeInactive ? {} : { isActive: true }) },
    orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }],
  })

  // مانده سرمایهٔ هر ذی‌نفع = جمع همهٔ حرکت‌هایش (سند بخش ۲: دفتر حرکت، نه ردیف ثابت).
  // یک groupBy برای همه، نه یک کوئری per-ذی‌نفع.
  const sums = await db.capitalMove.groupBy({
    by: ['stakeholderId'],
    where: { organizationId },
    _sum: { amount: true },
  })
  const balanceById = new Map(sums.map((s) => [s.stakeholderId, sumRial(s._sum.amount)]))

  return NextResponse.json({
    success: true,
    data: {
      items: items.map((s) => ({ ...s, capitalBalance: balanceById.get(s.id) ?? 0 })),
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const existing = await db.stakeholder.findFirst({
    where: { organizationId, name: data.name },
    select: { id: true },
  })
  if (existing) return jsonError('ذی‌نفعی با این نام از قبل هست', 409)

  const userId = data.userId?.trim() || null
  if (userId) {
    const linked = await db.user.findFirst({ where: { id: userId, organizationId }, select: { id: true } })
    if (!linked) return jsonError('کاربر انتخاب‌شده در این سازمان یافت نشد', 404)
  }

  const stakeholder = await db.stakeholder.create({
    data: {
      organizationId,
      name: data.name,
      kind: data.kind,
      // سند بند ۳-۴: «برای INVESTOR همیشه ۰». اجبار سمت سرور، نه فقط مخفی‌کردن فیلد در
      // فرم — درصد مدیریتِ یک سرمایه‌گذار در گام ۵ مستقیم وارد فرمول تقسیم سود می‌شود.
      managementSharePercent: data.kind === 'INVESTOR' ? 0 : (data.managementSharePercent ?? 0),
      title: data.title?.trim() || null,
      phone: data.phone?.trim() || null,
      userId,
    },
  })

  return NextResponse.json({ success: true, data: { ...stakeholder, capitalBalance: 0 } }, { status: 201 })
}
