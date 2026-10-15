// رشته‌های فارسی پنل امنیت کنسول — الگو: app/dashboard/users/_strings.ts
export const consoleSecurityStrings = {
  title: 'باز کردن کنسول',
  description: 'یک کد پیامکی به موبایل خودتان ارسال می‌شود. وارد کردن کد درست روی این دستگاه، فعل‌های نوشتن را برای ۱۵ دقیقه باز می‌کند.',
  deviceLabelPlaceholder: 'نام این دستگاه (مثلاً «موبایل سعید»)',
  sendCode: 'ارسال کد',
  codeSent: 'کد پیامکی ارسال شد — اگر پیامک نرسید، از لاگ سرور (dev) بخوانید.',
  codePlaceholder: 'کد ۶ رقمی',
  verify: 'تأیید و باز کردن',
  cancel: 'انصراف',
  unlocked: 'باز شد',
  newDeviceEnrolled: 'این دستگاه برای اولین بار پین شد.',
  genericError: 'خطایی رخ داد — دوباره تلاش کنید',
  rateLimited: 'تعداد تلاش بیش از حد مجاز — ۱۰ دقیقه بعد دوباره تلاش کنید',
} as const
