import { NextRequest, NextResponse } from 'next/server'
import { createS3Service } from '@atlas/s3'
import { getOrgFilter, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

/**
 * GET /api/files/[bucket]/[...path]
 * دریافت فایل از MinIO/S3
 *
 * کارت ETB-M5 (API_AUTHZ_PERSONNEL) + `docs/etebar/ROADMAP.md` «اولویت ۱ — بررسی مالکیت تنانت
 * در سرویس‌دهی فایل»: این route اصلاً چک نشست نداشت (فقط `proxy.ts` «واردشده بودن» را رد می‌کرد،
 * نه خود route — تک‌نقطه‌ی شکست). این‌جا چک نشست مستقل اضافه شد + برای باکت `personnel` (مدارک
 * هویتی پرسنل — دقیقاً موضوع این کارت) مالکیت از دیتابیس بررسی می‌شود.
 *
 * ⚠️ باکت‌های دیگر (`contracts`، `invoices`، `documents`، `suppliers`، `payroll-assets`) هنوز
 * «واردشده بودن» را کافی می‌دانند — بررسی مالکیت آن‌ها نیاز به نگاشت مدل/باکت جدا و migration
 * کلید فایل دارد (طبق ROADMAP، تصمیم با کاربر) و در این کارت دست زده نشد؛ در گزارش کارت یادداشت شد.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const user = await requireSession()
    if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })

    const { path } = await params

    if (!path || path.length < 2) {
      return NextResponse.json(
        { error: 'مسیر فایل نامعتبر است' },
        { status: 400 }
      )
    }

    const bucket = path[0]
    const fileName = path.slice(1).join('/')

    if (bucket === 'personnel') {
      const url = `/api/files/${bucket}/${fileName}`
      const organizationId = getOrgFilter(user)
      const owner = await db.personnel.findFirst({
        where: { OR: [{ idBookletImageUrl: url }, { nationalCardImageUrl: url }] },
        select: { id: true, organizationId: true, mobile: true, email: true },
      })
      const isSelf = owner && user.role === 'PERSONNEL' && ((user.phone && owner.mobile === user.phone) || (user.email && owner.email === user.email))
      const isOrgAdmin = owner && FULL_ACCESS_ROLES.includes(user.role as AtlasRole) && (!organizationId || owner.organizationId === organizationId)
      // رکورد پیدا نشد یا مالکیت تأیید نشد ⇒ fail closed (برخلاف باکت‌های بدون مدل مالک که فعلاً فقط ورود لازم دارند)
      if (!owner || !(isSelf || isOrgAdmin)) {
        return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
      }
    }

    const s3 = createS3Service()
    const stream = await s3.download(bucket, fileName)

    // تبدیل stream به buffer
    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk))
    }
    const buffer = Buffer.concat(chunks)

    // تشخیص content type از extension
    const ext = fileName.split('.').pop()?.toLowerCase()
    const contentTypeMap: Record<string, string> = {
      'pdf': 'application/pdf',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'svg': 'image/svg+xml',
    }
    const contentType = contentTypeMap[ext || ''] || 'application/octet-stream'

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('File download error:', error)
    return NextResponse.json(
      { error: 'فایل یافت نشد' },
      { status: 404 }
    )
  }
}
