// Source: apps/mizban/config/menu.ts
// ساختار کامل محصول. آیتم‌هایی که هنوز پیاده نشده‌اند `comingSoon: true` دارند و
// `expectedSprint` آن‌ها می‌گوید در کدام فاز فعال می‌شوند (S1-S/S1-T).
export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger'
  children?: MenuItem[]
  roles?: string[]
  /** گیت قابلیت (موتور @atlas/entitlements، lib/auth/plans.ts) — هر کدام از قابلیت‌های این
   * آرایه کافی است (OR). قبلاً تعریف‌شده ولی بلااستفاده بود؛ sidebar-menu.tsx حالا آن را می‌خواند. */
  permissions?: string[]
  disabled?: boolean
  separator?: boolean
  heading?: string
  /** نشان یکدست «به‌زودی» + گرفتن کلیک — سایدبار خودش اعمال می‌کند */
  comingSoon?: boolean
  expectedSprint?: string | number
}

/**
 * بخش‌های منو. ماژول‌ها (lib/modules/*) آیتم‌هایشان را با فیلد `section` به همین
 * بخش‌ها تزریق می‌کنند — هیچ ماژولی این فایل را ویرایش نمی‌کند.
 */
export const MENU_SECTIONS = {
  dashboard: 'پیشخوان',
  cases: 'پرونده و موکل',
  office: 'دفتر و پرسنل',
  finance: 'مالی',
  brand: 'برند و ارتباط با موکل',
  tools: 'ابزارها',
  market: 'مارکت‌پلیس',
  system: 'سامانه',
} as const

export const sidebarMenu: MenuItem[] = [
  { heading: MENU_SECTIONS.dashboard },
  { title: 'داشبورد', path: '/dashboard', icon: 'home-2' },
  { title: 'دستیار روزانه', path: '/dashboard/assistant', icon: 'flash' },

  { heading: MENU_SECTIONS.cases },
  // «پرونده‌ها» از ماژول lib/modules/case می‌آید
  { title: 'موکلین', path: '/dashboard/clients', icon: 'users', permissions: ['client.manage'] },
  { title: 'تقویم وکیل', path: '/dashboard/calendar', icon: 'calendar', permissions: ['session.view'] },
  { title: 'آنالیز پرونده', path: '/dashboard/case-analytics', icon: 'chart-line-up', permissions: ['case.report.chart', 'case.report.personal'] },
  { title: 'چک‌لیست اقدامات', path: '/dashboard/checklist', icon: 'check-squared', permissions: ['task.manage', 'checklist.manage'] },
  { title: 'آرشیو مدارک', path: '/dashboard/documents', icon: 'folder', permissions: ['document.archive.manage'], comingSoon: true, expectedSprint: '۳' },
  { title: 'بارکدخوان پرونده', path: '/dashboard/barcode', icon: 'scan-barcode', permissions: ['barcode.scan'], comingSoon: true, expectedSprint: '۳' },

  { heading: MENU_SECTIONS.office },
  // «تیم (کارآموزها)» از ماژول lib/modules/case می‌آید
  { title: 'کارکنان و دسترسی‌ها', path: '/dashboard/staff', icon: 'security-user', roles: ['SUPERVISOR'], permissions: ['staff.manage'] },
  { title: 'حضور و غیاب', path: '/dashboard/attendance', icon: 'time', roles: ['SUPERVISOR', 'STAFF'], permissions: ['attendance.manage'] },
  { title: 'چت پیگیری', path: '/dashboard/chat', icon: 'messages', permissions: ['chat.internal.use'], comingSoon: true, expectedSprint: '۲' },
  { title: 'حقوق و دستمزد', path: '/dashboard/payroll', icon: 'wallet', roles: ['SUPERVISOR'], permissions: ['payroll.basic.calculate'], comingSoon: true, expectedSprint: '۳' },

  { heading: MENU_SECTIONS.finance },
  { title: 'حساب مالی', path: '/dashboard/finance', icon: 'dollar' },
  { title: 'اشتراک و پرداخت', path: '/dashboard/subscription', icon: 'credit-cart', comingSoon: true, expectedSprint: '۲' },

  { heading: MENU_SECTIONS.brand },
  // «رزومه‌ی من» از ماژول lib/modules/resume می‌آید
  { title: 'سربرگ و مهر', path: '/dashboard/letterhead', icon: 'document' },
  { title: 'نوبت‌دهی آنلاین', path: '/dashboard/appointments', icon: 'calendar-add', permissions: ['booking.link.manage'], comingSoon: true, expectedSprint: '۲' },
  { title: 'کارت ویزیت الکترونیک', path: '/dashboard/business-card', icon: 'address-book', permissions: ['businesscard.digital.use'], comingSoon: true, expectedSprint: '۲' },
  { title: 'جلسات تصویری', path: '/dashboard/video-meetings', icon: 'monitor-mobile', permissions: ['video.conference.use'], comingSoon: true, expectedSprint: '۲' },
  { title: 'دایرکتوری عمومی وکلا', path: '/dashboard/directory', icon: 'geolocation', comingSoon: true, expectedSprint: '۲' },

  { heading: MENU_SECTIONS.tools },
  { title: 'بانک قوانین', path: '/dashboard/laws', icon: 'book', permissions: ['lawreference.search'], comingSoon: true, expectedSprint: '۲' },
  { title: 'دستیار صوتی', path: '/dashboard/voice', icon: 'microphone-2', permissions: ['voice.assistant.use', 'voice.note.use'], comingSoon: true, expectedSprint: '۳' },
  { title: 'داشبورد تحلیلی (BI)', path: '/dashboard/bi', icon: 'chart-simple', roles: ['SUPERVISOR'], permissions: ['bi.dashboard.view'], comingSoon: true, expectedSprint: '۳' },

  { heading: MENU_SECTIONS.market },
  { title: 'فروشگاه قالب لایحه', path: '/dashboard/marketplace/templates', icon: 'file-added', comingSoon: true, expectedSprint: '۴' },
  { title: 'لوازم دفتری وکلا', path: '/dashboard/marketplace/supplies', icon: 'basket', comingSoon: true, expectedSprint: '۴' },

  { heading: MENU_SECTIONS.system },
  { title: 'تنظیمات', path: '/dashboard/settings', icon: 'setting-2' },
]
