// Source: apps/mizban/components/common/list-toolbar.tsx (الگوی دکمه‌ی فیلتر با Popover)
'use client'

import { Filter } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CarPlateInput, MotorcyclePlateInput } from '@/components/common/plate-input'
import { vehicleTypeLabels } from '@/lib/constants/vehicle'
import type { VehicleFilterState } from './vehicles-table'

export function VehicleFilterForm({
  value,
  onChange,
  onReset,
}: {
  value: VehicleFilterState
  onChange: (next: VehicleFilterState) => void
  onReset: () => void
}) {
  const activeCount = [
    value.carLeftDigits,
    value.carLetter,
    value.carRightDigits,
    value.carRegionCode,
    value.motoTopDigits,
    value.motoBottomDigits,
  ].filter(Boolean).length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Filter className="size-3.5" />
          جست‌وجوی دقیق پلاک
          {activeCount > 0 && (
            <Badge size="sm" variant="outline" className="ms-1">
              {activeCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-3" align="start">
        <div className="space-y-3">
          <div className="space-y-1.5 max-w-40">
            <Label>نوع خودرو</Label>
            <Select value={value.type} onValueChange={(v) => onChange({ ...value, type: v as 'CAR' | 'MOTORCYCLE' })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(vehicleTypeLabels).map(([v, label]) => (
                  <SelectItem key={v} value={v}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>شماره پلاک (کامل یا بخشی از آن)</Label>
            {value.type === 'CAR' ? (
              <CarPlateInput
                leftDigits={value.carLeftDigits}
                letter={value.carLetter}
                rightDigits={value.carRightDigits}
                regionCode={value.carRegionCode}
                onChange={(next) =>
                  onChange({
                    ...value,
                    carLeftDigits: next.leftDigits,
                    carLetter: next.letter,
                    carRightDigits: next.rightDigits,
                    carRegionCode: next.regionCode,
                  })
                }
              />
            ) : (
              <MotorcyclePlateInput
                topDigits={value.motoTopDigits}
                bottomDigits={value.motoBottomDigits}
                onChange={(next) => onChange({ ...value, motoTopDigits: next.topDigits, motoBottomDigits: next.bottomDigits })}
              />
            )}
          </div>

          {activeCount > 0 && (
            <Button variant="ghost" size="sm" className="w-full h-7 text-xs" onClick={onReset}>
              پاک کردن
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
