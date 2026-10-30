export const DEFAULT_SYSTEM_SETTINGS = [
  { key: 'system.name', value: 'سامانه مدیریت اعتبارات', label: 'نام سامانه', group: 'general', type: 'text' },
  { key: 'system.company', value: 'شرکت نمونه', label: 'نام شرکت', group: 'general', type: 'text' },
  { key: 'system.phone', value: '021-12345678', label: 'تلفن پشتیبانی', group: 'general', type: 'text' },
  { key: 'system.email', value: 'info@example.com', label: 'ایمیل پشتیبانی', group: 'general', type: 'text' },
  { key: 'credit.defaultInterestRate', value: '4', label: 'نرخ سود پیش‌فرض (%)', group: 'credit', type: 'number' },
  { key: 'credit.maxAmount', value: '500000000', label: 'سقف اعتبار (ریال)', group: 'credit', type: 'number' },
  { key: 'credit.maxInstallments', value: '36', label: 'حداکثر تعداد اقساط', group: 'credit', type: 'number' },
  { key: 'credit.gracePeriodDays', value: '5', label: 'مهلت ارفاقی (روز)', group: 'credit', type: 'number' },
  { key: 'installment.latePenaltyRate', value: '2', label: 'نرخ جریمه تأخیر (%)', group: 'credit', type: 'number' },
  { key: 'installment.reminderDaysBefore', value: '3', label: 'یادآوری قبل از سررسید (روز)', group: 'credit', type: 'number' },
  { key: 'notification.contractExpiryDays', value: '30', label: 'هشدار انقضای قرارداد (روز)', group: 'notification', type: 'number' },
  { key: 'notification.autoGenerate', value: 'true', label: 'تولید خودکار اعلان‌ها', group: 'notification', type: 'boolean' },
  { key: 'ui.pageSize', value: '10', label: 'تعداد ردیف در هر صفحه', group: 'ui', type: 'select' },
  { key: 'ui.dateFormat', value: 'jYYYY/jMM/jDD', label: 'فرمت تاریخ', group: 'ui', type: 'select' },
  { key: 'identity_mode_registration', value: 'off', label: 'حالت احراز هویت ثبت‌نام', group: 'identity', type: 'select' },
  { key: 'identity_mode_share_purchase', value: 'off', label: 'حالت احراز هویت خرید سهم', group: 'identity', type: 'select' },
  { key: 'roster_enforce_share_purchase', value: 'false', label: 'الزام حضور در آخرین لیست کارکنان برای خرید سهم', group: 'identity', type: 'boolean' },
  { key: 'shares.issuanceFee', value: '500000', label: 'کارمزد صدور سهام (ریال)', group: 'shares', type: 'number' },
  { key: 'shares.minQuantity', value: '20', label: 'حداقل تعداد سهم هر عضو', group: 'shares', type: 'number' },
  { key: 'shares.maxQuantity', value: '20', label: 'سقف تعداد سهم هر عضو', group: 'shares', type: 'number' },
  // گروه ثبت‌نام — کارت ۰۳ و ۰۶
  { key: 'registration.allowOffRoster', value: 'false', label: 'ثبت‌نام افراد خارج از فهرست پرسنل', group: 'registration', type: 'boolean' },
  { key: 'registration.offRosterApproval', value: 'ADMIN', label: 'نحوهٔ تأیید ثبت‌نام خارج از فهرست', group: 'registration', type: 'select' },
  // گروه مهلت ثبت‌نام/خرید — مقدار خالی = بی مهلت؛ تاریخ به فرمت Gregorian YYYY-MM-DD (خروجی JalaliDatePicker)
  { key: 'enrollment.deadlineDate', value: '', label: 'تاریخ پایان مهلت (شمسی)', group: 'enrollment', type: 'date' },
  { key: 'enrollment.closeRegistration', value: 'false', label: 'بستن ثبت‌نام پس از مهلت', group: 'enrollment', type: 'boolean' },
  { key: 'enrollment.closePurchase', value: 'false', label: 'بستن خرید سهم پس از مهلت', group: 'enrollment', type: 'boolean' },
  { key: 'enrollment.closedMessage', value: 'مهلت ثبت‌نام/خرید سهام به پایان رسیده است.', label: 'پیام نمایش‌داده‌شده پس از مهلت', group: 'enrollment', type: 'text' },
  // گروه سامانه اعتبار — کارت ۰۰ ی credit-module-toggle (پیش‌فرض خاموش؛ تعاونی گاز امروز اعتبار ندارد)
  { key: 'creditModule.enabled', value: 'false', label: 'سامانه اعتبار فعال', group: 'creditModule', type: 'boolean' },
] as const

export const SETTINGS_GROUPS: Record<string, string> = {
  general: 'عمومی',
  credit: 'اعتبارات و اقساط',
  notification: 'اعلان‌ها',
  ui: 'ظاهر',
  identity: 'احراز هویت',
  shares: 'سهام',
  registration: 'ثبت‌نام',
  enrollment: 'مهلت ثبت‌نام/خرید',
  creditModule: 'سامانه اعتبار',
}

export const SETTINGS_SELECT_OPTIONS: Record<string, string[]> = {
  'ui.pageSize': ['5', '10', '20', '50'],
  'ui.dateFormat': ['jYYYY/jMM/jDD', 'jYYYY-jMM-jDD', 'jDD jMMMM jYYYY'],
  identity_mode_registration: ['off', 'shadow', 'enforce'],
  identity_mode_share_purchase: ['off', 'shadow', 'enforce'],
  'registration.offRosterApproval': ['NONE', 'ADMIN'],
}
