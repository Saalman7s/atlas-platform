// تعریف آیتم‌های ToolbarMenu — ابزارهای پرکاربرد اپراتور (جلوی صندوق)، مستقیم در هدر

export interface LayoutMenuItem {
  title: string;
  path: string;
  icon: string;
  roles?: string[];
  feature?: 'sponsor' | 'exhibition';
}

// آیتم‌هایی که در هدر (کنار لوگو) نمایش می‌یابند
export const TOOLBAR_MENU: LayoutMenuItem[] = [
  { title: 'فروش', path: '/pos', icon: 'shop' },
  { title: 'فاکتورها', path: '/invoices', icon: 'document' },
  { title: 'محصولات', path: '/products', icon: 'category' },
  { title: 'مرجوعی', path: '/returns', icon: 'arrow-circle-left', roles: ['ADMIN', 'SUPER_ADMIN'] },
];

// مسیرهایی که در ToolbarMenu هستند — سایدبار آن‌ها را حذف می‌کند
export const TOOLBAR_PATHS = TOOLBAR_MENU.map((i) => i.path);
