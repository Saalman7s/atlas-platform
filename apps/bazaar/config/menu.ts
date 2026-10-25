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
  feature?: 'sponsor' | 'exhibition' | 'capital' | 'accounting' | 'fixedAssets'
  /**
   * فاز ۱۵: آیتم‌های `primary` همیشه در نوار بالا دیده می‌شوند، بقیه زیر منوی «بیشتر».
   * دلیل: فهرست صفحه‌ها به ۱۸ تا رسیده و روی نمایشگر یک صندوق (۱۳۶۶ پیکسل) نوار افقی
   * سرریز می‌کرد؛ اپراتور برای رسیدن به «فروش» باید اسکرول می‌کرد.
   */
  primary?: boolean
  /** عنوان گروه در منوی سایدبار — ترتیب گروه‌ها از ترتیب اولین رخداد هر گروه در آرایه می‌آید */
  group?: string
  disabled?: boolean
  separator?: boolean
  heading?: string
  /** فاز ۲۴: نشان یکدست «به‌زودی» + گرفتن کلیک (comingSoonToast) — سایدبار خودش اعمال می‌کند */
  comingSoon?: boolean
  expectedSprint?: string | number
}

// فاز ۲۴ (۱۴۰۵/۰۶/۲۶ به تصمیم سعید): بازچینی منطقی سایدبار حول حسابداری. سه ابزار
// (تخصیص بارکد، ثبت سریع هایپرمارکت، ورود از فاکتور) از این‌جا برداشته شدند — این‌ها
// مقصد مستقل نیستند، ابزار کمکی صفحهٔ محصولات‌اند و حالا از تولبار همان صفحه
// (app/(protected)/products/page.tsx) در دسترس‌اند. هیچ مسیر/صفحه‌ای حذف نشد، فقط از
// سایدبار خارج شد. گروه‌های حسابداری/خزانه‌داری/مالیات بلافاصله بعد از بخش عملیاتی
// بالای منو می‌آیند (نه بعد از مدیریت)، و «مدیریت» به‌عنوان تنظیمات سیستم به انتهای
// منو منتقل شد.
export const sidebarMenu: MenuItem[] = [
  // ── عملیات روزمره (بدون group → گروه پیش‌فرض «عملیات») ─────────────────
  { title: 'فروش', path: '/pos', icon: 'shop', primary: true },
  { title: 'شیفت‌ها', path: '/shifts', icon: 'time', primary: true },
  {
    title: 'داشبورد مالی',
    path: '/dashboard',
    icon: 'chart-simple-2',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    primary: true,
  },
  { title: 'محصولات', path: '/products', icon: 'category', primary: true },
  { title: 'فاکتورها', path: '/invoices', icon: 'document', primary: true },

  // ── حسابداری — فاز ۲۴ (docs/bazaar/features/accounting-suite.md) ───────
  // گیت ماژول (فاز ۲۴ گام ۱، کارت ۳): همهٔ آیتم‌های این گروه + خزانه‌داری + مالیات +
  // «صورت‌های مالی» زیر feature: 'accounting' هستند — یعنی سازمانی که featureAccounting
  // را روشن نکرده (پیش‌فرض، ت۷) هیچ‌کدام را نمی‌بیند، حتی comingSoon ها را.
  // comingSoon فقط از دو آیتمی برداشته شده که همین pack واقعی‌شان می‌کند (سرفصل
  // حساب‌ها → کارت ۵، دورهٔ مالی → کارت ۶) و از آیتم تازهٔ «دفاتر» که کارت ۴ می‌سازد —
  // بقیه هنوز کار گام ۲ تا ۹ هستند.
  { title: 'دفاتر (رسمی/غیررسمی)', path: '/accounting/books', icon: 'book', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },
  { title: 'سرفصل حساب‌ها', path: '/accounting/chart-of-accounts', icon: 'tree', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },
  { title: 'اسناد حسابداری', path: '/accounting/journal-entries', icon: 'notepad-edit', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },
  { title: 'دفاتر (روزنامه/کل/معین)', path: '/accounting/ledgers', icon: 'book-open', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },
  { title: 'تراز آزمایشی', path: '/accounting/trial-balance', icon: 'chart-simple', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },
  { title: 'مراکز هزینه', path: '/accounting/cost-centers', icon: 'briefcase', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },
  { title: 'دورهٔ مالی و بستن حساب‌ها', path: '/accounting/fiscal-year', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'حسابداری' },

  // ── خزانه‌داری — فاز ۲۴ ──────────────────────────────────────────────
  { title: 'صندوق و بانک', path: '/treasury/cash-bank', icon: 'bank', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'خزانه‌داری', comingSoon: true, expectedSprint: '۲۴' },
  { title: 'چک دریافتنی', path: '/treasury/cheques-receivable', icon: 'receipt-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'خزانه‌داری', comingSoon: true, expectedSprint: '۲۴' },
  { title: 'چک پرداختنی', path: '/treasury/cheques-payable', icon: 'notepad-bookmark', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'خزانه‌داری', comingSoon: true, expectedSprint: '۲۴' },

  // ── مالیات — فاز ۲۴ ───────────────────────────────────────────────────
  { title: 'ارزش افزوده', path: '/tax/vat', icon: 'percentage', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'مالیات', comingSoon: true, expectedSprint: '۲۴' },
  { title: 'سامانهٔ مؤدیان', path: '/tax/moadian', icon: 'shield-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'مالیات', comingSoon: true, expectedSprint: '۲۴' },
  { title: 'معاملات فصلی', path: '/tax/quarterly', icon: 'calendar-search', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'مالیات', comingSoon: true, expectedSprint: '۲۴' },

  // ── فروش (مشتری و مرجوعی) ────────────────────────────────────────────
  // پوستهٔ نمایشی CRM (۱۴۰۵/۰۷/۲۳) — صفحه باز است و دادهٔ نمونه نشان می‌دهد، پس
  // دیگر comingSoon نیست. دادهٔ واقعی مشتری منتظر تصمیم حریم خصوصی فاز ۸ است.
  { title: 'مشتریان', path: '/customers', icon: 'address-book', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'فروش' },
  // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: ثبت مرجوعی برای اپراتور هم باز شد (roles حذف شد) — ولی
  // «ابطال فاکتور» داخل همین صفحه هنوز فقط‌مدیر است، سمت سرور (DELETE /api/invoices/[id])
  // و در خودِ صفحه (دکمه‌اش برای اپراتور مخفی است، نه فقط غیرفعال)
  { title: 'مرجوعی و ابطال', path: '/returns', icon: 'arrow-circle-left', group: 'فروش' },

  // ── کالا (کاتالوگ، انبار، تولید) ─────────────────────────────────────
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
  // فاز ۱۷ گام ۳ — تولید و بسته‌بندی. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی
  // سمت سرور روی خودِ صفحه و همهٔ متدهای /api/production-orders است (تلهٔ ۶-۸ سند:
  // بهای تمام‌شده دادهٔ مالی است و اپراتور صندوق نباید ببیند).
  { title: 'تولید و بسته‌بندی', path: '/production', icon: 'some-files', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  { title: 'ترکیب محصولات', path: '/product-composition', icon: 'abstract-26', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  { title: 'انبار', path: '/inventory', icon: 'archive', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },
  // فاز ۱۹ کارت ۱۵ (docs/bazaar/features/inventory-discrepancy.md §۵ پ۱۰ ب) — دفتر
  // مغایرت انبار: کسری تولید و اختلاف شمارش در یک فهرست، با ثبت نتیجهٔ بررسی.
  // 🔴 بی `feature` و بی `comingSoon`: این فاز هیچ پرچم سازمانی ندارد (برخلاف
  // featureFixedAssets)، و صفحه از همان روز اول کار می‌کند. `roles` این‌جا فقط منو را
  // مخفی می‌کند؛ گیت واقعی سمت سرور است — خودِ صفحه redirect می‌کند و هر سه مسیر
  // /api/inventory/discrepancies* requireAdmin دارند (پ۷ الف: «ADMIN و بالاتر»).
  { title: 'دفتر مغایرت', path: '/inventory/discrepancies', icon: 'alert-circle', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'کالا' },

  // ── عملیات مالی روزمره (پشتیبان، تسویه، خرید، هزینه) ────────────────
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
  // فاز ۱۷ افزودهٔ ۱۴۰۵/۰۶/۱۵: فقط سازمانی که featureCapital را روشن کرده (یعنی واقعاً
  // شریک دارد) این را می‌بیند — نه هر سازمانی که فاکتور خرید ثبت می‌کند.
  { title: 'ذی‌نفعان و سرمایه', path: '/stakeholders', icon: 'user-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'capital', group: 'مالی' },
  // فاز ۱۷ گام ۵ (کارت ۰۹) — بستن فصل جلالی و تقسیم سود. 🔴 بدون feature: 'capital':
  // ق۱۲ می‌گوید دوره حتی با featureCapital خاموش هم بسته می‌شود و سود دوره‌اش منتشر
  // می‌شود — فروشگاه تک‌مالک هم عدد سود فصلی را می‌خواهد، بدون تقسیم بین شریک.
  { title: 'دوره‌های مالی', path: '/periods', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'مالی' },

  // ── گزارش‌ها ──────────────────────────────────────────────────────────
  { title: 'گزارش‌ها', path: '/reports', icon: 'chart-line', roles: ['ADMIN', 'SUPER_ADMIN'], primary: true, group: 'گزارش‌ها' },
  { title: 'صورت‌های مالی', path: '/reports/financial-statements', icon: 'graph-up', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', group: 'گزارش‌ها', comingSoon: true, expectedSprint: '۲۴' },
  // فاز ۱۷ گام ۵ (کارت ۰۹/۱۲) — همان دلیل بالا: بدون feature: 'capital'، بدون comingSoon
  // (صفحه‌اش را کارت ۱۲ همین گام می‌سازد).
  { title: 'سود دوره', path: '/reports/period', icon: 'chart-simple-2', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'گزارش‌ها' },

  // ── دارایی و پرسنل — فاز ۲۴ ──────────────────────────────────────────
  { title: 'دارایی ثابت و استهلاک', path: '/assets', icon: 'archive-tick', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'دارایی و پرسنل', feature: 'fixedAssets' },
  { title: 'اجرای استهلاک', path: '/assets/depreciation', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'دارایی و پرسنل', feature: 'fixedAssets' },
  { title: 'حقوق و دستمزد', path: '/payroll', icon: 'wallet', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'دارایی و پرسنل', comingSoon: true, expectedSprint: '۲۴' },

  // ── یکپارچه‌سازی — فاز ۲۴ ────────────────────────────────────────────
  { title: 'ووکامرس', path: '/integrations/woocommerce', icon: 'basket-ok', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'یکپارچه‌سازی', comingSoon: true, expectedSprint: '۲۴' },
  { title: 'کلید API و وب‌هوک', path: '/integrations/api', icon: 'key-square', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'یکپارچه‌سازی', comingSoon: true, expectedSprint: '۲۴' },

  // ── مدیریت (تنظیمات سیستم — همیشه آخر منو) ──────────────────────────
  { title: 'کاربران', path: '/users', icon: 'people', roles: ['SUPER_ADMIN'], group: 'مدیریت' },
  // فاز ۱۳: مدیریت سازمان‌ها (مستأجرها) — فقط SUPER_ADMIN، همان کسی که سوییچ سازمان را می‌بیند
  { title: 'سازمان‌ها', path: '/organizations', icon: 'office-bag', roles: ['SUPER_ADMIN'], group: 'مدیریت' },
  { title: 'تنظیمات فروشگاه', path: '/settings', icon: 'setting-2', roles: ['ADMIN', 'SUPER_ADMIN'], group: 'مدیریت' },
  { title: 'پروفایل', path: '/profile', icon: 'user', group: 'مدیریت' },
]
