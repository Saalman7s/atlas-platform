// Source pattern: apps/etebar/app/api/upload/route.ts (FormData → guard → Buffer → S3) +
// apps/bazaar/app/api/products/[id]/route.ts (مرز organizationId). کارت ۱۴.
//
// آپلود/حذف تصویر یک کالا. عمداً مسیر جدا از `PATCH /api/products/[id]` (کارت ۱۲) —
// آن route اصلاً `imageKey` نمی‌پذیرد؛ نوشتن تصویر فقط از این‌جا ممکن است.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { deleteImage, ImageValidationError, uploadImage } from '@/lib/images/upload-image.server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const deny = requireAdmin(user)
  if (deny) return deny

  const { id } = await params
  const existing = await db.product.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('کالا یافت نشد', 404)

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return jsonError('فایل ارسال نشده است', 400)

  let key: string
  try {
    key = await uploadImage({ organizationId, kind: 'product', entityId: id, file })
  } catch (error) {
    if (error instanceof ImageValidationError) return jsonError(error.message, 422)
    console.error('Product image upload error:', error)
    return jsonError('خطا در آپلود تصویر', 500)
  }

  const previousKey = existing.imageKey
  const product = await db.product.update({ where: { id }, data: { imageKey: key } })

  // حذف شیء قبلی فقط **بعد از** موفقیت به‌روزرسانی ردیف — اگر update شکست می‌خورد،
  // شیء تازه‌آپلودشده یتیم می‌ماند (قابل‌جمع‌آوری بعدی) ولی تصویر قبلی هرگز بی‌برگشت
  // از دست نمی‌رود. شکست حذف فایل قدیمی هم کل درخواست را fail نمی‌کند — فقط لاگ.
  if (previousKey) {
    await deleteImage(previousKey).catch((error) => {
      console.error('حذف تصویر قبلی کالا ناموفق بود:', error)
    })
  }

  return NextResponse.json({ success: true, data: { imageKey: product.imageKey } })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const deny = requireAdmin(user)
  if (deny) return deny

  const { id } = await params
  const existing = await db.product.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('کالا یافت نشد', 404)
  if (!existing.imageKey) return jsonError('این کالا تصویری ندارد', 404)

  const previousKey = existing.imageKey
  const product = await db.product.update({ where: { id }, data: { imageKey: null } })

  await deleteImage(previousKey).catch((error) => {
    console.error('حذف تصویر کالا ناموفق بود:', error)
  })

  return NextResponse.json({ success: true, data: { imageKey: product.imageKey } })
}
