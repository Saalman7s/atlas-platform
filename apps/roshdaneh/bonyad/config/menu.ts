// Source: apps/etebar/config/menu.ts
export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger'
  children?: MenuItem[]
  roles?: string[]
  /** برای OPERATOR: نمایش داده می‌شود اگر حداقل یکی از این ماژول‌ها را داشته باشد. ADMIN/SUPERADMIN همیشه می‌بینند. */
  modules?: string[]
  permissions?: string[]
  disabled?: boolean
  separator?: boolean
  heading?: string
}

export const sidebarMenu: MenuItem[] = [
  { heading: 'پیشخوان' },
  { title: 'داشبورد', path: '/dashboard/hosting/overview', icon: 'home-2' },
  { title: 'میهمانان', path: '/dashboard/hosting/guests', icon: 'people' },
  { title: 'وسایل نقلیه', path: '/dashboard/hosting/vehicles', icon: 'car' },
  { title: 'خادمان', path: '/dashboard/hosting/khadems', icon: 'people', roles: ['ADMIN', 'SUPERADMIN'] },

  { heading: 'عملیات', modules: ['RECEPTION', 'GATE', 'DEPOSIT'] },
  { title: 'پذیرش', path: '/dashboard/hosting/reception', icon: 'user-tick', modules: ['RECEPTION'] },
  { title: 'تردد', path: '/dashboard/hosting/gate', icon: 'entrance-left', modules: ['GATE'] },
  { title: 'امانات', path: '/dashboard/hosting/deposits', icon: 'safe-home', modules: ['DEPOSIT'] },

  { heading: 'مدیریت', roles: ['ADMIN'] },
  { title: 'دوره‌ها', path: '/dashboard/hosting/events', icon: 'calendar', roles: ['ADMIN', 'SUPERADMIN'] },
  { title: 'میهمانان همه‌ی دوره‌ها', path: '/dashboard/hosting/guests?eventId=all', icon: 'people', roles: ['ADMIN', 'SUPERADMIN'] },
  { title: 'گزارش دوره‌ها', path: '/dashboard/hosting/reports', icon: 'chart-line', roles: ['ADMIN', 'SUPERADMIN'] },
  { title: 'نظرسنجی', path: '/dashboard/hosting/survey', icon: 'message-question', roles: ['ADMIN', 'SUPERADMIN'] },
  { title: 'بخش‌های خادمان', path: '/dashboard/hosting/khadem-departments', icon: 'category', roles: ['ADMIN', 'SUPERADMIN'] },
  { title: 'کاربران', path: '/dashboard/hosting/users', icon: 'user-square', roles: ['ADMIN', 'SUPERADMIN'] },
  { title: 'تنظیمات', path: '/dashboard/hosting/settings', icon: 'setting-2', roles: ['ADMIN', 'SUPERADMIN'] },

  { heading: 'سامانه', roles: ['SUPERADMIN'] },
  { title: 'مستأجرها', path: '/dashboard/hosting/tenants', icon: 'office-bag', roles: ['SUPERADMIN'] },
]
