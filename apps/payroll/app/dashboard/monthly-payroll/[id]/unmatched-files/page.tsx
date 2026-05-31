// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/
'use client'

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertIcon, AlertTitle } from '@/components/ui/alert'
import { ArrowRight, FileX, UserPlus, AlertCircle, Loader2 } from 'lucide-react'
import { KeenIcon } from '@/components/ui/keen-icon'

interface UnmatchedFile {
  fileName: string
  identifier: string
}

export default function UnmatchedFilesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()

  const { data, isLoading } = useQuery({
    queryKey: ['monthly-payroll-unmatched', id],
    queryFn: async () => {
      const res = await fetch(`/api/monthly-payroll/${id}/unmatched-files`)
      if (!res.ok) throw new Error('خطا در دریافت اطلاعات')
      return res.json()
    },
  })

  const unmatchedFiles: UnmatchedFile[] = data?.unmatchedFiles || []
  const payroll = data?.payroll

  const handleAddPersonnel = (identifier: string) => {
    // انتقال به صفحه افزودن پرسنل با پیش‌پر کردن کد ملی/کد پرسنلی
    const isNationalCode = identifier.length === 10
    const queryParams = new URLSearchParams({
      contractId: payroll?.contractId || '',
      [isNationalCode ? 'nationalCode' : 'personnelCode']: identifier,
      returnTo: `/dashboard/monthly-payroll/${id}/unmatched-files`,
    })
    router.push(`/dashboard/personnel/new?${queryParams.toString()}`)
  }

  if (isLoading) {
    return (
      <Container>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </Container>
    )
  }

  if (!payroll) {
    return (
      <Container>
        <Alert variant="destructive">
          <AlertIcon>
            <AlertCircle className="size-4" />
          </AlertIcon>
          <AlertDescription>دوره حقوقی یافت نشد</AlertDescription>
        </Alert>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>فایل‌های تطبیق نیافته</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => router.push(`/dashboard/monthly-payroll/${id}`)}>
              <ArrowRight className="size-4 me-1" />
              بازگشت به دوره حقوقی
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {/* اطلاعات دوره */}
        <Card className="mb-5">
          <CardHeader>
            <CardTitle>اطلاعات دوره حقوقی</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-sm text-muted-foreground mb-1">پیمان</div>
                <div className="font-medium">{payroll.contract?.name}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">دوره</div>
                <div className="font-medium">
                  {payroll.month}/{payroll.year}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">تعداد فایل‌های تطبیق نیافته</div>
                <Badge variant="destructive" size="lg">
                  {unmatchedFiles.length} فایل
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* راهنما */}
        <Alert variant="info" className="mb-5">
          <AlertIcon>
            <KeenIcon icon="information-2" className="size-5 text-info" />
          </AlertIcon>
          <AlertTitle>راهنما</AlertTitle>
          <AlertDescription>
            فایل‌های زیر با هیچ پرسنلی در سیستم تطبیق نیافتند. برای هر فایل می‌توانید پرسنل جدید اضافه کنید یا کد ملی/کد پرسنلی را در سیستم بررسی کنید.
          </AlertDescription>
        </Alert>

        {/* لیست فایل‌های تطبیق نیافته */}
        {unmatchedFiles.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <KeenIcon icon="check-circle" className="size-12 text-success mx-auto mb-3" />
                <div className="text-lg font-medium">همه فایل‌ها تطبیق یافتند</div>
                <div className="text-sm text-muted-foreground mt-1">
                  تمام فایل‌های بارگذاری شده با موفقیت به پرسنل تخصیص داده شدند
                </div>
                <Button
                  variant="primary"
                  className="mt-4"
                  onClick={() => router.push(`/dashboard/monthly-payroll/${id}`)}
                >
                  بازگشت به دوره حقوقی
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>فایل‌های تطبیق نیافته ({unmatchedFiles.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {unmatchedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="flex items-center justify-center size-12 rounded-lg bg-destructive/10 shrink-0">
                        <FileX className="size-6 text-destructive" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate mb-1">{file.fileName}</div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>شناسه استخراج شده:</span>
                          <code className="px-2 py-0.5 rounded bg-muted font-mono text-xs">
                            {file.identifier}
                          </code>
                          <Badge variant="outline" size="sm">
                            {file.identifier.length === 10 ? 'کد ملی' : 'کد پرسنلی'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleAddPersonnel(file.identifier)}
                      >
                        <UserPlus className="size-4 me-1" />
                        افزودن پرسنل
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* اقدامات بعدی */}
        {unmatchedFiles.length > 0 && (
          <Card className="mt-5">
            <CardHeader>
              <CardTitle>اقدامات پیشنهادی</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="size-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">1</span>
                  </div>
                  <div>
                    <div className="font-medium mb-1">بررسی نام فایل‌ها</div>
                    <div className="text-sm text-muted-foreground">
                      مطمئن شوید نام فایل‌ها شامل کد ملی یا کد پرسنلی صحیح است (حداقل 5 رقم)
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="size-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">2</span>
                  </div>
                  <div>
                    <div className="font-medium mb-1">افزودن پرسنل جدید</div>
                    <div className="text-sm text-muted-foreground">
                      برای هر فایل تطبیق نیافته، می‌توانید پرسنل جدید اضافه کنید
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="size-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-primary">3</span>
                  </div>
                  <div>
                    <div className="font-medium mb-1">بارگذاری مجدد</div>
                    <div className="text-sm text-muted-foreground">
                      پس از اصلاح نام فایل‌ها، می‌توانید فایل ZIP را مجدداً بارگذاری کنید
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </Container>
    </>
  )
}
