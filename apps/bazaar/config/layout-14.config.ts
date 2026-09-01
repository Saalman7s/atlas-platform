// تعریف آیتم‌های ToolbarMenu (نوار افقی زیر هدر) و icon rail سایدبار
// ToolbarMenu: ابزارهای پرکاربرد اپراتور (جلوی صندوق)
// Sidebar: ابزارهای مدیریتی و کم‌کاربردتر

export interface LayoutMenuItem {
  title: string;
  path: string;
  icon: string;
  roles?: string[];
  feature?: 'sponsor' | 'exhibition';
}

// آیتم‌هایی که در نوار افقی ابزار (زیر هدر) نمایش می‌یابند
export const TOOLBAR_MENU: LayoutMenuItem[] = [
  { title: 'فروش', path: '/pos', icon: 'shop' },
  { title: 'فاکتورها', path: '/invoices', icon: 'document' },
  { title: 'محصولات', path: '/products', icon: 'category' },
  { title: 'مرجوعی', path: '/returns', icon: 'arrow-circle-left', roles: ['ADMIN', 'SUPER_ADMIN'] },
];

// مسیرهایی که در ToolbarMenu هستند — سایدبار آن‌ها را حذف می‌کند
export const TOOLBAR_PATHS = TOOLBAR_MENU.map((i) => i.path);

// بخش‌های icon rail سایدبار
export interface SidebarSection {
  key: string;
  title: string;
  icon: string;
  rootPaths: string[];
}

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    key: 'operations',
    title: 'عملیات',
    icon: 'time',
    rootPaths: ['/shifts', '/reports'],
  },
  {
    key: 'goods',
    title: 'کالا',
    icon: 'category',
    rootPaths: ['/barcode-assign', '/products/hypermarket-quick-add', '/import', '/categories', '/brands', '/inventory'],
  },
  {
    key: 'finance',
    title: 'مالی',
    icon: 'receipt-square',
    rootPaths: ['/sponsors', '/settlement'],
  },
  {
    key: 'admin',
    title: 'مدیریت',
    icon: 'setting-2',
    rootPaths: ['/users', '/settings'],
  },
];
