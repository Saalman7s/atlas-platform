// Source: apps/etebar/app/api/files/[...path]/route.ts — همان تله‌ای که سرنامهٔ آن
// route یادآوری می‌کند (آن مسیر یک زمانی اصلاً چک نشست نداشت) این‌جا هم رعایت شده:
// `requireSession` اول از همه. تفاوت با etebar: بازار یک باکت مشترک (`product-images`)
// دارد، نه چندباکتی با بخش اول مسیر = نام باکت؛ این‌جا کل مسیر خودِ کلید S3 است و
// مالکیت (سازمان) از *خودِ کلید* با `parseImageKey` خوانده می‌شود — کوئری دیتابیس
// لازم نیست، چون کلید را خودمان با سازمان اول ساختیم (کارت ۱۴).
//
// 🔴 مالکیت تنانت اینجا کپی شده، نه فقط دانلود: کلیدِ یک سازمان دیگر حتی با نشست
// معتبر ۴۰۳ می‌گیرد — دقیقاً تله‌ای که سرنامهٔ منبع هشدار می‌دهد.
import { NextRequest, NextResponse } from 'next/server'
import { BUCKETS, createS3Service } from '@atlas/s3'
import { getOrgFilter, requireSession } from '@/lib/api-helpers'
import { parseImageKey } from '@/lib/images/upload-image.server'

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const user = await requireSession()
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })

  const { path } = await params
  const key = (path ?? []).join('/')

  const parsed = parseImageKey(key)
  if (!parsed) return NextResponse.json({ error: 'مسیر فایل نامعتبر است' }, { status: 400 })

  const organizationId = await getOrgFilter(user)
  if (!organizationId || parsed.organizationId !== organizationId) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  try {
    const s3 = createS3Service()
    const stream = await s3.download(BUCKETS.PRODUCT_IMAGES, key)

    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk))
    }
    const buffer = Buffer.concat(chunks)

    const ext = key.split('.').pop()?.toLowerCase() ?? ''
    const contentType = CONTENT_TYPE_BY_EXT[ext] ?? 'application/octet-stream'

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch (error) {
    console.error('Product image download error:', error)
    return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 })
  }
}
