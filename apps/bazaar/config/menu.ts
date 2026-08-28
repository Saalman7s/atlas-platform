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
  { title: 'محصولات', path: '/products', icon: 'category' },
  { title: 'دسته‌بندی‌ها', path: '/categories', icon: 'row-horizontal' },
  { title: 'برندها', path: '/brands', icon: 'tag' },
]
