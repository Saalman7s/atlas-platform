'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/visitors/content.tsx

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { KeenIcon } from '@/components/ui/keenicons'
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date'
import { toast } from 'sonner'
import { formatNumber } from '@/lib/utils/format'

// تولید لیست 6 ماه گذشته تا ماه جاری
function generateMonthOptions() {
  const monthNames = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ]
  
  const options: { value: string; label: string }[] = []
  const now = new Date()
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    
    const year = getJalaliYear(date)
    const month = getJalaliMonth(date)
    const period = `${year}-${month.toString().padStart(2, '0')}`
    
    const monthIndex = month - 1
    const monthName = monthNames[monthIndex] || 'نامشخص'
    const label = `${monthName} ${year}`
    
    options.push({ value: period, label })
  }
  
  return options
}

interface SupplierSettlementItem {
  supplierId: string
  supplierName: string
  supplierCode: string
  commissionRate: number
  totalAmount: number
  totalCommission: number
  itemCount: number
}

export function SupplierSettlementTab() {
  const monthOptions = generateMonthOptions()
  const [selectedPeriod, setSelectedPeriod] = useState(monthOptions[monthOptions.length - 1].value)
  const [data, setData] = useState<SupplierSettlementItem[]>([])
  const [loading, setLoading] = useState(false)
  const [isLogSaving, setIsLogSaving] = useState(false)

  const handleFetchData = async () => {
    if (!selectedPeriod) return

    setLoading(true)
    try {
      const response = await fetch(`/api/supplier-settlement?period=${selectedPeriod}`)
      if (!response.ok) throw new Error('خطا در دریافت داده‌ها')
      
      const result = await response.json()
      setData(result.data || [])
      toast.success('داده‌ها با موفقیت بارگذاری شد')
    } catch (error) {
      toast.error('خطا در دریافت داده‌ها')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadExcel = () => {
    if (!selectedPeriod) return
    window.open(`/api/supplier-settlement?period=${selectedPeriod}&download=true`, '_blank')
  }

  const handleSaveLog = async () => {
    if (!selectedPeriod) return

    setIsLogSaving(true)
    try {
      const response = await fetch('/api/supplier-settlement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period: selectedPeriod })
      })

      if (!response.ok) throw new Error('خطا در ثبت لاگ')
      
      toast.success('لاگ با موفقیت ثبت شد')
    } catch (error) {
      toast.error('خطا در ثبت لاگ')
      console.error(error)
    } finally {
      setIsLogSaving(false)
    }
  }

  const totalAmount = data.reduce((sum, item) => sum + item.totalAmount, 0)
  const totalItems = data.reduce((sum, item) => sum + item.itemCount, 0)
  const totalCommission = data.reduce((sum, item) => sum + item.totalCommission, 0)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>تسویه فروشگاه‌ها</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="انتخاب ماه" />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button 
              variant="primary" 
              onClick={handleFetchData}
              disabled={!selectedPeriod || loading}
            >
              <KeenIcon icon="magnifier" className="me-2" />
              مشاهده گزارش
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {data.length > 0 ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-4 text-sm">
                <div className="text-muted-foreground">
                  تعداد فروشگاه‌ها: <span className="font-semibold text-foreground">{data.length}</span>
                </div>
                <div className="text-muted-foreground">
                  تعداد کل اقساط: <span className="font-semibold text-foreground">{totalItems}</span>
                </div>
                <div className="text-muted-foreground">
                  کارمزد کل: <span className="font-semibold text-foreground">{formatNumber(totalCommission)} ریال</span>
                </div>
                <div className="text-muted-foreground">
                  مبلغ کل: <span className="font-semibold text-foreground">{formatNumber(totalAmount)} ریال</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={handleDownloadExcel}
                  disabled={!selectedPeriod}
                >
                  <KeenIcon icon="file-down" className="me-2" />
                  دانلود Excel
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={handleSaveLog}
                  disabled={!selectedPeriod || isLogSaving}
                >
                  <KeenIcon icon="check-circle" className="me-2" />
                  ثبت لاگ
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center">ردیف</TableHead>
                    <TableHead>نام فروشگاه</TableHead>
                    <TableHead className="text-center">کد فروشگاه</TableHead>
                    <TableHead className="text-center">درصد کارمزد</TableHead>
                    <TableHead className="text-center">تعداد اقساط</TableHead>
                    <TableHead className="text-end">کارمزد فروشگاه</TableHead>
                    <TableHead className="text-end">مبلغ خالص</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item, index) => (
                    <TableRow key={`${item.supplierId}-${index}`}>
                      <TableCell className="text-center">{index + 1}</TableCell>
                      <TableCell className="font-medium">{item.supplierName}</TableCell>
                      <TableCell className="text-center">{item.supplierCode}</TableCell>
                      <TableCell className="text-center">{item.commissionRate}%</TableCell>
                      <TableCell className="text-center">{item.itemCount}</TableCell>
                      <TableCell className="text-end">
                        {formatNumber(item.totalCommission)} ریال
                      </TableCell>
                      <TableCell className="text-end font-semibold">
                        {formatNumber(item.totalAmount)} ریال
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <KeenIcon icon="information-2" className="text-4xl mb-2" />
            <p>برای مشاهده گزارش، ماه مورد نظر را انتخاب کرده و روی دکمه &quot;مشاهده گزارش&quot; کلیک کنید</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
