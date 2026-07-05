'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/visitors/content.tsx

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { KeenIcon } from '@/components/ui/keenicons'
import { toJalaliDateTime } from '@atlas/persian-date'
import { toast } from 'sonner'
import { formatNumber } from '@/lib/utils/format'

interface SupplierHistoryItem {
  id: string
  period: string
  supplierId: string
  totalAmount: number
  itemCount: number
  createdAt: Date
  supplier: {
    name: string
    code: string
  }
}

export function SupplierHistoryTab() {
  const [data, setData] = useState<SupplierHistoryItem[]>([])
  const [loading, setLoading] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/supplier-settlement/history')
      if (!response.ok) throw new Error('خطا در دریافت داده‌ها')
      
      const result = await response.json()
      setData(result.data || [])
    } catch (error) {
      toast.error('خطا در دریافت تاریخچه')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    fetchData()
  }, [])

  const handleDownload = (period: string) => {
    window.open(`/api/supplier-settlement?period=${period}&download=true`, '_blank')
  }

  // تبدیل period (1405-03) به نام ماه فارسی
  const formatPeriodLabel = (period: string) => {
    const monthNames = [
      'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
      'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
    ]
    const [year, month] = period.split('-')
    const monthIndex = parseInt(month, 10) - 1
    return `${monthNames[monthIndex]} ${year}`
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>تاریخچه تسویه فروشگاه‌ها</CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={fetchData}
            disabled={loading}
          >
            <KeenIcon icon="arrows-circle" className="me-2" />
            بروزرسانی
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="text-center py-12 text-muted-foreground">
            <KeenIcon icon="loading" className="text-4xl mb-2 animate-spin" />
            <p>در حال بارگذاری...</p>
          </div>
        ) : data.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">ردیف</TableHead>
                  <TableHead>دوره</TableHead>
                  <TableHead>فروشگاه</TableHead>
                  <TableHead className="text-center">کد فروشگاه</TableHead>
                  <TableHead className="text-center">تعداد اقساط</TableHead>
                  <TableHead className="text-end">مبلغ</TableHead>
                  <TableHead className="text-center">تاریخ ثبت</TableHead>
                  <TableHead className="text-center">عملیات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-center">{index + 1}</TableCell>
                    <TableCell className="font-medium">
                      {formatPeriodLabel(item.period)}
                    </TableCell>
                    <TableCell>{item.supplier.name}</TableCell>
                    <TableCell className="text-center">{item.supplier.code}</TableCell>
                    <TableCell className="text-center">{item.itemCount}</TableCell>
                    <TableCell className="text-end font-semibold">
                      {formatNumber(item.totalAmount)} ریال
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">
                      {toJalaliDateTime(item.createdAt)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(item.period)}
                      >
                        <KeenIcon icon="file-down" className="me-1" />
                        دانلود مجدد
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <KeenIcon icon="information-2" className="text-4xl mb-2" />
            <p>هنوز تاریخچه‌ای ثبت نشده است</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
