// Source: vendor/metronic/.../account/members/team-info/components/team-info.tsx (الگوی کارت با Table درون‌کارتی)
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { vehicleTypeLabels } from '@/lib/constants/vehicle'
import { VehiclePlate } from '@/components/common/vehicle-plate'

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

export function GroupVehiclesCard({ vehicles }: { vehicles: VehicleRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>وسایل نقلیه ({vehicles.length})</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        {vehicles.length === 0 ? (
          <p className="p-5 text-center text-sm text-secondary-foreground">وسیله‌ی نقلیه‌ای ثبت نشده است</p>
        ) : (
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
        )}
      </CardContent>
    </Card>
  )
}
