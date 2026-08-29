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

export const sidebarMenu: MenuItem[] = [
  { title: 'فروش', path: '/pos', icon: 'shop' },
  { title: 'شیفت‌ها', path: '/shifts', icon: 'time' },
  { title: 'گزارش‌ها', path: '/reports', icon: 'chart-line', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'محصولات', path: '/products', icon: 'category' },
  { title: 'تخصیص بارکد', path: '/barcode-assign', icon: 'barcode' },
  { title: 'ثبت سریع هایپرمارکت', path: '/products/hypermarket-quick-add', icon: 'basket' },
  { title: 'ورود از فاکتور', path: '/import', icon: 'file-up', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'دسته‌بندی‌ها', path: '/categories', icon: 'row-horizontal', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'برندها', path: '/brands', icon: 'tag', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'شرکای پشتیبان', path: '/sponsors', icon: 'bank', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'تسویه با پشتیبان', path: '/settlement', icon: 'receipt-square', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'تسویه با تأمین‌کننده', path: '/settlement/suppliers', icon: 'wallet', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'مرجوعی و ابطال', path: '/returns', icon: 'arrow-circle-left', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'انبار', path: '/inventory', icon: 'archive', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { title: 'کاربران', path: '/users', icon: 'people', roles: ['SUPER_ADMIN'] },
  { title: 'پروفایل', path: '/profile', icon: 'user' },
]
