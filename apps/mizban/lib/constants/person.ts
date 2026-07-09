export const genderLabels: Record<string, string> = {
  MALE: 'مرد',
  FEMALE: 'زن',
}

export const ageGroupLabels: Record<string, string> = {
  UNDER_10: 'زیر ۱۰ سال',
  OVER_10: 'بالای ۱۰ سال',
}

export const idDocTypeLabels: Record<string, string> = {
  NATIONAL_CARD: 'کارت ملی',
  BIRTH_CERT: 'شناسنامه',
  DRIVER_LICENSE: 'گواهینامه',
  VEHICLE_CARD: 'کارت خودرو',
  OTHER: 'سایر',
}

export const personStatusLabels: Record<string, string> = {
  REGISTERED: 'ثبت‌نام شده',
  ADMITTED: 'پذیرفته‌شده',
  EXITED: 'خارج شده',
  NO_SHOW: 'انصراف از حضور',
  CANCELLED: 'لغو شده (ثبت اشتباه)',
}

export const personStatusVariants: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info'> = {
  REGISTERED: 'info',
  ADMITTED: 'success',
  EXITED: 'secondary',
  NO_SHOW: 'destructive',
  CANCELLED: 'outline',
}

export const presenceStatusLabels: Record<string, string> = {
  INSIDE: 'حاضر',
  TEMP_OUT: 'خروج موقت',
  NOT_ENTERED: 'وارد نشده',
}
