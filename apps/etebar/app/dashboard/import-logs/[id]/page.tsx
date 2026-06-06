// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx

'use client'

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ArrowRight, FileUp, CheckCircle2, XCircle, Clock, Loader2, AlertCircle } from 'lucide-react'
import { toJalaliDateTime } from '@atlas/persian-date'

const TYPE_LABELS: Record<string, string> = {
  PERSONNEL: 'پرسنل',
  CREDIT: 'اعتبارات',
  SUPPLIER: 'فروشگاه‌ها',
  EXPENSE: 'هزینه‌ها',
  STORE: 'فروشگاه',
}

const STATUS_CONFIG: Record<string, { label: string; variant: 'success' | 'warning' | 'destructive' | 'secondary'; icon: any }> = {
  COMPLETED: { label: 'موفق', variant: 'success', icon: CheckCircle2 },
  FAILED: { label: 'ناموفق', variant: 'destructive', icon: XCircle },
  PROCESSING: { label: 'در حال پردازش', variant: 'warning', icon: Loader2 },
  PENDING: { label: 'در انتظار', variant: 'secondary', icon: Clock },
}

export default function ImportLogDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()

  const { data, isLoading } = useQuery({
    queryKey: ['import-log', id],
    queryFn: async () => {
      const res = await fetch(`/api/import-logs/${id}`)
      if (!res.ok) throw new Error('خطا در دریافت اطلاعات')
      return res.json()
    },
  })

  const log = data?.data

  if (isLoading) {
    return (
      <Container>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </Container>
    )
  }

  if (!log) {
    return (
      <Container>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>لاگ یافت نشد</AlertDescription>
        </Alert>
      </Container>
    )
  }

  const statusConfig = STATUS_CONFIG[log.status] || STATUS_CONFIG.PENDING
  const StatusIcon = statusConfig.icon
  const errors = log.errors || []

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جزئیات ورود دسته‌ای</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowRight className="size-4 me-1" />
              بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:grid-cols-3">
          {/* اطلاعات کلی */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>اطلاعات فایل</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="size-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileUp className="size-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base font-medium">{log.fileName}</span>
                    <Badge variant="outline">{TYPE_LABELS[log.type] || log.type}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <div>حجم فایل: {(log.fileSize / 1024).toFixed(2)} کیلوبایت</div>
                    <div>آپلود شده توسط: {log.uploadedBy.name}</div>
                    <div>تاریخ آپلود: {toJalaliDateTime(log.uploadedAt)}</div>
                    {log.processedAt && (
                      <div>تاریخ پردازش: {toJalaliDateTime(log.processedAt)}</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-foreground">{log.totalRows}</div>
                    <div className="text-xs text-muted-foreground mt-1">کل ردیف‌ها</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-success">{log.successCount}</div>
                    <div className="text-xs text-muted-foreground mt-1">موفق</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-destructive">{log.failureCount}</div>
                    <div className="text-xs text-muted-foreground mt-1">خطا</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* وضعیت */}
          <Card>
            <CardHeader>
              <CardTitle>وضعیت</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                <StatusIcon className={`size-8 ${log.status === 'COMPLETED' ? 'text-success' : log.status === 'FAILED' ? 'text-destructive' : 'text-warning'}`} />
                <div>
                  <div className="font-medium">{statusConfig.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {log.status === 'COMPLETED' && 'ورود با موفقیت انجام شد'}
                    {log.status === 'FAILED' && 'ورود با خطا مواجه شد'}
                    {log.status === 'PROCESSING' && 'در حال پردازش...'}
                    {log.status === 'PENDING' && 'در انتظار پردازش'}
                  </div>
                </div>
              </div>

              {log.summary?.duration && (
                <div className="mt-4 text-sm text-muted-foreground">
                  <div>مدت زمان پردازش: {(log.summary.duration / 1000).toFixed(2)} ثانیه</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* لیست خطاها */}
        {errors.length > 0 && (
          <Card className="mt-5">
            <CardHeader>
              <CardTitle>خطاهای رخ داده ({errors.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {errors.map((error: any, index: number) => (
                  <Alert key={index} variant="destructive">
                    <XCircle className="size-4" />
                    <AlertDescription>
                      <div className="font-medium mb-1">ردیف {error.row}: {error.message}</div>
                      <div className="text-xs opacity-80 mt-2 space-y-1">
                        {error.data?.firstName && <div>نام: {error.data.firstName} {error.data.lastName}</div>}
                        {error.data?.nationalCode && <div>کد ملی: {error.data.nationalCode}</div>}
                        {error.data?.personnelCode && <div>کد پرسنلی: {error.data.personnelCode}</div>}
                        {error.data?.mobile && <div>موبایل: {error.data.mobile}</div>}
                      </div>
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {errors.length === 0 && log.status === 'COMPLETED' && (
          <Card className="mt-5">
            <CardContent className="py-8">
              <div className="text-center">
                <CheckCircle2 className="size-12 text-success mx-auto mb-3" />
                <div className="text-lg font-medium">همه ردیف‌ها با موفقیت وارد شدند</div>
                <div className="text-sm text-muted-foreground mt-1">
                  {log.successCount} رکورد بدون خطا در سامانه ثبت شد
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </Container>
    </>
  )
}
