export const genderLabels: Record<string, string> = {
  MALE: 'مرد',
  FEMALE: 'زن',
}

export const employmentTypeLabels: Record<string, string> = {
  PERMANENT: 'رسمی',
  CONTRACT: 'قراردادی',
  THIRD_PARTY: 'ارکان ثالث',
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
]

// لیست بانک‌های ایران (یکپارچه با expense)
export const iranBanks = [
  'بانک ملی ایران',
  'بانک سپه',
  'بانک توسعه صادرات ایران',
  'بانک صنعت و معدن',
  'بانک کشاورزی',
  'بانک مسکن',
  'بانک پست بانک ایران',
  'بانک توسعه تعاون',
  'بانک اقتصاد نوین',
  'بانک پارسیان',
  'بانک پاسارگاد',
  'بانک کارآفرین',
  'بانک سامان',
  'بانک سینا',
  'بانک سرمایه',
  'بانک شهر',
  'بانک دی',
  'بانک صادرات ایران',
  'بانک ملت',
  'بانک تجارت',
  'بانک رفاه کارگران',
  'بانک آینده',
  'بانک انصار',
  'بانک ایران زمین',
  'بانک خاورمیانه',
  'بانک حکمت ایرانیان',
  'بانک گردشگری',
  'بانک قرض‌الحسنه مهر ایران',
  'بانک قرض‌الحسنه رسالت',
  'بانک قرض‌الحسنه مهر اقتصاد',
  'بانک قوامین',
  'بانک ایران ونزوئلا',
  'بانک مرکزی ایران',
  'موسسه اعتباری کوثر',
  'موسسه اعتباری توسعه',
  'موسسه اعتباری ملل',
]

export const permanentTypeLabels: Record<string, string> = {
  OLD_HIRE: 'استخدام قدیم',
  CLAUSE_VAV: 'بند واو',
  CLAUSE_DAL: 'بند دال',
}

export const employmentStatusLabels: Record<string, string> = {
  ACTIVE: 'شاغل',
  RETIRED: 'بازنشسته',
}
