'use client'

import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getJalaliYear } from '@atlas/persian-date'

interface Contract {
  id: string
  name: string
  province?: string | null
  city?: string | null
}

interface PayrollPeriodSelectorProps {
  contractId: string
  onContractChange: (value: string) => void
  year: number
  onYearChange: (value: number) => void
  month: number
  onMonthChange: (value: number) => void
  contracts: Contract[]
  disabled?: boolean
}

const MONTHS = [
  { value: 1, label: 'فروردین' },
  { value: 2, label: 'اردیبهشت' },
  { value: 3, label: 'خرداد' },
  { value: 4, label: 'تیر' },
  { value: 5, label: 'مرداد' },
  { value: 6, label: 'شهریور' },
  { value: 7, label: 'مهر' },
  { value: 8, label: 'آبان' },
  { value: 9, label: 'آذر' },
  { value: 10, label: 'دی' },
  { value: 11, label: 'بهمن' },
  { value: 12, label: 'اسفند' },
]

// Generate years: from 1400 to current year
function getYearOptions(): number[] {
  const currentYear = getJalaliYear()
  const years: number[] = []
  for (let y = 1400; y <= currentYear; y++) {
    years.push(y)
  }
  return years.reverse() // جدیدترین سال اول
}

export function PayrollPeriodSelector({
  contractId,
  onContractChange,
  year,
  onYearChange,
  month,
  onMonthChange,
  contracts,
  disabled = false,
}: PayrollPeriodSelectorProps) {
  const years = getYearOptions()

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="contract">پیمان</Label>
        <Select value={contractId} onValueChange={onContractChange} disabled={disabled}>
          <SelectTrigger id="contract">
            <SelectValue placeholder="انتخاب پیمان" />
          </SelectTrigger>
          <SelectContent>
            {contracts.map((contract) => (
              <SelectItem key={contract.id} value={contract.id}>
                {contract.name}
                {contract.province ? ` - ${contract.province}` : ''}
                {contract.city ? `، ${contract.city}` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="year">سال شمسی</Label>
          <Select
            value={year.toString()}
            onValueChange={(v) => onYearChange(parseInt(v))}
            disabled={disabled}
          >
            <SelectTrigger id="year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y.toString()}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="month">ماه شمسی</Label>
          <Select
            value={month.toString()}
            onValueChange={(v) => onMonthChange(parseInt(v))}
            disabled={disabled}
          >
            <SelectTrigger id="month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m) => (
                <SelectItem key={m.value} value={m.value.toString()}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
