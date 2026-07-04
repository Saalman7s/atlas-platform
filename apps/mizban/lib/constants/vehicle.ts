export const vehicleTypeLabels: Record<string, string> = {
  CAR: 'سواری',
  MOTORCYCLE: 'موتورسیکلت',
}

/** حروف مجاز پلاک خودروی سواری ایران (به‌جز حروف اختصاصی دیپلمات/نظامی و غیره). */
export const PLATE_LETTERS = [
  'الف', 'ب', 'پ', 'ت', 'ث', 'ج', 'د', 'ز', 'ژ', 'س', 'ش', 'ص', 'ط', 'ع',
  'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی',
]

type VehicleLike = {
  type: string
  carLeftDigits?: string | null
  carLetter?: string | null
  carRightDigits?: string | null
  carRegionCode?: string | null
  motoTopDigits?: string | null
  motoBottomDigits?: string | null
}

export function formatVehiclePlate(vehicle: VehicleLike): string {
  if (vehicle.type === 'CAR') {
    return `${vehicle.carLeftDigits ?? ''} ${vehicle.carLetter ?? ''} ${vehicle.carRightDigits ?? ''} ایران ${vehicle.carRegionCode ?? ''}`
  }
  return `${vehicle.motoTopDigits ?? ''} / ${vehicle.motoBottomDigits ?? ''}`
}
