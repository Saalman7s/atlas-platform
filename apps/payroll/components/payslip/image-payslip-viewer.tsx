'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Clock, Download, ExternalLink, ImageOff, Printer } from 'lucide-react'
import { isPdfUrl, monthName, payslipDownloadName } from '@/lib/payslip'

interface ImagePayslipViewerProps {
  imageUrl?: string | null
  month?: number
  year?: number
  /** پرسنل: پیام‌ها خطاب به خود فرد است؛ مدیر: پیام‌ها برای مدیر و بدون یادداشت پایانی. */
  audience?: 'personnel' | 'admin'
  /** مسیر صفحهٔ چاپ برای فیش‌های تصویری؛ اگر نباشد دکمهٔ چاپ در هدر نمایش داده نمی‌شود. */
  printPath?: string
}

/**
 * فیش‌هایی که شرکت به‌صورت تصویر (یا PDF) بارگذاری کرده است.
 * این فیش‌ها مبلغ محاسبه‌شده ندارند، پس به‌جای جدول مبالغ خودِ فیش نمایش داده می‌شود.
 */
export default function ImagePayslipViewer({
  imageUrl,
  month,
  year,
  audience = 'personnel',
  printPath,
}: ImagePayslipViewerProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const period = [monthName(month), year].filter(Boolean).join(' ')
  const isPdf = isPdfUrl(imageUrl)

  if (!imageUrl) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center text-center gap-3 py-16 px-6">
          <div className="size-16 rounded-full bg-warning/10 flex items-center justify-center">
            <Clock className="size-8 text-warning" />
          </div>
          <h3 className="text-lg font-semibold">
            {audience === 'admin'
              ? 'تصویر فیش این پرسنل هنوز بارگذاری نشده است'
              : 'فیش حقوقی این ماه هنوز بارگذاری نشده است'}
          </h3>
          <p className="text-sm text-muted-foreground max-w-md leading-7">
            {audience === 'admin'
              ? 'با گزینهٔ «بارگذاری تصویر فیش» در بخش عملیات می‌توانید فایل فیش را اضافه کنید.'
              : `همکار گرامی، فیش حقوقی ${period} در حال آماده‌سازی است. به‌محض بارگذاری توسط شرکت، همین‌جا برای شما نمایش داده می‌شود.`}
          </p>
        </CardContent>
      </Card>
    )
  }

  const printPayslip = () => {
    if (isPdf || !printPath) {
      window.open(imageUrl, '_blank', 'noopener')
    } else {
      window.open(printPath, '_blank')
    }
  }

  return (
    <Card>
      <CardHeader className="flex-wrap gap-3">
        <CardTitle>فیش حقوقی {period}</CardTitle>
        {!failed && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={imageUrl} download={payslipDownloadName(imageUrl, year, month)}>
              <Download className="me-2 size-4" />
              دریافت فایل
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={imageUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="me-2 size-4" />
              نمایش کامل
            </a>
          </Button>
          {printPath && (
            <Button variant="primary" size="sm" onClick={printPayslip}>
              <Printer className="me-2 size-4" />
              چاپ فیش
            </Button>
          )}
        </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-xl bg-muted/40 border border-border p-3 sm:p-6">
          {failed ? (
            <div className="flex flex-col items-center text-center gap-3 py-12">
              <ImageOff className="size-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground max-w-md leading-7">
                {audience === 'admin'
                  ? 'فایل این فیش در دسترس نیست. لطفاً تصویر فیش را دوباره بارگذاری کنید.'
                  : 'فایل این فیش در حال حاضر در دسترس نیست. لطفاً موضوع را به شرکت اطلاع دهید تا آن را دوباره بارگذاری کنند.'}
              </p>
            </div>
          ) : isPdf ? (
            <iframe
              src={imageUrl}
              title={`فیش حقوقی ${period}`}
              className="w-full h-[75vh] rounded-lg bg-white"
              onError={() => setFailed(true)}
            />
          ) : (
            <div className="flex justify-center">
              {!loaded && <Skeleton className="h-[480px] w-full max-w-3xl rounded-lg" />}
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={loaded ? 'block' : 'hidden'}
                title="برای مشاهدهٔ کامل کلیک کنید"
              >
                <img
                  src={imageUrl}
                  alt={`فیش حقوقی ${period}`}
                  className="max-w-full h-auto rounded-lg bg-white shadow-md"
                  onLoad={() => setLoaded(true)}
                  onError={() => setFailed(true)}
                />
              </a>
            </div>
          )}
        </div>

        {audience === 'personnel' && !failed && (
          <p className="text-xs text-muted-foreground text-center leading-6">
            این فیش توسط شرکت به‌صورت تصویر بارگذاری شده است.
            در صورت وجود هرگونه ابهام، لطفاً با شرکت در ارتباط باشید.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
