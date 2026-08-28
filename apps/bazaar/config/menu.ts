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
  { title: 'محصولات', path: '/products', icon: 'category' },
  { title: 'تخصیص بارکد', path: '/barcode-assign', icon: 'barcode' },
  { title: 'ورود از فاکتور', path: '/import', icon: 'file-up' },
  { title: 'دسته‌بندی‌ها', path: '/categories', icon: 'row-horizontal' },
  { title: 'برندها', path: '/brands', icon: 'tag' },
  { title: 'شرکای پشتیبان', path: '/sponsors', icon: 'bank' },
  { title: 'تسویه با پشتیبان', path: '/settlement', icon: 'receipt-square' },
  { title: 'تسویه با تأمین‌کننده', path: '/settlement/suppliers', icon: 'wallet' },
]
