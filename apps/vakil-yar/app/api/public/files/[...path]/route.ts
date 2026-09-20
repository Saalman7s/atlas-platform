// عکس پرسنلی عمومی رزومه‌ی وکیل — تنها باکت مجاز اینجا BUCKETS.LAWYER_PHOTOS است.
// proxy.ts این مسیر را جزو isPublicApi می‌شمارد (پیشوند /api/public/) پس هیچ سشنی
// لازم ندارد — عمداً: بازدیدکننده‌ی ناشناس و خزنده‌ی گوگل باید بتوانند عکس رزومه‌ی
// منتشرشده را ببینند (بند ۴ پیوست قرارداد — فضای رزومه‌ی عمومی/سئو). قبل از این
// route، همه‌چیز از app/api/files/[...path]/route.ts سرو می‌شد که پشت میدلور
// بسته بود؛ یعنی هیچ بازدیدکننده‌ی خارج‌شده‌ای عکس هیچ وکیلی را نمی‌دید.
//
// ⚠️ هیچ باکت دیگری (letterheads، documents، ...) هرگز نباید از اینجا سرو شود —
// همه‌ی آن‌ها تنانتی/خصوصی‌اند و فقط از app/api/files/[...path]/route.ts که مالکیت
// را از دیتابیس چک می‌کند در دسترس‌اند.
import { NextRequest, NextResponse } from 'next/server'
import { createS3Service, BUCKETS } from '@atlas/s3'
import { fileContentType } from '@/lib/files/content-type'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params

    if (!path || path.length < 2) {
      return NextResponse.json({ error: 'مسیر فایل نامعتبر است' }, { status: 400 })
    }

    const bucket = path[0]
    if (bucket !== BUCKETS.LAWYER_PHOTOS) {
      // فایل یافت نشد، نه ۴۰۳ — این مسیر عمومی است و نباید حتی وجود باکت‌های
      // دیگر را با کد پاسخ متفاوت به یک درخواست‌کننده‌ی ناشناس لو بدهد.
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 })
    }
    const fileName = path.slice(1).join('/')

    const s3 = createS3Service()
    const stream = await s3.download(bucket, fileName)

    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk))
    }
    const buffer = Buffer.concat(chunks)

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': fileContentType(fileName),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('Public file download error:', error)
    return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 })
  }
}
