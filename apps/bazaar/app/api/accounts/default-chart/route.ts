// فاز ۲۴ گام ۱ / کارت ۵ — اقدام «ایجاد کدینگ پیش‌فرض».
// بند «مهم» ۱ کارت: کدینگ پیش‌فرض دادهٔ نمونه نیست — با کلیک صریح کاربر و در یک
// تراکنش نوشته می‌شود، هرگز در migration/seed خودکار (تلهٔ ۶ + قاعدهٔ ۴ بالای pack).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { buildDefaultChart } from '@/lib/accounting/default-coding'
import { defaultChartRequestSchema } from '../../../(protected)/accounting/chart-of-accounts/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

/** ت۶ بند «مهم» ۴ کارت — چهار بُعد پایه که هر سازمان با کدینگ پیش‌فرض واقعی لازم دارد. */
const BASE_SUBSIDIARY_TYPES: Array<{ key: string; name: string }> = [
  { key: 'CUSTOMER', name: 'مشتری' },
  { key: 'SUPPLIER', name: 'تأمین‌کننده' },
  { key: 'STAFF', name: 'پرسنل' },
  { key: 'PROJECT', name: 'پروژه' },
]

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

  const parsed = defaultChartRequestSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const { variant } = parsed.data

  // «فقط وقتی سازمان هیچ حسابی ندارد فعال است — دوباره‌زدنش نباید درخت موجود را
  // دوبرابر کند» (بند «مهم» ۱ کارت). گارد سمت سرور، نه فقط UI که با state قدیمی رفرش‌نشده گول می‌خورد.
  const existingCount = await db.account.count({ where: { organizationId } })
  if (existingCount > 0) {
    return jsonError('این سازمان قبلاً سرفصل حساب دارد — برای ساخت دوبارهٔ کدینگ پیش‌فرض باید همهٔ حساب‌های موجود حذف شوند', 409)
  }

  const { rows, levelWidths } = buildDefaultChart(variant)
  void levelWidths // عرض کد خودش در سطر ذخیره نمی‌شود؛ از parentCode/level استخراج می‌شود

  try {
    const result = await db.$transaction(
      async (tx) => {
        const codeToId = new Map<string, string>()

        for (const row of rows) {
          const parentId = row.parentCode ? codeToId.get(row.parentCode) : null
          if (row.parentCode && !parentId) {
            // نباید هرگز رخ دهد چون کارت ۲ پیوستگی parentCode را با vitest اثبات کرده
            // (رد یتیم/فرزند بی‌گره) — ولی اگر رخ داد، کل تراکنش را برمی‌گردانیم نه نیمه‌کاره.
            throw new Error(`کدینگ پیش‌فرض ناسازگار است: والد «${row.parentCode}» برای «${row.code}» پیدا نشد`)
          }
          const created = await tx.account.create({
            data: {
              organizationId,
              code: row.code,
              name: row.name,
              level: row.level,
              nature: row.nature,
              parentId: parentId ?? null,
              systemKey: row.systemKey ?? null,
            },
          })
          codeToId.set(row.code, created.id)
        }

        let subsidiaryTypesCreated = 0
        for (const type of BASE_SUBSIDIARY_TYPES) {
          const existingType = await tx.subsidiaryType.findFirst({ where: { organizationId, key: type.key } })
          if (existingType) continue
          await tx.subsidiaryType.create({ data: { organizationId, key: type.key, name: type.name } })
          subsidiaryTypesCreated += 1
        }

        await tx.organization.update({ where: { id: organizationId }, data: { chartVariant: variant } })

        return { accountsCreated: rows.length, subsidiaryTypesCreated }
      },
      { timeout: 30_000, maxWait: 10_000 },
    )

    return NextResponse.json({
      success: true,
      data: { variant, accountsCreated: result.accountsCreated, subsidiaryTypesCreated: result.subsidiaryTypesCreated },
    })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('برخورد یکتایی هنگام ساخت کدینگ پیش‌فرض — دوباره تلاش کنید', 409)
    }
    throw error
  }
}
