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
}

export const sidebarMenu: MenuItem[] = [
  { heading: 'پیشخوان' },
  { title: 'داشبورد', path: '/dashboard/overview', icon: 'home-2' },
  // کارت ۱۰ ی pack ی chat — تنها آیتم افزوده‌ی آن کارت.
  { title: 'گفتگو', path: '/dashboard/chat', icon: 'message-text-2' },
  // کارت ۲۳ (موازی) صفحه‌اش را می‌سازد؛ تا فرود آن، این لینک ۴۰۴ می‌دهد.
  { title: 'کاربران', path: '/dashboard/users', icon: 'users' },
]
