import { Users, Home, Building2, Calendar, Search } from 'lucide-react'
import type { MenuConfig } from './types'

export const MENU_SIDEBAR: MenuConfig = [
  { heading: 'داشبورد' },
  { title: 'خانه', path: '/dashboard', icon: Home },
  { heading: 'مدیریت' },
  { title: 'پیمان‌ها', path: '/dashboard/contracts', icon: Building2 },
  { title: 'پرسنل', path: '/dashboard/personnel', icon: Users },
  { title: 'حقوق ماهانه', path: '/dashboard/monthly-payroll', icon: Calendar },
  { title: 'جستجو با کد ملی', path: '/dashboard/lookup', icon: Search },
]

export const MENU_MEGA: MenuConfig = []

export const MENU_MEGA_MOBILE: MenuConfig = []

// نسخه‌ی بدون icon برای breadcrumb — چون Server Component ها نمی‌توانند component reference (icon) را
// به ToolbarBreadcrumbs (Client Component) پاس بدهند؛ ToolbarBreadcrumbs هم اصلاً به icon نیازی ندارد.
function stripIcons(items: MenuConfig): MenuConfig {
  return items.map(({ icon: _icon, children, ...rest }) => ({
    ...rest,
    ...(children ? { children: stripIcons(children) } : {}),
  }))
}

export const MENU_SIDEBAR_BREADCRUMBS: MenuConfig = stripIcons(MENU_SIDEBAR)
