import type { UnitDimension } from './lib/validation'

export interface UnitRow {
  id: string
  organizationId: string
  code: string
  name: string
  dimension: UnitDimension
  factorToBase: number
  decimals: number
  isSystem: boolean
  isActive: boolean
  note: string | null
  productCount: number
  createdAt: string
  updatedAt: string
}

export interface UnitListResponse {
  success: true
  data: {
    items: UnitRow[]
  }
}
