// Source: apps/mizban/app/dashboard/reception/_components/member-form.tsx (ساختار فرم افزودن به گروه)
'use client'

import { useState } from 'react'
import { Label } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { CarPlateInput, MotorcyclePlateInput } from '@/bonyad/components/common/plate-input'
import { vehicleTypeLabels } from '@/bonyad/lib/hosting/constants/vehicle'
import { addVehicleSchema, type AddVehicleValues } from '@/bonyad/lib/hosting/validations/vehicle'
import { useAddVehicle } from '@/bonyad/hooks/use-reception'

export function VehicleForm({
  groupId,
  onCancel,
  onAdded,
}: {
  groupId: string
  onCancel: () => void
  onAdded: (vehicle: unknown) => void
}) {
  const [type, setType] = useState<'CAR' | 'MOTORCYCLE'>('CAR')
  const [carLeftDigits, setCarLeftDigits] = useState('')
  const [carLetter, setCarLetter] = useState('')
  const [carRightDigits, setCarRightDigits] = useState('')
  const [carRegionCode, setCarRegionCode] = useState('')
  const [motoTopDigits, setMotoTopDigits] = useState('')
  const [motoBottomDigits, setMotoBottomDigits] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const addMutation = useAddVehicle(groupId)

  async function handleSubmit() {
    setError(null)
    const payload: AddVehicleValues =
      type === 'CAR'
        ? { type: 'CAR', carLeftDigits, carLetter, carRightDigits, carRegionCode, note }
        : { type: 'MOTORCYCLE', motoTopDigits, motoBottomDigits, note }

    const parsed = addVehicleSchema.safeParse(payload)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'اطلاعات پلاک نامعتبر است')
      return
    }

    const res = await addMutation.mutateAsync(parsed.data)
    onAdded(res.data)
  }

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <div className="space-y-1.5 max-w-40">
        <Label>نوع خودرو</Label>
        <Select value={type} onValueChange={(v) => setType(v as 'CAR' | 'MOTORCYCLE')}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(vehicleTypeLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>شماره پلاک</Label>
        {type === 'CAR' ? (
          <CarPlateInput
            leftDigits={carLeftDigits}
            letter={carLetter}
            rightDigits={carRightDigits}
            regionCode={carRegionCode}
            onChange={(next) => {
              setCarLeftDigits(next.leftDigits)
              setCarLetter(next.letter)
              setCarRightDigits(next.rightDigits)
              setCarRegionCode(next.regionCode)
            }}
          />
        ) : (
          <MotorcyclePlateInput
            topDigits={motoTopDigits}
            bottomDigits={motoBottomDigits}
            onChange={(next) => {
              setMotoTopDigits(next.topDigits)
              setMotoBottomDigits(next.bottomDigits)
            }}
          />
        )}
        {error && <p className="text-destructive text-xs mt-1">{error}</p>}
      </div>

      <div className="space-y-1.5 max-w-sm">
        <Label htmlFor="vehicleNote">
          {type === 'CAR' ? 'نام خودرو' : 'مدل موتورسیکلت'} <span className="text-destructive">*</span>
        </Label>
        <Input id="vehicleNote" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>انصراف</Button>
        <Button type="button" variant="primary" disabled={addMutation.isPending} onClick={handleSubmit}>
          {addMutation.isPending ? 'در حال ثبت...' : 'ثبت خودرو'}
        </Button>
      </div>
    </div>
  )
}
