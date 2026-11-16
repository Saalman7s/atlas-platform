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
   *
   * فاز ۲۷ کارت ۲۶: روی سرگروه هم می‌نشیند و معنی‌اش «ارث به همهٔ فرزندان» است —
   * سایدبار گیت را از ریشه به برگ می‌برد (گیت سرگروه + گیت خودِ آیتم، هر دو).
   */
  /**
   * فاز ۲۷ کارت ۲۴ (Q35/Q37=الف): `'tracing'` ⟶ `Organization.featureTracing`.
   * خاموش‌بودنش فقط ردیف منو را برمی‌دارد — صفحه، مسیر API و دادهٔ پارتی‌ها
   * دست‌نخورده می‌مانند («پنهان، نه حذف»).
   *
   * ⚠️ این union و نقشهٔ `flags` در
   * `components/layouts/layout-14/components/sidebar-primary-menu.tsx` با هم
   * exhaustive هستند: افزودن یک عضو این‌جا بدون افزودن کلیدش آن‌جا، تایپ‌چک را
   * می‌شکند — عمداً، تا یک پرچم بی‌اتصال ساخته نشود.
   */
  feature?: 'sponsor' | 'exhibition' | 'capital' | 'accounting' | 'fixedAssets' | 'tracing'
  /**
   * فاز ۱۵: آیتم‌های `primary` همیشه در نوار بالا دیده می‌شوند، بقیه زیر منوی «بیشتر».
   * دلیل: فهرست صفحه‌ها به ۱۸ تا رسیده و روی نمایشگر یک صندوق (۱۳۶۶ پیکسل) نوار افقی
   * سرریز می‌کرد؛ اپراتور برای رسیدن به «فروش» باید اسکرول می‌کرد.
   */
  primary?: boolean
  /**
   * ⚠️ فاز ۲۷ کارت ۲۶: سایدبار دیگر از `group` چیدمان نمی‌سازد — ساختار درخت
   * (`children`) خودش صریح است. این فیلد فقط برای سازگاری امضای MenuItem با
   * mizban/etebar مانده و روی چیدمان سایدبار بی‌اثر است.
   */
  group?: string
  disabled?: boolean
  separator?: boolean
  heading?: string
  /** فاز ۲۴: نشان یکدست «به‌زودی» + گرفتن کلیک (comingSoonToast) — سایدبار خودش اعمال می‌کند */
  comingSoon?: boolean
  expectedSprint?: string | number
}

// فاز ۲۷ کارت ۲۶ (درخواست ۰۴، ۱۴۰۵/۰۸/۱۹ — docs/bazaar/features/sidebar-menu.md):
// سایدبار از «گروه‌های تخت با برچسب» به «سرگروه‌های کرکره‌ای» رفت، با سه سرگروه تازه
// «اطلاعات پایه» · «خرید و فروش» · «انبار» و «اشخاص» به‌عنوان زیرسرگروه. چیدمان
// **موقت** است: ۰۴ پس از بازبینی اصلاح می‌کند، پس همه‌چیز داده‌محور همین‌جاست و
// کامپوننت سایدبار (components/layouts/layout-14/components/sidebar-primary-menu.tsx)
// هیچ عنوان/ترتیبی از خودش ندارد — ویرایش بعدی ۰۴ تک‌فایلی است.
//
// 🔴 هیچ آیتمی حذف یا گیتش عوض نشد: مسیر، `roles`، `feature` و `comingSoon` هر ردیف
// دقیقاً همان قبل است. تغییرها فقط «جابه‌جایی» است + سه ورودی «ایجاد …» (ق۳).
//
// تفاوت دیدنی با قبل: «فروش»، «کالاها»، «فاکتورها» و «مرجوعی و ابطال» تا دیروز با
// فیلتر TOOLBAR_PATHS از سایدبار بیرون می‌افتادند (چون در نوار هدرند). درخت تأییدشدهٔ
// ۰۴ آن‌ها را صریح زیر سرگروه‌ها آورده، پس آن فیلتر از سایدبار برداشته شد؛ نوار هدر
// (config/layout-14.config.ts) دست‌نخورده است و همان چهار میان‌بر را دارد.
//
// فاز ۲۴ (۱۴۰۵/۰۶/۲۶ به تصمیم سعید، همچنان برجاست): سه ابزار (تخصیص بارکد، ثبت سریع
// هایپرمارکت، ورود از فاکتور) مقصد مستقل نیستند و از تولبار صفحهٔ کالاها در دسترس‌اند،
// نه از سایدبار. «مدیریت» به‌عنوان تنظیمات سیستم آخر منو می‌ماند.
export const sidebarMenu: MenuItem[] = [
  // ── بالای همه، بی‌سرگروه ───────────────────────────────────────────────
  {
    title: 'داشبورد مالی',
    path: '/dashboard',
    icon: 'chart-simple-2',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    primary: true,
  },

  // ── اطلاعات پایه ──────────────────────────────────────────────────────
  {
    title: 'اطلاعات پایه',
    icon: 'data',
    children: [
      { title: 'گروه‌های کالا', path: '/categories', icon: 'row-horizontal', roles: ['ADMIN', 'SUPER_ADMIN'] },
      { title: 'کالاها', path: '/products', icon: 'category', primary: true },
      // ق۳ فاز ۲۷: «یک کلیک تا فرم ایجاد» — این‌ها مسیر تازه‌ای نمی‌سازند، همان صفحهٔ
      // فهرست را با ?new=1 باز می‌کنند و کشوی ایجاد موجود همان صفحه بالا می‌آید.
      { title: 'ایجاد کالا', path: '/products?new=1', icon: 'plus-squared' },
      // کارت ۱۵ فاز ۲۷ — واحدهای اندازه‌گیری (Q23=الف، Q38=الف)
      { title: 'واحدهای اندازه‌گیری', path: '/units', icon: 'ruler', roles: ['ADMIN', 'SUPER_ADMIN'] },
      { title: 'برندها', path: '/brands', icon: 'tag', roles: ['ADMIN', 'SUPER_ADMIN'] },
      { title: 'ترکیب کالاها', path: '/product-composition', icon: 'abstract-26', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // پ۲ فاز ۲۷: «اشخاص» فعلاً فقط دو فهرست جداست (مشتریان + تأمین‌کنندگان)؛
      // طرف‌حساب یکپارچه (شخص با گروه و نقش) تصمیم فاز بعد است.
      {
        title: 'اشخاص',
        icon: 'users',
        children: [
          // پوستهٔ نمایشی CRM (۱۴۰۵/۰۷/۲۳) — صفحه باز است و دادهٔ نمونه نشان می‌دهد، پس
          // دیگر comingSoon نیست. دادهٔ واقعی مشتری منتظر تصمیم حریم خصوصی فاز ۸ است.
          { title: 'مشتریان', path: '/customers', icon: 'address-book', roles: ['ADMIN', 'SUPER_ADMIN'] },
          // 🔴 «ایجاد مشتری» عمداً این‌جا نیست: /customers پوستهٔ نمایشی است (demo-data.ts،
          // بی API و بی دیتابیس) و هیچ فرم ایجادی ندارد. ق۳ می‌گوید فرم نسازیم —
          // این ردیف با ساختن واقعی پروندهٔ مشتری (فاز ۸ روادمپ) اضافه می‌شود.
          // افزودهٔ مدیریت تأمین‌کننده — تا پیش از این فقط کشوی «ساختن درجا» در فرم محصول بود
          // (apps/bazaar/app/(protected)/products/components/supplier-select.tsx)، بدون ویرایش
          // یا فهرست کامل. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی سمت سرور روی خودِ
          // صفحه (redirect) و همهٔ متدهای /api/suppliers در حالت مدیریت (requireAdmin) است.
          { title: 'تأمین‌کنندگان', path: '/suppliers', icon: 'delivery-3', roles: ['ADMIN', 'SUPER_ADMIN'] },
          { title: 'ایجاد تأمین‌کننده', path: '/suppliers?new=1', icon: 'plus-squared', roles: ['ADMIN', 'SUPER_ADMIN'] },
        ],
      },
    ],
  },

  // ── خرید و فروش ───────────────────────────────────────────────────────
  {
    title: 'خرید و فروش',
    icon: 'handcart',
    children: [
      { title: 'فروش (صندوق)', path: '/pos', icon: 'shop', primary: true },
      { title: 'شیفت‌ها', path: '/shifts', icon: 'time', primary: true },
      { title: 'فاکتورهای فروش', path: '/invoices', icon: 'document', primary: true },
      // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: ثبت مرجوعی برای اپراتور هم باز شد (roles حذف شد) — ولی
      // «ابطال فاکتور» داخل همین صفحه هنوز فقط‌مدیر است، سمت سرور (DELETE /api/invoices/[id])
      // و در خودِ صفحه (دکمه‌اش برای اپراتور مخفی است، نه فقط غیرفعال)
      { title: 'مرجوعی و ابطال', path: '/returns', icon: 'arrow-circle-left' },
      // فاز ۱۷ (docs/bazaar/features/purchasing-costing-and-investors.md) — گام ۱، ۲ و ۴.
      // ⚠️ فقط‌مدیر (تلهٔ ۶-۸ سند): اپراتور صندوق نباید قیمت خرید یا بدهی تأمین‌کننده را
      // ببیند. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی سمت سرور است (هم در
      // صفحه‌ها با redirect و هم روی همهٔ متدهای API با requireAdmin).
      { title: 'فاکتورهای خرید', path: '/purchases', icon: 'purchase', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // فیچر «کمپین قیمت جشنواره» (docs/bazaar/features/price-campaigns.md). `roles` این‌جا فقط
      // منو را مخفی می‌کند؛ گیت واقعی سمت سرور روی خودِ صفحه (redirect) و همهٔ متدهای
      // /api/price-campaigns (requireAdmin) است — اعمال کمپین در فروش برای اپراتور هم کار می‌کند.
      { title: 'کمپین قیمت جشنواره', path: '/price-campaigns', icon: 'discount', roles: ['ADMIN', 'SUPER_ADMIN'] },
      { title: 'تسویه با تأمین‌کننده', path: '/settlement/suppliers', icon: 'wallet', roles: ['ADMIN', 'SUPER_ADMIN'] },
    ],
  },

  // ── انبار ─────────────────────────────────────────────────────────────
  {
    title: 'انبار',
    icon: 'package',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    children: [
      { title: 'موجودی انبار', path: '/inventory', icon: 'archive', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // فاز ۱۹ کارت ۱۵ (docs/bazaar/features/inventory-discrepancy.md §۵ پ۱۰ ب) — دفتر
      // مغایرت انبار: کسری تولید و اختلاف شمارش در یک فهرست، با ثبت نتیجهٔ بررسی.
      // 🔴 بی `feature` و بی `comingSoon`: این فاز هیچ پرچم سازمانی ندارد (برخلاف
      // featureFixedAssets)، و صفحه از همان روز اول کار می‌کند. `roles` این‌جا فقط منو را
      // مخفی می‌کند؛ گیت واقعی سمت سرور است — خودِ صفحه redirect می‌کند و هر سه مسیر
      // /api/inventory/discrepancies* requireAdmin دارند (پ۷ الف: «ADMIN و بالاتر»).
      { title: 'دفتر مغایرت', path: '/inventory/discrepancies', icon: 'alert-circle', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // فاز ۱۷ گام ۳ — تولید و بسته‌بندی. `roles` این‌جا فقط منو را مخفی می‌کند؛ گیت واقعی
      // سمت سرور روی خودِ صفحه و همهٔ متدهای /api/production-orders است (تلهٔ ۶-۸ سند:
      // بهای تمام‌شده دادهٔ مالی است و اپراتور صندوق نباید ببیند).
      { title: 'تولید و بسته‌بندی', path: '/production', icon: 'some-files', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // فاز ۲۷ کارت ۲۴ (Q34/Q31/Q36/Q37) — دو ردیف ردیابی پارتی و سریال.
      //
      // 🔴 هر دو `feature: 'tracing'` دارند و این یعنی Q37=الف: فروشگاهی که کلید
      // «ردیابی موجودی» را خاموش کرده این دو ردیف را **نمی‌بیند** — ولی هیچ داده‌ای
      // پاک نشده و هیچ مسیری حذف نشده؛ همان پارتی‌ها سر جایشان‌اند و با روشن‌کردن
      // دوبارهٔ کلید، همان‌طور که بودند برمی‌گردند. گیت دقیقاً مثل `fixedAssets` کار
      // می‌کند (سایدبار از روی همان نقشهٔ پرچم‌ها prune می‌کند) و مکانیزم دومی
      // ساخته نشده.
      //
      // جای این دو ردیف: کارت ۲۴ «کنار انبار، در گروه کالا» را نوشته بود، ولی کارت
      // ۲۶ سایدبار را به درخت تبدیل کرد و همین‌جا یک TODO برای این دو گذاشت. زیر
      // «انبار» می‌نشینند، کنار «دفتر مغایرت» — متن کارت هم برای «سریال‌های ناتمام»
      // صریحاً همین را می‌خواهد.
      { title: 'پارتی و انقضا', path: '/batches', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'tracing' },
      { title: 'سریال‌های ناتمام', path: '/inventory/incomplete-serials', icon: 'barcode', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'tracing' },
    ],
  },

  // ── حسابداری — فاز ۲۴ (docs/bazaar/features/accounting-suite.md) ───────
  // گیت ماژول (فاز ۲۴ گام ۱، کارت ۳): همهٔ آیتم‌های این سرگروه + خزانه‌داری + مالیات +
  // «صورت‌های مالی» زیر feature: 'accounting' هستند — یعنی سازمانی که featureAccounting
  // را روشن نکرده (پیش‌فرض، ت۷) هیچ‌کدام را نمی‌بیند، حتی comingSoon ها را. حالا که
  // سرگروه خودش هم `feature` دارد، خودِ سرگروه هم برای آن سازمان دیده نمی‌شود.
  // comingSoon فقط از دو آیتمی برداشته شده که pack فاز ۲۴ واقعی‌شان کرد (سرفصل
  // حساب‌ها، دورهٔ مالی) و از «دفاتر» — بقیه هنوز کار گام ۲ تا ۹ هستند.
  {
    title: 'حسابداری',
    icon: 'calculator',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    feature: 'accounting',
    children: [
      { title: 'دفاتر (رسمی/غیررسمی)', path: '/accounting/books', icon: 'book', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
      { title: 'سرفصل حساب‌ها', path: '/accounting/chart-of-accounts', icon: 'tree', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
      { title: 'اسناد حسابداری', path: '/accounting/journal-entries', icon: 'notepad-edit', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
      { title: 'دفاتر (روزنامه/کل/معین)', path: '/accounting/ledgers', icon: 'book-open', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
      { title: 'تراز آزمایشی', path: '/accounting/trial-balance', icon: 'chart-simple', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
      { title: 'مراکز هزینه', path: '/accounting/cost-centers', icon: 'briefcase', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
      { title: 'دورهٔ مالی و بستن حساب‌ها', path: '/accounting/fiscal-year', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting' },
    ],
  },

  // ── خزانه‌داری — فاز ۲۴ ──────────────────────────────────────────────
  {
    title: 'خزانه‌داری',
    icon: 'two-credit-cart',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    feature: 'accounting',
    children: [
      { title: 'صندوق و بانک', path: '/treasury/cash-bank', icon: 'bank', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
      { title: 'چک دریافتنی', path: '/treasury/cheques-receivable', icon: 'receipt-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
      { title: 'چک پرداختنی', path: '/treasury/cheques-payable', icon: 'notepad-bookmark', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
    ],
  },

  // ── مالیات — فاز ۲۴ ───────────────────────────────────────────────────
  {
    title: 'مالیات',
    icon: 'percentage',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    feature: 'accounting',
    children: [
      { title: 'ارزش افزوده', path: '/tax/vat', icon: 'percentage', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
      { title: 'سامانهٔ مؤدیان', path: '/tax/moadian', icon: 'shield-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
      { title: 'معاملات فصلی', path: '/tax/quarterly', icon: 'calendar-search', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
    ],
  },

  // ── مالی (پشتیبان، نمایشگاه، هزینه، سرمایه) ──────────────────────────
  {
    title: 'مالی',
    icon: 'dollar',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    children: [
      { title: 'شرکای پشتیبان', path: '/sponsors', icon: 'bank', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'sponsor' },
      // ۱۴۰۵/۰۶/۱۲: انتخابگر نمایشگاه از صفحهٔ فروش برداشته شد (دورهٔ جاری از تنظیمات می‌آید)،
      // پس مدیریت نمایشگاه‌ها به صفحهٔ خودش آمد — کنار «شرکای پشتیبان»، با همان گیت feature
      { title: 'نمایشگاه‌ها', path: '/exhibitions', icon: 'calendar', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'exhibition' },
      { title: 'تسویه با پشتیبان', path: '/settlement', icon: 'receipt-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'sponsor' },
      { title: 'هزینه‌ها', path: '/expenses', icon: 'bill', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // فاز ۱۷ افزودهٔ ۱۴۰۵/۰۶/۱۵: فقط سازمانی که featureCapital را روشن کرده (یعنی واقعاً
      // شریک دارد) این را می‌بیند — نه هر سازمانی که فاکتور خرید ثبت می‌کند.
      { title: 'ذی‌نفعان و سرمایه', path: '/stakeholders', icon: 'user-square', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'capital' },
      // فاز ۱۷ گام ۵ (کارت ۰۹) — بستن فصل جلالی و تقسیم سود. 🔴 بدون feature: 'capital':
      // ق۱۲ می‌گوید دوره حتی با featureCapital خاموش هم بسته می‌شود و سود دوره‌اش منتشر
      // می‌شود — فروشگاه تک‌مالک هم عدد سود فصلی را می‌خواهد، بدون تقسیم بین شریک.
      { title: 'دوره‌های مالی', path: '/periods', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'] },
    ],
  },

  // ── گزارش‌ها ──────────────────────────────────────────────────────────
  {
    title: 'گزارش‌ها',
    icon: 'chart-line',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    children: [
      { title: 'گزارش‌ها', path: '/reports', icon: 'chart-line', roles: ['ADMIN', 'SUPER_ADMIN'], primary: true },
      { title: 'صورت‌های مالی', path: '/reports/financial-statements', icon: 'graph-up', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'accounting', comingSoon: true, expectedSprint: '۲۴' },
      // فاز ۱۷ گام ۵ (کارت ۰۹/۱۲) — همان دلیل بالا: بدون feature: 'capital'، بدون comingSoon
      // (صفحه‌اش را کارت ۱۲ همین گام ساخت).
      { title: 'سود دوره', path: '/reports/period', icon: 'chart-simple-2', roles: ['ADMIN', 'SUPER_ADMIN'] },
    ],
  },

  // ── دارایی و پرسنل — فاز ۲۴ ──────────────────────────────────────────
  {
    title: 'دارایی و پرسنل',
    icon: 'archive-tick',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    children: [
      { title: 'دارایی ثابت و استهلاک', path: '/assets', icon: 'archive-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'fixedAssets' },
      { title: 'اجرای استهلاک', path: '/assets/depreciation', icon: 'calendar-tick', roles: ['ADMIN', 'SUPER_ADMIN'], feature: 'fixedAssets' },
      { title: 'حقوق و دستمزد', path: '/payroll', icon: 'wallet', roles: ['ADMIN', 'SUPER_ADMIN'], comingSoon: true, expectedSprint: '۲۴' },
    ],
  },

  // ── یکپارچه‌سازی — فاز ۲۴ ────────────────────────────────────────────
  {
    title: 'یکپارچه‌سازی',
    icon: 'switch',
    roles: ['ADMIN', 'SUPER_ADMIN'],
    children: [
      { title: 'ووکامرس', path: '/integrations/woocommerce', icon: 'basket-ok', roles: ['ADMIN', 'SUPER_ADMIN'], comingSoon: true, expectedSprint: '۲۴' },
      { title: 'کلید API و وب‌هوک', path: '/integrations/api', icon: 'key-square', roles: ['ADMIN', 'SUPER_ADMIN'], comingSoon: true, expectedSprint: '۲۴' },
    ],
  },

  // ── مدیریت (تنظیمات سیستم — همیشه آخر منو) ──────────────────────────
  {
    title: 'مدیریت',
    icon: 'setting-2',
    children: [
      { title: 'کاربران', path: '/users', icon: 'people', roles: ['SUPER_ADMIN'] },
      // فاز ۱۳: مدیریت سازمان‌ها (مستأجرها) — فقط SUPER_ADMIN، همان کسی که سوییچ سازمان را می‌بیند
      { title: 'سازمان‌ها', path: '/organizations', icon: 'office-bag', roles: ['SUPER_ADMIN'] },
      { title: 'تنظیمات فروشگاه', path: '/settings', icon: 'setting-2', roles: ['ADMIN', 'SUPER_ADMIN'] },
      // «پروفایل» در منوی کاربر هدر است؛ سایدبار آن را نشان نمی‌دهد (همان رفتار قبل).
      { title: 'پروفایل', path: '/profile', icon: 'user' },
    ],
  },
]
