// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileUploadZone } from './components'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keenicons'

export default function BulkImportPage() {
  const router = useRouter()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('لطفاً ابتدا فایل را انتخاب کنید')
      return
    }

    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const res = await fetch('/api/credits/bulk-import', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'خطا در آپلود فایل')
      }

      toast.success('فایل با موفقیت آپلود و پردازش شد')
      router.push(`/dashboard/credits/bulk-import/${data.importId}`)
    } catch (error: any) {
      console.error('Upload error:', error)
      toast.error(error.message || 'خطا در آپلود فایل')
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ورود تجمیعی اعتبارات</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/credits/bulk-import/history')}
            >
              <KeenIcon icon="time" className="me-2" />
              تاریخچه
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
          <div className="col-span-2">
            <div className="flex flex-col gap-5 lg:gap-7.5">
              <FileUploadZone
                onFileSelect={setSelectedFile}
                disabled={uploading}
              />

              <Card>
                <CardHeader>
                  <CardTitle>شروع پردازش</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-2">نکات مهم:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>فایل Excel باید شامل ستون‌های زیر باشد: نام، نام خانوادگی، کد پرسنلی، کد ملی، اعتبار ماهیانه</li>
                      <li>پرسنل ارکان ثالث (THIRD_PARTY) از پردازش حذف می‌شوند</li>
                      <li>اعتبار جدید جایگزین اعتبار قبلی می‌شود</li>
                      <li>تمام تغییرات در گزارش ثبت می‌شوند</li>
                    </ul>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleUpload}
                      disabled={!selectedFile || uploading}
                      className="flex-1"
                    >
                      {uploading ? (
                        <>
                          <KeenIcon icon="loading" className="me-2 animate-spin" />
                          در حال پردازش...
                        </>
                      ) : (
                        <>
                          <KeenIcon icon="file-up" className="me-2" />
                          آپلود و پردازش
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>راهنمای استفاده</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">۱</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">انتخاب فایل</h4>
                    <p className="text-sm text-muted-foreground">
                      فایل Excel حاوی اطلاعات اعتبارات را از مالی دریافت کنید
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">۲</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">بررسی فرمت</h4>
                    <p className="text-sm text-muted-foreground">
                      اطمینان حاصل کنید که ستون‌های مورد نیاز در فایل موجود هستند
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">۳</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">آپلود و پردازش</h4>
                    <p className="text-sm text-muted-foreground">
                      فایل را آپلود کنید و منتظر تکمیل پردازش بمانید
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">۴</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">بررسی گزارش</h4>
                    <p className="text-sm text-muted-foreground">
                      گزارش تفصیلی تغییرات را مشاهده و بررسی کنید
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </>
  )
}
