// Source: apps/mizban/app/dashboard/reception/_components/vehicle-form.tsx (الگوی ورودی پلاک)
'use client'

import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CarPlateInput, MotorcyclePlateInput } from '@/components/common/plate-input'
import { vehicleTypeLabels } from '@/lib/constants/vehicle'
import type { VehicleFilterState } from './vehicles-panel'

export function VehicleFilterForm({
  value,
  onChange,
  onReset,
}: {
  value: VehicleFilterState
  onChange: (next: VehicleFilterState) => void
  onReset: () => void
}) {
  const hasFilter =
    !!value.carLeftDigits ||
    !!value.carLetter ||
    !!value.carRightDigits ||
    !!value.carRegionCode ||
    !!value.motoTopDigits ||
    !!value.motoBottomDigits

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>جست‌وجوی خودرو با پلاک</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent className="space-y-4">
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

        {hasFilter && (
          <Button type="button" variant="outline" size="sm" onClick={onReset}>
            <KeenIcon icon="cross" className="me-1 text-xs" />
            پاک کردن فیلتر
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
