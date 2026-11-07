// کارت ۴۵ — رشته‌های فارسیِ ریل، در مسیر خودِ ریل و نه در
// `app/dashboard/chat/strings.ts`: ریل از کارت ۴۶ هم از صفحه‌ی
// `/dashboard/console` استفاده می‌شود، پس رشته‌هایش نباید به یکی از آن دو
// صفحه گره بخورند. الگوی فایل همان الگوی `chat/strings.ts` است (یک
// آبجکتِ تخت).
import type { RailGroupBy, RailSortBy } from '@/lib/rail/types'

export const railStrings = {
  /** سرتیترِ ستون. دو حالت دارد چون برای کاربری که سشن نمی‌بیند، «و
   * سشن‌ها» یک وعده‌ی توخالی است. */
  titleWithSessions: 'گفتگوها و سشن‌ها',
  titleConversationsOnly: 'گفتگوها',

  searchPlaceholder: 'جست‌وجو…',
  searchClear: 'پاک‌کردن جست‌وجو',
  noSearchResults: 'چیزی با این جست‌وجو پیدا نشد.',

  filterButton: 'نمایش و گروه‌بندی',
  groupByLabel: 'گروه‌بندی بر اساس',
  sortByLabel: 'مرتب‌سازی بر اساس',
  showLabel: 'نمایش',

  showConversations: 'گفتگوها',
  showSessions: 'سشن‌های کنسول',
  showFinished: 'سشن‌های پایان‌یافته',

  conversationsSection: 'گفتگوها',
  sessionsSection: 'سشن‌های کنسول',

  /** برچسبِ کوچکِ نوع در هر ردیف — کارت ۵۱. */
  kindConversation: 'گفتگو',
  kindSession: 'سشن',

  sessionsLoading: 'در حال بار‌گیری سشن‌ها…',
  sessionsEmpty: 'سشنی پیدا نشد.',
  /** کارت ۴۰ (قاعده‌ی 🔴): یک شکست گذرا فهرست را خالی نمی‌کند — ردیف‌های
   * قبلی می‌مانند و فقط این نشان می‌آید. */
  sessionsDisconnected: 'قطع شد',
  sessionsDisconnectedTitle: 'آخرین تلاشِ خواندنِ فهرست سشن‌ها ناموفق بود؛ ردیف‌های زیر ممکن است تازه نباشند.',
  stationErrorPrefix: 'ایستگاه',
  stationErrorSuffix: 'در دسترس نیست',
}

export const RAIL_GROUP_BY_LABEL: Record<RailGroupBy, string> = {
  date: 'تاریخ',
  status: 'وضعیت',
  folder: 'پوشه',
  env: 'ایستگاه',
  kind: 'نوع',
  none: 'بدون گروه',
}

/** ترتیبِ آیتم‌ها در منو — کارت ۵۱: «نوع» بعد از «ایستگاه» اضافه شد. */
export const RAIL_GROUP_BY_ORDER: readonly RailGroupBy[] = ['date', 'status', 'folder', 'env', 'kind', 'none']

export const RAIL_SORT_BY_LABEL: Record<RailSortBy, string> = {
  recent: 'آخرین به‌روزرسانی',
  name: 'نام',
}

export const RAIL_SORT_BY_ORDER: readonly RailSortBy[] = ['recent', 'name']
