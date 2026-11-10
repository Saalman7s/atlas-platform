// Source: apps/bazaar/app/api/products/[id]/image/route.ts (همان الگو — کارت ۱۴)
// Q8=ب — آپلود/حذف لوگوی برند؛ logoKey فقط از این route نوشته می‌شود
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
  const existing = await db.brand.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('برند یافت نشد', 404)

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return jsonError('فایل ارسال نشده است', 400)

  let key: string
  try {
    key = await uploadImage({ organizationId, kind: 'brand', entityId: id, file })
  } catch (error) {
    if (error instanceof ImageValidationError) return jsonError(error.message, 422)
    console.error('Brand logo upload error:', error)
    return jsonError('خطا در آپلود لوگو', 500)
  }

  const previousKey = existing.logoKey
  const brand = await db.brand.update({ where: { id }, data: { logoKey: key } })

  // حذف شیء قبلی فقط **بعد از** موفقیت به‌روزرسانی ردیف (همان الگوی تصویر کالا)
  if (previousKey) {
    await deleteImage(previousKey).catch((error) => {
      console.error('حذف لوگوی قبلی برند ناموفق بود:', error)
    })
  }

  return NextResponse.json({ success: true, data: { logoKey: brand.logoKey } })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const deny = requireAdmin(user)
  if (deny) return deny

  const { id } = await params
  const existing = await db.brand.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('برند یافت نشد', 404)
  if (!existing.logoKey) return jsonError('این برند لوگویی ندارد', 404)

  const previousKey = existing.logoKey
  const brand = await db.brand.update({ where: { id }, data: { logoKey: null } })

  await deleteImage(previousKey).catch((error) => {
    console.error('حذف لوگوی برند ناموفق بود:', error)
  })

  return NextResponse.json({ success: true, data: { logoKey: brand.logoKey } })
}
