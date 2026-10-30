// متن مشترک «به‌زودی» برای شش سگمنت اعتبار — کارت ۰۲ این ثابت را به `<ComingSoon>` می‌دهد،
// شش‌بار تایپ نمی‌کند. بی ایمپورت سروری (next/db) تا از کامپوننت کلاینت صفحه هم قابل‌خوانش باشد.
// منبع متن: PACK.md §۷ (title/icon/variant/bullets) — description با پاسخ قطعی سعید
// (۱۴۰۵/۰۸/۰۹، §۱۰ بند ۴) جایگزین شده، چون آن پاسخ صریحاً بر §۷ مقدم است.
// 🔴 `expectedSprint` عمداً نیست — فاز این قابلیت معلوم نیست (docs/core/COMING_SOON.md).

export interface ComingSoonContent {
  title: string
  description: string
  icon: string
  variant: 'page'
  bullets: string[]
}

export const CREDIT_COMING_SOON: ComingSoonContent = {
  title: 'سامانه اعتبار',
  description: 'این بخش به‌زودی در دسترس قرار می‌گیرد. سامانه اعتبار تعاونی در حال آماده‌سازی است.',
  icon: 'wallet',
  variant: 'page',
  bullets: [
    'درخواست و تخصیص اعتبار',
    'خرید اعتباری از فروشگاه‌های طرف قرارداد',
    'صدور معرفی‌نامه',
    'اقساط و کسر از حقوق',
  ],
}
