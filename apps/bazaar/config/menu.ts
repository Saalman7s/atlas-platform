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
  /**
   * فاز ۱۵: این آیتم فقط وقتی دیده می‌شود که ماژول مربوطه در تنظیمات فروشگاه روشن باشد.
   * فروشگاهی که طرح شرکت پشتیبان ندارد نباید «شرکای پشتیبان» و «تسویه با پشتیبان» را
   * در منو ببیند — منوی پر از گزینه‌های بی‌ربط، اپراتور را کند و گیج می‌کند.
   */
  feature?: 'sponsor' | 'exhibition' | 'capital'
  /**
   * فاز ۱۵: آیتم‌های `primary` همیشه در نوار بالا دیده می‌شوند، بقیه زیر منوی «بیشتر».
   * دلیل: فهرست صفحه‌ها به ۱۸ تا رسیده و روی نمایشگر یک صندوق (۱۳۶۶ پیکسل) نوار افقی
   * سرریز می‌کرد؛ اپراتور برای رسیدن به «فروش» باید اسکرول می‌کرد.
   */
  primary?: boolean
  /** عنوان گروه در منوی «بیشتر» — فقط برای دسته‌بندی بصری */
  group?: string
  disabled?: boolean
  separator?: boolean
  heading?: string
}

export const sidebarMenu: MenuItem[] = [
  { title: 'فروش', path: '/pos', icon: 'shop', primary: true },
  { title: 'شیفت‌ها', path: '/shifts', icon: 'time', primary: true },
  { title: 'گزارش‌ها', path: '/reports', icon: 'chart-line', roles: ['ADMIN', 'SUPER_ADMIN'], primary: true },
  { title: 'محصولات', path: '/products', icon: 'category', primary: true },
  { title: 'تخصیص بارکد', path: '/barcode-assign', icon: 'barcode', group: 'کالا' },
  { title: 'ثبت سریع هایپرمارکت', path: '/products/hypermarket-quick-add', icon: 'basket', group: 'کالا' },
  // ۱۴۰۵/۰۶/۱۱ به تصمیم سعید: import فاکتور برای اپراتور هم باز شد (roles حذف شد)
  { title: 'ورود از فاکتور', path: '/import', icon: 'file-up', group: 'کالا' },
  { title: 'دسته‌بندی‌ها', path: '/categories', icon: 'row-horizontal', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  { title: 'برندها', path: '/brands', icon: 'tag', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  // فیچر «کمپین قیمت جشنواره» (docs/bazaar/features/price-campaigns.md). `roles` این‌جا فقط
  // منو را مخفی می‌کند؛ گیت واقعی سمت سرور روی خودِ صفحه (redirect) و همهٔ متدهای
  // /api/price-campaigns (requireAdmin) است — اعمال کمپین در فروش برای اپراتور هم کار می‌کند.
  { title: 'کمپین قیمت جشنواره', path: '/price-campaigns', icon: 'discount', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  // افزودهٔ مدیریت تأمین‌کننده — تا پیش از این فقط کشوی «ساختن درجا» در فرم محصول بود
  // (apps/bazaar/app/(protected)/products/components/supplier-select.tsx)، بدون ویرایش
  // یا فهرست کامل. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی سمت سرور روی خودِ
  // صفحه (redirect) و همهٔ متدهای /api/suppliers در حالت مدیریت (requireAdmin) است.
  { title: 'تأمین‌کنندگان', path: '/suppliers', icon: 'delivery-3', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  { title: 'شرکای پشتیبان', path: '/sponsors', icon: 'bank', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'sponsor', group: 'مالی' },
  // ۱۴۰۵/۰۶/۱۲: انتخابگر نمایشگاه از صفحهٔ فروش برداشته شد (دورهٔ جاری از تنظیمات می‌آید)،
  // پس مدیریت نمایشگاه‌ها به صفحهٔ خودش آمد — کنار «شرکای پشتیبان»، با همان گیت feature
  { title: 'نمایشگاه‌ها', path: '/exhibitions', icon: 'calendar', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'exhibition', group: 'مالی' },
  { title: 'تسویه با پشتیبان', path: '/settlement', icon: 'receipt-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'sponsor', group: 'مالی' },
  { title: 'تسویه با تأمین‌کننده', path: '/settlement/suppliers', icon: 'wallet', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'مالی' },
  // فاز ۱۷ (docs/bazaar/features/purchasing-costing-and-investors.md) — گام ۱، ۲ و ۴.
  // ⚠️ هر سه فقط‌مدیرند (تلهٔ ۶-۸ سند): اپراتور صندوق نباید قیمت خرید، بدهی تأمین‌کننده،
  // یا آوردهٔ شرکا را ببیند. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی سمت سرور
  // است (هم در صفحه‌ها با redirect و هم روی همهٔ متدهای API با requireAdmin).
  { title: 'فاکتورهای خرید', path: '/purchases', icon: 'purchase', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'مالی' },
  { title: 'هزینه‌ها', path: '/expenses', icon: 'bill', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'مالی' },
  // فاز ۱۷ گام ۳ — تولید و بسته‌بندی. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی
  // سمت سرور روی خودِ صفحه و همهٔ متدهای /api/production-orders است (تلهٔ ۶-۸ سند:
  // بهای تمام‌شده دادهٔ مالی است و اپراتور صندوق نباید ببیند).
  { title: 'تولید و بسته‌بندی', path: '/production', icon: 'some-files', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  { title: 'ترکیب محصولات', path: '/product-composition', icon: 'abstract-26', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  // فاز ۱۷ افزودهٔ ۱۴۰۵/۰۶/۱۵: فقط سازمانی که featureCapital را روشن کرده (یعنی واقعاً
  // شریک دارد) این را می‌بیند — نه هر سازمانی که فاکتور خرید ثبت می‌کند.
  { title: 'ذی‌نفعان و سرمایه', path: '/stakeholders', icon: 'user-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'capital', group: 'مالی' },
  // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: ثبت مرجوعی برای اپراتور هم باز شد (roles حذف شد) — ولی
  // «ابطال فاکتور» داخل همین صفحه هنوز فقط‌مدیر است، سمت سرور (DELETE /api/invoices/[id])
  // و در خودِ صفحه (دکمه‌اش برای اپراتور مخفی است، نه فقط غیرفعال)
  { title: 'مرجوعی و ابطال', path: '/returns', icon: 'arrow-circle-left', group: 'فروش' },
  { title: 'انبار', path: '/inventory', icon: 'archive', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  { title: 'فاکتورها', path: '/invoices', icon: 'document', primary: true },
  { title: 'کاربران', path: '/users', icon: 'people', roles: ['SUPER_ADMIN'], group: 'مدیریت' },
  // فاز ۱۳: مدیریت سازمان‌ها (مستأجرها) — فقط SUPER_ADMIN، همان کسی که سوییچ سازمان را می‌بیند
  { title: 'سازمان‌ها', path: '/organizations', icon: 'office-bag', roles: ['SUPER_ADMIN'], group: 'مدیریت' },
  { title: 'تنظیمات فروشگاه', path: '/settings', icon: 'setting-2', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'مدیریت' },
  { title: 'پروفایل', path: '/profile', icon: 'user', group: 'مدیریت' },
]
