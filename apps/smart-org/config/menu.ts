// Source: apps/mizban/config/menu.ts (الگو) — سه آیتم: داشبورد، گفتگو، کاربران؛
// آیتم‌های «طرف‌حساب‌ها»/«اسناد»/«وظایف» در کارت‌های بعدی (۶/۷/۸) اضافه می‌شوند.
export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger'
  children?: MenuItem[]
  /** گیت بر اساس WorkspaceRole (lib/authz — کارت ۷) */
  roles?: string[]
  permissions?: string[]
  disabled?: boolean
  separator?: boolean
  heading?: string
  /**
   * کارت ۶۶: آیتم‌هایی که دسترسی‌شان از سرور (DB) می‌آید، نه از JWT.
   * `'console'` ⇒ نمایش فقط وقتی `showConsole` در `ConsoleAccessContext` برابر `true` است.
   * این فیلد **جای** `roles` نیست — مکمل آن است.
   */
  requires?: 'console'
  /**
   * کارت ۱۳: آیتم‌هایی که به جای ناوبری، یک اکشن اجرا می‌کنند.
   * `'about'` ⇒ دیالوگ «درباره‌ی سازمان هوشمند» را باز می‌کند.
   * آیتم با `action` نه `path` دارد نه `disabled` — فقط در sidebar-menu.tsx رندر خاصی می‌گیرد.
   */
  action?: 'about'
}

export const sidebarMenu: MenuItem[] = [
  { heading: 'پیشخوان' },
  { title: 'داشبورد', path: '/dashboard/overview', icon: 'home-2' },
  // کارت ۱۰ ی pack ی chat — تنها آیتم افزوده‌ی آن کارت.
  { title: 'گفتگو', path: '/dashboard/chat', icon: 'message-text-2' },
  // کارت ۲۳ (موازی) صفحه‌اش را می‌سازد؛ تا فرود آن، این لینک ۴۰۴ می‌دهد.
  { title: 'کاربران', path: '/dashboard/users', icon: 'users' },
  // کارت ۳ ی pack ی demo
  { title: 'چارت سازمانی', path: '/dashboard/org-chart', icon: 'chart-line-up' },
  // کارت ۲۸ / تصمیم سعید ۱۴۰۵/۰۸/۱۴: «مدیریت دستگاه‌ها» از سایدبار به منوی
  // کاربر در هدر رفت (فقط برای کسانی که console دسترسی دارند).
  // آیتم زیر کامنت‌شده نگه می‌داریم تا path و requires فراموش نشود:
  // { title: 'مدیریت دستگاه‌ها', path: '/dashboard/console', icon: 'technology-4', requires: 'console' },
  // کارت ۱۳: «درباره» — اکشن، نه ناوبری؛ آیکن lucide Info در sidebar-menu.tsx
  { title: 'درباره‌ی سازمان هوشمند', action: 'about' },
]
