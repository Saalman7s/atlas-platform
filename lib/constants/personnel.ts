export const genderLabels: Record<string, string> = {
  MALE: 'مرد',
  FEMALE: 'زن',
}

export const employmentTypeLabels: Record<string, string> = {
  PERMANENT: 'رسمی',
  CONTRACT: 'قراردادی',
  TEMPORARY: 'پیمانی',
  HOURLY: 'ساعتی',
}

export const personnelStatusLabels: Record<string, string> = {
  ACTIVE: 'فعال',
  INACTIVE: 'غیرفعال',
  SUSPENDED: 'تعلیق',
  RETIRED: 'بازنشسته',
}

export const personnelStatusVariants: Record<string, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  SUSPENDED: 'warning',
  RETIRED: 'secondary',
}

export const iranProvinces = [
  'تهران', 'البرز', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی',
  'آذربایجان غربی', 'خوزستان', 'مازندران', 'گیلان', 'کرمانشاه', 'اردبیل',
  'سیستان و بلوچستان', 'کرمان', 'هرمزگان', 'لرستان', 'مرکزی', 'گلستان',
  'قم', 'قزوین', 'زنجان', 'سمنان', 'همدان', 'بوشهر', 'چهارمحال',
  'خراسان شمالی', 'خراسان جنوبی', 'کهگیلویه', 'ایلام', 'یزد',
  'گلستان', 'خوزستان',
]

export const iranBanks = [
  'ملی', 'ملت', 'صادرات', 'تجارت', 'سپه', 'رفاه', 'مسکن',
  'آینده', 'پاسارگاد', 'اقتصاد نوین', 'کشاورزی', 'توسعه صادرات',
  'سینا', 'شهر', 'دی', 'انصار', 'ایران زمین',
]

export const departments = [
  'مالی', 'اداری', 'فنی', 'بازرگانی', 'منابع انسانی',
  'حقوقی', 'فناوری اطلاعات', 'پشتیبانی', 'بازاریابی', 'مدیریت',
]
