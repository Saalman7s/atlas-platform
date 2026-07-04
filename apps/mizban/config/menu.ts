// Source: apps/etebar/config/menu.ts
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

export const sidebarMenu: MenuItem[] = [
  { heading: 'پیشخوان' },
  { title: 'داشبورد', path: '/dashboard/overview', icon: 'home-2' },
  { title: 'میهمانان', path: '/dashboard/guests', icon: 'people' },
  { title: 'وسایل نقلیه', path: '/dashboard/vehicles', icon: 'car' },

  { heading: 'عملیات', roles: ['ADMIN', 'RECEPTION', 'GATE'] },
  { title: 'پذیرش', path: '/dashboard/reception', icon: 'user-tick', roles: ['ADMIN', 'RECEPTION'] },
  { title: 'تردد', path: '/dashboard/gate', icon: 'entrance-left', roles: ['ADMIN', 'GATE'] },
  { title: 'امانات', path: '/dashboard/deposits', icon: 'safe-home', roles: ['ADMIN', 'DEPOSIT'] },

  { heading: 'مدیریت', roles: ['ADMIN'] },
  { title: 'دوره‌ها', path: '/dashboard/events', icon: 'calendar', roles: ['ADMIN'] },
  { title: 'کاربران', path: '/dashboard/users', icon: 'user-square', roles: ['ADMIN'] },
  { title: 'تنظیمات', path: '/dashboard/settings', icon: 'setting-2', roles: ['ADMIN'] },

  { heading: 'سامانه', roles: ['SUPERADMIN'] },
  { title: 'مستأجرها', path: '/dashboard/tenants', icon: 'office-bag', roles: ['SUPERADMIN'] },
]
