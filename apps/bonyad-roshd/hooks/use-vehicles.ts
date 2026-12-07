// Source: apps/mizban/hooks/use-dashboard.ts (الگوی query سمت سرور)
import { useQuery } from '@tanstack/react-query'

export interface VehicleSearchParams {
  type?: 'CAR' | 'MOTORCYCLE'
  carLeftDigits?: string
  carLetter?: string
  carRightDigits?: string
  carRegionCode?: string
  motoTopDigits?: string
  motoBottomDigits?: string
  search?: string
  sortBy?: string
  sortOrder?: string
  page: number
  pageSize: number
}

export function useVehiclesList(params: VehicleSearchParams) {
  return useQuery({
    queryKey: ['vehicles', 'list', params],
    queryFn: async () => {
      const qs = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) })
      if (params.type) qs.set('type', params.type)
      if (params.carLeftDigits) qs.set('carLeftDigits', params.carLeftDigits)
      if (params.carLetter) qs.set('carLetter', params.carLetter)
      if (params.carRightDigits) qs.set('carRightDigits', params.carRightDigits)
      if (params.carRegionCode) qs.set('carRegionCode', params.carRegionCode)
      if (params.motoTopDigits) qs.set('motoTopDigits', params.motoTopDigits)
      if (params.motoBottomDigits) qs.set('motoBottomDigits', params.motoBottomDigits)
      if (params.search) qs.set('search', params.search)
      if (params.sortBy) qs.set('sortBy', params.sortBy)
      if (params.sortOrder) qs.set('sortOrder', params.sortOrder)
      const res = await fetch(`/api/hosting/vehicles?${qs}`)
      if (!res.ok) throw new Error('خطا در دریافت فهرست وسایل نقلیه')
      return res.json()
    },
  })
}
