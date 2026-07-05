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

interface PersonnelSettlementItem {
  'ردیف': number
  'نام و نام خانوادگی': string
  'شماره پرسنلی': string
  'PXD': string
  'تعداد اقساط': number
  'مبلغ این ماه': number
  'مبلغ جاری': number
  'مانده قابل کسر': number
  'توضیحات': string
}

export function PersonnelSettlementTab() {
  const monthOptions = generateMonthOptions()
  const [selectedPeriod, setSelectedPeriod] = useState(monthOptions[monthOptions.length - 1].value)
  const [data, setData] = useState<PersonnelSettlementItem[]>([])
  const [loading, setLoading] = useState(false)
  const [isLogSaving, setIsLogSaving] = useState(false)

  const handleFetchData = async () => {
    if (!selectedPeriod) return

    setLoading(true)
    try {
      // حذف raw=true تا داده‌های aggregated (مشابه Excel) برگردد
      const response = await fetch(`/api/installments/settlement?period=${selectedPeriod}`)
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
    window.open(`/api/installments/settlement?period=${selectedPeriod}&download=true`, '_blank')
  }

  const handleSaveLog = async () => {
    if (!selectedPeriod) return

    setIsLogSaving(true)
    try {
      const response = await fetch('/api/installments/settlement', {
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

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>کسر از حقوق پرسنل</CardTitle>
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
              <div className="text-sm text-muted-foreground">
                تعداد کل: <span className="font-semibold text-foreground">{data.length}</span> نفر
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
                    <TableHead>نام</TableHead>
                    <TableHead className="text-center">شماره پرسنلی</TableHead>
                    <TableHead className="text-center">PXD</TableHead>
                    <TableHead className="text-center">تعداد اقساط</TableHead>
                    <TableHead className="text-end">مبلغ این ماه</TableHead>
                    <TableHead className="text-end">مبلغ جاری</TableHead>
                    <TableHead className="text-end">مانده قابل کسر</TableHead>
                    <TableHead>توضیحات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item) => (
                    <TableRow key={item['ردیف']}>
                      <TableCell className="text-center">{item['ردیف']}</TableCell>
                      <TableCell className="font-medium">{item['نام و نام خانوادگی']}</TableCell>
                      <TableCell className="text-center">{item['شماره پرسنلی']}</TableCell>
                      <TableCell className="text-center">{item['PXD']}</TableCell>
                      <TableCell className="text-center">{item['تعداد اقساط']}</TableCell>
                      <TableCell className="text-end font-semibold">
                        {formatNumber(item['مبلغ این ماه'])} ریال
                      </TableCell>
                      <TableCell className="text-end">
                        {formatNumber(item['مبلغ جاری'])} ریال
                      </TableCell>
                      <TableCell className="text-end">
                        {formatNumber(item['مانده قابل کسر'])} ریال
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate" title={item['توضیحات']}>
                        {item['توضیحات'] || '—'}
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
