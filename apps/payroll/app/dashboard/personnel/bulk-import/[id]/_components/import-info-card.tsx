import { Card, CardContent, CardHeader, CardTitle, Badge } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import type { ImportDetail } from './types'

interface ImportInfoCardProps {
  data: ImportDetail
}

export function ImportInfoCard({ data }: ImportInfoCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>اطلاعات ورود</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">نام فایل:</span>
            <span className="font-medium">{data.fileName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">حجم فایل:</span>
            <span className="font-medium">{(data.fileSize / 1024).toFixed(2)} KB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">پیمان:</span>
            <span className="font-medium">{data.contract.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">آپلود شده توسط:</span>
            <span className="font-medium">{data.uploadedBy.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">تاریخ آپلود:</span>
            <span className="font-medium">{toJalaliDateTime(data.uploadedAt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">وضعیت:</span>
            <Badge
              variant={
                data.status === 'COMPLETED'
                  ? 'success'
                  : data.status === 'FAILED'
                  ? 'destructive'
                  : data.status === 'PROCESSING'
                  ? 'info'
                  : 'secondary'
              }
            >
              {data.status === 'PENDING'
                ? 'در انتظار'
                : data.status === 'PROCESSING'
                ? 'در حال پردازش'
                : data.status === 'COMPLETED'
                ? 'تکمیل شده'
                : 'خطا'}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
