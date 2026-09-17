// تعریف آیتم‌های ToolbarMenu — ابزارهای پرکاربرد اپراتور (جلوی صندوق)، مستقیم در هدر

export interface LayoutMenuItem {
  title: string;
  path: string;
  icon: string;
  roles?: string[];
  feature?: 'sponsor' | 'exhibition';
  /** فاز ۲۴: نشان یکدست «به‌زودی» + گرفتن کلیک — برای هم‌شکلی با config/menu.ts */
  comingSoon?: boolean;
  expectedSprint?: string | number;
}

// آیتم‌هایی که در هدر (کنار لوگو) نمایش می‌یابند
export const TOOLBAR_MENU: LayoutMenuItem[] = [
  { title: 'فروش', path: '/pos', icon: 'shop' },
  { title: 'فاکتورها', path: '/invoices', icon: 'document' },
  { title: 'محصولات', path: '/products', icon: 'category' },
  // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: مرجوعی برای اپراتور هم باز شد (roles حذف شد) — همان
  // تصمیمی که در config/menu.ts (سایدبار) اعمال شده بود، این‌جا (منوی هدر) از قلم
  // افتاده بود چون این یک تعریف کاملاً جدا از همان منوست، نه همان لیست.
  { title: 'مرجوعی', path: '/returns', icon: 'arrow-circle-left' },
];

// مسیرهایی که در ToolbarMenu هستند — سایدبار آن‌ها را حذف می‌کند
export const TOOLBAR_PATHS = TOOLBAR_MENU.map((i) => i.path);
