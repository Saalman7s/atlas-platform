export const ITEMS_PER_PAGE = 10
export const MAX_FILE_SIZE = 5 * 1024 * 1024
export const DATE_FORMAT = 'jYYYY/jMM/jDD'

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  OPERATOR: 'OPERATOR',
  SUPPLIER: 'SUPPLIER',
  ORGANIZATION_ADMIN: 'ORGANIZATION_ADMIN',
  PERSONNEL: 'PERSONNEL',
} as const

export const iranProvinces = [
  'تهران', 'البرز', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی',
  'آذربایجان غربی', 'خوزستان', 'مازندران', 'گیلان', 'کرمانشاه', 'اردبیل',
  'سیستان و بلوچستان', 'کرمان', 'هرمزگان', 'لرستان', 'مرکزی', 'گلستان',
  'قم', 'قزوین', 'زنجان', 'سمنان', 'همدان', 'بوشهر', 'چهارمحال',
  'خراسان شمالی', 'خراسان جنوبی', 'کهگیلویه', 'ایلام', 'یزد',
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

export const SETTINGS_GROUPS: Record<string, string> = {
  general: 'عمومی',
  credit: 'اعتبارات و اقساط',
  notification: 'اعلان‌ها',
  ui: 'ظاهر',
}
