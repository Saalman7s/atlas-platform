import { Card, CardContent, CardHeader, CardTitle, Badge } from '@atlas/ui'
import type { ImportDetail } from './types'

interface ImportResultsProps {
  data: ImportDetail
}

export function ImportResults({ data }: ImportResultsProps) {
  if (data.status !== 'COMPLETED' || !data.report) {
    return null
  }

  return (
    <>
      {/* Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle>خلاصه نتایج</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-success">{data.summary.created || 0}</div>
              <div className="text-sm text-muted-foreground">ایجاد شده</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-info">{data.summary.updated || 0}</div>
              <div className="text-sm text-muted-foreground">به‌روز شده</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-warning">{data.summary.skipped || 0}</div>
              <div className="text-sm text-muted-foreground">رد شده</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-destructive">{data.summary.errors || 0}</div>
              <div className="text-sm text-muted-foreground">خطا</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Report */}
      <Card>
        <CardHeader>
          <CardTitle>گزارش تفصیلی</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-2 text-start">ردیف</th>
                  <th className="p-2 text-start">وضعیت</th>
                  <th className="p-2 text-start">نام و نام خانوادگی</th>
                  <th className="p-2 text-start">کد ملی</th>
                  <th className="p-2 text-start">کد پرسنلی</th>
                  <th className="p-2 text-start">پیام</th>
                </tr>
              </thead>
              <tbody>
                {data.report.map((row, index) => (
                  <tr
                    key={index}
                    className={`border-b ${
                      row.status === 'error'
                        ? 'bg-destructive/5'
                        : row.status === 'created'
                        ? 'bg-success/5'
                        : row.status === 'updated'
                        ? 'bg-info/5'
                        : 'bg-muted/5'
                    }`}
                  >
                    <td className="p-2">{row.rowNumber}</td>
                    <td className="p-2">
                      <Badge
                        variant={
                          row.status === 'error'
                            ? 'destructive'
                            : row.status === 'created'
                            ? 'success'
                            : row.status === 'updated'
                            ? 'info'
                            : 'secondary'
                        }
                      >
                        {row.status === 'error'
                          ? 'خطا'
                          : row.status === 'created'
                          ? 'ایجاد شد'
                          : row.status === 'updated'
                          ? 'به‌روز شد'
                          : row.status === 'skipped'
                          ? 'رد شد'
                          : row.status}
                      </Badge>
                    </td>
                    <td className="p-2">
                      {row.data?.firstName} {row.data?.lastName}
                    </td>
                    <td className="p-2 font-mono text-xs">{row.data?.nationalCode}</td>
                    <td className="p-2 font-mono text-xs">{row.data?.personnelCode}</td>
                    <td className="p-2 text-xs">{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
