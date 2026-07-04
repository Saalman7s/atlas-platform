'use client'

import { useState } from 'react'
import { VehicleFilterForm } from './vehicle-filter-form'
import { VehiclesTable } from './vehicles-table'

export interface VehicleFilterState {
  type: 'CAR' | 'MOTORCYCLE'
  carLeftDigits: string
  carLetter: string
  carRightDigits: string
  carRegionCode: string
  motoTopDigits: string
  motoBottomDigits: string
}

const initialFilter: VehicleFilterState = {
  type: 'CAR',
  carLeftDigits: '',
  carLetter: '',
  carRightDigits: '',
  carRegionCode: '',
  motoTopDigits: '',
  motoBottomDigits: '',
}

export function VehiclesPanel() {
  const [filter, setFilter] = useState<VehicleFilterState>(initialFilter)

  return (
    <div className="space-y-5">
      <VehicleFilterForm value={filter} onChange={setFilter} onReset={() => setFilter(initialFilter)} />
      <VehiclesTable filter={filter} />
    </div>
  )
}
