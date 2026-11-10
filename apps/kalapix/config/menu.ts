export interface MenuItem {
  title: string
  path: string
  icon: string
}

export const sidebarMenu: MenuItem[] = [
  { title: 'داشبورد', path: '/dashboard', icon: 'home-2' },
  { title: 'محصولات', path: '/products', icon: 'barcode' },
  { title: 'کالاهای بی‌تصویر', path: '/missing-images', icon: 'picture' },
  { title: 'تصاویر', path: '/images', icon: 'picture' },
  { title: 'کاندیداها', path: '/candidates', icon: 'file-search' },
  { title: 'تطبیق‌های اسنپ', path: '/snapp-matches', icon: 'check-circle' },
  { title: 'فروشگاه‌ها', path: '/sites', icon: 'shop' },
  { title: 'کاربران', path: '/users', icon: 'profile-circle' },
]
