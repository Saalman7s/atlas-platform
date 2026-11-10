// فاز ۱۳ — مدیریت سازمان‌ها (مستأجرها). فقط SUPER_ADMIN.
//
// منطق ساخت سازمان از packages/core/database/prisma/bazaar/add-tenant.ts کپی شده —
// همان اسکریپت CLI که تا امروز تنها راهِ افزودن مستأجر بود (بدون دسته و تأمین‌کننده
// هیچ محصولی قابل ثبت نیست، چون Product.categoryId/supplierId اجباری‌اند و Category
// به skuPrefix/numericCode یکتا نیاز دارد که از UI حدس‌زدنی نیست).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db, Role } from '@/lib/db'
import { jsonError, requireSession, requireSuperAdmin, slugify } from '@/lib/api-helpers'
import { computeCategoryPath } from '../categories/path'

const orgSelect = {
  id: true,
  name: true,
  slug: true,
  isActive: true,
  featureSponsor: true,
  featureExhibition: true,
  featureCapital: true,
  createdAt: true,
} as const

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  const items = await db.organization.findMany({
    select: orgSelect,
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json({ success: true, data: items })
}

const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'نام سازمان حداقل ۲ کاراکتر'),
  adminName: z.string().trim().min(2, 'نام مدیر حداقل ۲ کاراکتر'),
  adminEmail: z.string().email('ایمیل نامعتبر'),
  adminPassword: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر'),
  featureSponsor: z.boolean().optional().default(false),
  featureExhibition: z.boolean().optional().default(false),
  featureCapital: z.boolean().optional().default(false),
  categoryName: z.string().trim().min(1).optional().default('عمومی'),
  categorySkuPrefix: z.string().trim().min(1).optional().default('عمومی'),
  supplierName: z.string().trim().min(1).optional().default('تأمین‌کنندهٔ عمومی'),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = createOrgSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const existingUser = await db.user.findFirst({
    where: { OR: [{ email: data.adminEmail }] },
    select: { id: true },
  })
  if (existingUser) return jsonError('ایمیل مدیر قبلاً برای کاربر دیگری ثبت شده است', 409)

  const baseSlug = slugify(data.name)
  let slug = baseSlug
  let suffix = 2
  // اسلاگ باید یکتا باشد؛ نام‌های فارسی هم‌ارز می‌توانند به یک اسلاگ ASCII برسند
  while (await db.organization.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix++}`
  }

  const bcrypt = await import('bcryptjs')
  const hashedPassword = await bcrypt.hash(data.adminPassword, 10)

  const created = await db.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: data.name,
        slug,
        storeDisplayName: data.name,
        featureSponsor: data.featureSponsor,
        featureExhibition: data.featureExhibition,
        featureCapital: data.featureCapital,
      },
      select: orgSelect,
    })

    // کارت ۲۷ — دستهٔ پیش‌فرض سازمان همیشه ریشه است؛ path/depth مثل path.ts
    const defaultCategoryPath = await computeCategoryPath(tx, null)
    await tx.category.create({
      data: {
        ...defaultCategoryPath,
        organizationId: org.id,
        name: data.categoryName,
        slug: 'general',
        skuPrefix: data.categorySkuPrefix,
        numericCode: 1,
      },
    })

    await tx.supplier.create({
      data: { organizationId: org.id, name: data.supplierName },
    })

    await tx.user.create({
      data: {
        email: data.adminEmail,
        name: data.adminName,
        password: hashedPassword,
        role: Role.ADMIN, // ⚠️ عمداً ADMIN نه SUPER_ADMIN — همان دلیل add-tenant.ts
        organizationId: org.id,
        isActive: true,
      },
    })

    return org
  })

  console.log('[organizations] ایجاد سازمان', { by: user.id, org: created.id, slug: created.slug, at: new Date().toISOString() })

  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
