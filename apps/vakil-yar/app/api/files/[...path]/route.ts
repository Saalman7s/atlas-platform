// Source: apps/etebar/app/api/files/[...path]/route.ts — با دو انشعاب امنیتی نسبت به مبدأ:
// ۱) requireTenant() اینجا صریح صدا زده می‌شود، نه فقط اتکا به proxy.ts (خط قرمز پلتفرم:
//    tenantId هیچ‌وقت از مسیر/query نمی‌آید). ۲) قبل از سرو فایل، مالکیت تنانتی از
//    دیتابیس چک می‌شود — قبلاً این route هیچ auth/ownership چکی نداشت: هر کاربر واردشده‌ی
//    هر مؤسسه‌ای می‌توانست فایل مؤسسه‌ی دیگر را با حدس/لو‌رفتن مسیر بگیرد (سربرگ و مهر
//    وکالت مؤسسه‌ی دیگر). مسیر نمی‌تواند به تنهایی مرز تنانت باشد چون کلید S3 اصلاً
//    tenantId ندارد (رجوع به app/api/upload/route.ts و lib/letterhead/letterhead-service.ts)،
//    پس تنها راه درست خواندن مالکیت از رکورد دیتابیسی است که آن URL را ذخیره کرده.
//
// عکس پرسنلی رزومه (bucket=lawyer-photos) دیگر از اینجا سرو نمی‌شود — آن باکت عمومی
// است و از app/api/public/files/[...path]/route.ts می‌آید (proxy.ts خودش لینک‌های
// قدیمی را به آنجا ریدایرکت می‌کند)؛ اینجا فقط یک ریدایرکت دفاعی برای درخواست‌های
// مستقیم/کش‌شده به همین مسیر نگه داشته شده.
import { NextRequest, NextResponse } from 'next/server'
import { createS3Service, BUCKETS } from '@atlas/s3'
import { requireTenant } from '@/lib/current-user'
import { db } from '@/lib/db'
import { fileContentType } from '@/lib/files/content-type'

/**
 * آیا تنانت جاری مالک این فایل است؟ از دیتابیس می‌خواند، نه از خودِ مسیر — رجوع به
 * توضیح بالای فایل. هر باکت تنانتی جدید که بعداً اضافه شد، یک شاخه‌ی مشابه
 * letterheads این‌جا لازم دارد؛ پیش‌فرض fail closed است.
 */
async function tenantOwnsFile(tenantId: string, bucket: string, pathname: string): Promise<boolean> {
  if (bucket === BUCKETS.LETTERHEADS) {
    const owned = await db.letterhead.findFirst({
      where: { tenantId, OR: [{ fileUrl: pathname }, { stampUrl: pathname }] },
      select: { id: true },
    })
    return !!owned
  }
  // بقیه‌ی باکت‌ها (مثل BUCKETS.DOCUMENTS) هنوز مدل مالکیتی در وکیل‌یار ندارند —
  // «آرشیو مدارک» فعلاً comingSoon است (config/menu.ts). تا آن مدل ساخته شود،
  // پیش‌فرض رد می‌کنیم؛ باز کردن دسترسی بدون رجوع به دیتابیس دقیقاً همان اشکالی
  // است که این تغییر می‌خواهد رفعش کند.
  return false
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { tenantId } = await requireTenant()

  try {
    const { path } = await params

    if (!path || path.length < 2) {
      return NextResponse.json({ error: 'مسیر فایل نامعتبر است' }, { status: 400 })
    }

    const bucket = path[0]
    const fileName = path.slice(1).join('/')

    if (bucket === BUCKETS.LAWYER_PHOTOS) {
      return NextResponse.redirect(new URL(`/api/public/files/${bucket}/${fileName}`, req.nextUrl), 308)
    }

    const owns = await tenantOwnsFile(tenantId, bucket, req.nextUrl.pathname)
    if (!owns) {
      return NextResponse.json({ error: 'دسترسی به این فایل ندارید' }, { status: 403 })
    }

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
        // خصوصی — بین تنانت‌ها به اشتراک/کش مشترک گذاشته نشود (برخلاف نسخه‌ی
        // عمومی که immutable/public کش می‌شود).
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch (error) {
    console.error('File download error:', error)
    return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 })
  }
}
