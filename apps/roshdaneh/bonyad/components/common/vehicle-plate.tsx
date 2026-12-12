// Source: طراحی اختصاصی برای شبیه‌سازی پلاک خودروی ایرانی (بدون معادل مستقیم در Metronic)
import { toPersianDigits } from '@/bonyad/lib/hosting/constants/vehicle'

interface CarPlateProps {
  type: 'CAR'
  carLeftDigits?: string | null
  carLetter?: string | null
  carRightDigits?: string | null
  carRegionCode?: string | null
}

interface MotorcyclePlateProps {
  type: 'MOTORCYCLE'
  motoTopDigits?: string | null
  motoBottomDigits?: string | null
}

export function VehiclePlate(props: CarPlateProps | MotorcyclePlateProps) {
  if (props.type === 'MOTORCYCLE') {
    return (
      <div
        dir="ltr"
        className="inline-flex flex-col items-center justify-center gap-0.5 rounded-md border-2 border-black bg-white px-3 py-1 text-black"
      >
        <span className="text-xs font-bold leading-none tracking-widest">{toPersianDigits(props.motoTopDigits)}</span>
        <span className="text-sm font-bold leading-none tracking-widest">{toPersianDigits(props.motoBottomDigits)}</span>
      </div>
    )
  }

  return (
    <div
      dir="ltr"
      className="inline-flex h-9 items-stretch overflow-hidden rounded-md border-2 border-black bg-white text-black"
    >
      <div className="flex items-center gap-1.5 px-2.5 text-sm font-bold tracking-wide">
        <span>{toPersianDigits(props.carLeftDigits)}</span>
        <span>{props.carLetter}</span>
        <span>{toPersianDigits(props.carRightDigits)}</span>
      </div>
      <div className="flex items-center justify-center border-s-2 border-black bg-blue-600 px-1.5 text-white">
        <span className="text-xs font-bold leading-none">{toPersianDigits(props.carRegionCode)}</span>
      </div>
    </div>
  )
}
