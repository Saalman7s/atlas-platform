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
  { title: 'داشبورد', path: '/dashboard/roshdaneh/mizban/overview', icon: 'home-2' },
  { title: 'میهمانان', path: '/dashboard/roshdaneh/mizban/guests', icon: 'people' },
  { title: 'وسایل نقلیه', path: '/dashboard/roshdaneh/mizban/vehicles', icon: 'car' },
  { title: 'خادمان', path: '/dashboard/roshdaneh/mizban/khadems', icon: 'people', roles: ['ADMIN'] },

  { heading: 'عملیات', modules: ['RECEPTION', 'GATE', 'DEPOSIT'] },
  { title: 'پذیرش', path: '/dashboard/roshdaneh/mizban/reception', icon: 'user-tick', modules: ['RECEPTION'] },
  { title: 'تردد', path: '/dashboard/roshdaneh/mizban/gate', icon: 'entrance-left', modules: ['GATE'] },
  { title: 'امانات', path: '/dashboard/roshdaneh/mizban/deposits', icon: 'safe-home', modules: ['DEPOSIT'] },

  { heading: 'مدیریت', roles: ['ADMIN'] },
  { title: 'دوره‌ها', path: '/dashboard/roshdaneh/mizban/events', icon: 'calendar', roles: ['ADMIN'] },
  { title: 'میهمانان همه‌ی دوره‌ها', path: '/dashboard/roshdaneh/mizban/guests?eventId=all', icon: 'people', roles: ['ADMIN'] },
  { title: 'گزارش دوره‌ها', path: '/dashboard/roshdaneh/mizban/reports', icon: 'chart-line', roles: ['ADMIN'] },
  { title: 'نظرسنجی', path: '/dashboard/roshdaneh/mizban/survey', icon: 'message-question', roles: ['ADMIN'] },
  { title: 'بخش‌های خادمان', path: '/dashboard/roshdaneh/mizban/khadem-departments', icon: 'category', roles: ['ADMIN'] },
  { title: 'کاربران', path: '/dashboard/roshdaneh/mizban/users', icon: 'user-square', roles: ['ADMIN'] },
  { title: 'تنظیمات', path: '/dashboard/roshdaneh/mizban/settings', icon: 'setting-2', roles: ['ADMIN'] },

  { heading: 'سامانه', roles: ['SUPERADMIN'] },
  { title: 'مستأجرها', path: '/dashboard/roshdaneh/mizban/tenants', icon: 'office-bag', roles: ['SUPERADMIN'] },
]
