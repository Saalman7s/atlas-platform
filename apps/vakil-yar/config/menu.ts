// Source: apps/mizban/config/menu.ts
export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger'
  children?: MenuItem[]
  roles?: string[]
  permissions?: string[]
  disabled?: boolean
  separator?: boolean
  heading?: string
}

// ماژول‌های پرونده/تقویم/مالی/رزومه در S1-D..S1-F به این منو اضافه می‌شوند.
export const sidebarMenu: MenuItem[] = [
  { heading: 'پیشخوان' },
  { title: 'داشبورد', path: '/dashboard', icon: 'home-2' },
]
