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
  // کارت ۲۸ ی pack ی chat — تنها آیتم افزوده‌ی آن کارت.
  // کارت ۶۶: `roles: ['OWNER']` حذف شد — دسترسی از سرور (DB + scopeFor) می‌آید،
  // نه از JWT. `requires: 'console'` ⇒ SidebarMenu این آیتم را فقط وقتی
  // ConsoleAccessContext مقدار `true` دارد نشان می‌دهد (گیت واقعی سمت سرور
  // در هر مسیر app/api/console/** است، کارت ۲۹؛ این فقط آیتم را پنهان می‌کند).
  { title: 'کنسول سشن‌ها (ثبت دستگاه)', path: '/dashboard/console', icon: 'technology-4', requires: 'console' },
]
