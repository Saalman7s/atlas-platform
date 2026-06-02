'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date'

// تولید لیست 6 ماه گذشته تا ماه جاری
function generateMonthOptions() {
  // نام ماه‌های فارسی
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

export function ExportButton() {
  const monthOptions = generateMonthOptions()
  const [selectedPeriod, setSelectedPeriod] = useState(monthOptions[monthOptions.length - 1].value)

  const handleExport = () => {
    if (selectedPeriod) {
      window.open(`/api/installments/settlement?period=${selectedPeriod}&download=true`, '_blank')
    }
  }

  return (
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
        variant="outline" 
        onClick={handleExport}
        disabled={!selectedPeriod}
      >
        <span className="me-2">📊</span>
        دانلود اکسل
      </Button>
    </div>
  )
}
