// Source: apps/mizban/config/menu.ts (الگو) — سه آیتم: داشبورد، گفتگو، کاربران؛
// آیتم‌های «طرف‌حساب‌ها»/«اسناد»/«وظایف» در کارت‌های بعدی (۶/۷/۸) اضافه می‌شوند.
//
// fixes-0821 کارت ۲ (۱۴۰۵/۰۸/۲۱): سعید تصمیم ۰۸/۱۴ را برگرداند — ستون دوم سایدبار
// دیگر «همه‌جا مدیرها» نیست؛ هر بخش زیرمجموعه‌های خودش را دارد. به همین خاطر:
// - آیتم‌های «ساعت‌های من» و «داشبورد پروژه» از سطح بالا به `children` ی «پروژه‌ها» رفتند.
// - «داشبورد» صاحب `children` شد (داشبورد کلی، داشبورد پروژه‌ها، دو آیتم «به‌زودی»).
// ستون آیکون (`icon-nav.tsx`) فقط آیتم‌های سطح‌بالا (بدون `children`) را نشان می‌دهد.
export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger'
  children?: MenuItem[]
  /** گیت بر اساس WorkspaceRole (lib/authz — کارت ۷) */
  roles?: string[]
  permissions?: string[]
  disabled?: boolean
  separator?: boolean
  heading?: string
  /**
   * کارت ۶۶: آیتم‌هایی که دسترسی‌شان از سرور (DB) می‌آید، نه از JWT.
   * `'console'` ⇒ نمایش فقط وقتی `showConsole` در `ConsoleAccessContext` برابر `true` است.
   * این فیلد **جای** `roles` نیست — مکمل آن است.
   */
  requires?: 'console'
  /**
   * کارت ۱۳: آیتم‌هایی که به جای ناوبری، یک اکشن اجرا می‌کنند.
   * `'about'` ⇒ دیالوگ «درباره‌ی سازمان هوشمند» را باز می‌کند.
   * آیتم با `action` نه `path` دارد نه `disabled` — فقط در sidebar-menu.tsx رندر خاصی می‌گیرد.
   */
  action?: 'about'
  /**
   * کارت ۱۶: آیتم‌هایی که برای OWNER/ADMIN/MANAGER یا pmManager=true نشان داده می‌شوند.
   * `pm: true` ⇒ sidebar.tsx canSeeChild نقش را با MANAGE_ROLES بررسی می‌کند یا pmManager
   * از سشن را می‌خواند — بدون نیاز به تعریف `roles` صریح.
   */
  pm?: true
}

export const sidebarMenu: MenuItem[] = [
  { heading: 'پیشخوان' },
  // fixes-0821 کارت ۲: «داشبورد» حالا زیرمجموعه دارد — ستون دوم سایدبار آن‌ها را نشان می‌دهد.
  {
    title: 'داشبورد',
    path: '/dashboard/overview',
    icon: 'home-2',
    children: [
      // «داشبورد کلی» همان صفحه‌ی overview است که کارت ۲۲ ساخت.
      { title: 'داشبورد کلی', path: '/dashboard/overview', icon: 'home-2' },
      // «داشبورد پروژه‌ها» حذف شد (fixes-SMO-M60): حالا از آیکون ریل «پروژه‌ها»
      // → ستون ثانوی → «داشبورد پروژه» قابل دسترس است، تکرار اینجا لازم نیست.
      // دو آیتم «به‌زودی» — صفحه‌شان هنوز ساخته نشده.
      { title: 'داشبورد مالی', icon: 'dollar', disabled: true, badge: 'به‌زودی' },
      { title: 'داشبورد منابع انسانی', icon: 'people', disabled: true, badge: 'به‌زودی' },
    ],
  },
  // کارت ۱۰ ی pack ی chat — تنها آیتم افزوده‌ی آن کارت.
  { title: 'گفتگو', path: '/dashboard/chat', icon: 'message-text-2' },
  // کارت ۲۳ (موازی) صفحه‌اش را می‌سازد؛ تا فرود آن، این لینک ۴۰۴ می‌دهد.
  { title: 'کاربران', path: '/dashboard/users', icon: 'users' },
  // کارت ۳ ی pack ی demo
  { title: 'چارت سازمانی', path: '/dashboard/org-chart', icon: 'chart-line-up' },
  // SMO-M42 pack ی مدیریت پروژه، کارت ۶ (تنها مالک این فایل در موج ج).
  // `roles`: نقش «بیننده» (`VIEWER`) هیچ دسترسی PM ندارد — `requirePmContext`
  // ردش می‌کند و کاربر ERPNext هم برایش ساخته نمی‌شود (کارت ۵) ⇒ لینکی که
  // قطعاً پیام خطا می‌دهد را از اول نشان نمی‌دهیم. حساب مدیریت پلتفرم از گیت
  // `roles` عبور می‌کند (sidebar-menu.tsx).
  // fixes-0821 کارت ۲: «ساعت‌های من» و «داشبورد پروژه» به `children` رفتند.
  {
    title: 'پروژه‌ها',
    path: '/dashboard/projects',
    icon: 'notepad',
    roles: ['OWNER', 'ADMIN', 'MANAGER', 'MEMBER'],
    children: [
      { title: 'پروژه‌ها', path: '/dashboard/projects', icon: 'notepad' },
      // صفحه‌اش در کارت ۸ ساخته می‌شود؛ تا فرود آن این لینک ۴۰۴ می‌دهد.
      { title: 'ساعت‌های من', path: '/dashboard/projects/timesheets', icon: 'calendar' },
      // صفحه‌اش در کارت ۸ ساخته می‌شود؛ تا فرود آن این لینک ۴۰۴ می‌دهد.
      // Next سگمنت ثابت را بر `[id]` اولویت می‌دهد، پس با `projects/[id]` نمی‌جنگد.
      // کارت ۱۶: `pm: true` ⇒ OWNER/ADMIN/MANAGER یا pmManager=true (به‌جای roles صریح).
      { title: 'داشبورد پروژه', path: '/dashboard/projects/overview', icon: 'chart-line', pm: true },
      // کارت ۱۶: فهرست مشتریان ERP — read-only DataGrid.
      { title: 'مشتری‌ها', path: '/dashboard/projects/customers', icon: 'people', pm: true },
    ],
  },
  // SMO-M49 کارت ۵ (ماژول سوم: دستیار جلسه و کلاس). نقش «بیننده» (`VIEWER`)
  // جلسه نمی‌سازد و حاضر جلسه هم نیست، پس لینکی که فهرست خالی می‌دهد را
  // نشان نمی‌دهیم — همان گیت `roles` ی ردیف «پروژه‌ها».
  { title: 'جلسه‌ها و کلاس‌ها', path: '/dashboard/meetings', icon: 'teacher', roles: ['OWNER', 'ADMIN', 'MANAGER', 'MEMBER'] },
  // کارت ۲۸ / تصمیم سعید ۱۴۰۵/۰۸/۱۴: «مدیریت دستگاه‌ها» از سایدبار به منوی
  // کاربر در هدر رفت (فقط برای کسانی که console دسترسی دارند).
  // آیتم زیر کامنت‌شده نگه می‌داریم تا path و requires فراموش نشود:
  // { title: 'مدیریت دستگاه‌ها', path: '/dashboard/console', icon: 'technology-4', requires: 'console' },
  // کارت ۱۳: «درباره» — اکشن، نه ناوبری؛ آیکن lucide Info در sidebar-menu.tsx
  { title: 'درباره‌ی سازمان هوشمند', action: 'about' },
]

/**
 * fixes-0821 کارت ۱۷ — زبانه‌های بخش «حساب کاربری».
 *
 * Source: `~/projects/shaback/frontend/config/menu.config.ts` (شاخه‌ی
 * `/account` ی `MENU_SIDEBAR`). drift: در شبک این ردیف‌ها زیرمجموعه‌ی یک آیتم
 * سایدبار بودند و `page-navbar.tsx` با `find(...startsWith('/account'))`
 * پیدایشان می‌کرد؛ این‌جا صادره‌ی صریح است، چون حساب کاربری در سایدبار نیست —
 * از منوی کاربر باز می‌شود (`sidebar-user-menu.tsx`).
 *
 * «امنیت» صفحه‌ی کارت ۱۵ است (`account/security`) و این فایل تنها جایی است که
 * آدرسش نوشته شده؛ تا فرود آن کارت، این زبانه ۴۰۴ می‌دهد — همان قاعده‌ی
 * کامنت‌های بالای همین فایل.
 */
export const accountMenu: MenuItem[] = [
  { title: 'پروفایل', path: '/dashboard/account/profile', icon: 'user' },
  { title: 'ویرایش پروفایل', path: '/dashboard/account/edit-profile', icon: 'pencil' },
  { title: 'سازمان', path: '/dashboard/account/organization', icon: 'bank' },
  { title: 'امنیت', path: '/dashboard/account/security', icon: 'shield-tick' },
  { title: 'تنظیمات', path: '/dashboard/account/settings', icon: 'setting-2' },
  { title: 'اعلان‌ها', path: '/dashboard/account/notifications', icon: 'notification-status' },
  { title: 'ظاهر', path: '/dashboard/account/appearance', icon: 'color-swatch' },
]
