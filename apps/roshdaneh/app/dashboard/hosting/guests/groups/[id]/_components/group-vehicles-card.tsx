// Source: vendor/metronic/.../account/members/team-info/components/team-info.tsx (الگوی کارت با Table درون‌کارتی)
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { vehicleTypeLabels } from '@/bonyad/lib/hosting/constants/vehicle'
import { VehiclePlate } from '@/bonyad/components/common/vehicle-plate'
import { VehicleForm } from '@/app/dashboard/hosting/reception/_components/vehicle-form'

export interface VehicleRow {
  id: string
  type: string
  carLeftDigits?: string | null
  carLetter?: string | null
  carRightDigits?: string | null
  carRegionCode?: string | null
  motoTopDigits?: string | null
  motoBottomDigits?: string | null
  note?: string | null
}

export function GroupVehiclesCard({ groupId, vehicles }: { groupId: string; vehicles: VehicleRow[] }) {
  const router = useRouter()
  const [showVehicleForm, setShowVehicleForm] = useState(false)

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>وسایل نقلیه ({vehicles.length})</CardTitle>
        </CardHeading>
        {!showVehicleForm && (
          <Button type="button" variant="outline" size="sm" onClick={() => setShowVehicleForm(true)}>
            <KeenIcon icon="plus" className="me-1 text-xs" />
            افزودن خودرو
          </Button>
        )}
      </CardHeader>
      {vehicles.length > 0 && (
        <CardContent className="kt-scrollable-x-auto p-0">
          <Table className="align-middle text-sm">
            <TableBody>
              {vehicles.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="py-2.5">
                    <Badge variant="secondary">{vehicleTypeLabels[v.type]}</Badge>
                  </TableCell>
                  <TableCell className="py-2.5">
                    {v.type === 'CAR' ? (
                      <VehiclePlate
                        type="CAR"
                        carLeftDigits={v.carLeftDigits}
                        carLetter={v.carLetter}
                        carRightDigits={v.carRightDigits}
                        carRegionCode={v.carRegionCode}
                      />
                    ) : (
                      <VehiclePlate type="MOTORCYCLE" motoTopDigits={v.motoTopDigits} motoBottomDigits={v.motoBottomDigits} />
                    )}
                  </TableCell>
                  <TableCell className="py-2.5 text-secondary-foreground">{v.note ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      )}
      {vehicles.length === 0 && !showVehicleForm && (
        <CardContent>
          <p className="p-5 text-center text-sm text-secondary-foreground">وسیله‌ی نقلیه‌ای ثبت نشده است</p>
        </CardContent>
      )}
      {showVehicleForm && (
        <CardContent>
          <VehicleForm
            groupId={groupId}
            onCancel={() => setShowVehicleForm(false)}
            onAdded={() => {
              setShowVehicleForm(false)
              router.refresh()
            }}
          />
        </CardContent>
      )}
    </Card>
  )
}
