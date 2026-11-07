// side-panel/strings.ts — کارت ۵۳
// متن‌های فارسی پنل کناری کارگاه (محیط / تغییرات).

export const sidePanelStrings = {
  // کارت SMO-M31/11c: عنوان پنل از «پنل سشن» به «جزئیات و وضعیت کار» تغییر
  // کرد — چون این پنل از حالا هم جزئیات محیط/تغییرات و هم فهرست تسک‌ها
  // (وضعیت کار) را نشان می‌دهد.
  panelTitle: 'جزئیات و وضعیت کار',
  // بخش «محیط» — ردیف‌های باقی‌مانده: ایستگاه، پوشه، شروع
  // (SMO-M35/D: labelKind/labelState/kindInteractive/kindBackground حذف شدند)
  envSectionTitle: 'محیط',
  labelStation: 'ایستگاه',
  labelCwd: 'پوشه',
  labelStartedAt: 'شروع',
  // SMO-M36/C: اندازه‌ی context در سربرگ کارت «محیط»
  contextLabel: 'کانتکست',
  // بخش «تغییرات»
  timelineSectionTitle: 'تغییرات',
  timelineEmpty: 'هنوز خطی ثبت نشده.',
  // SMO-M36/F: صفحه‌بندی «تغییرات»
  timelineMore: 'بیشتر',
  timelineConnecting: 'در حال اتصال…',
  timelineDisconnected: 'قطع شد — تلاش دوباره…',
  timelineClosedDone: 'سشن تمام شد.',
  timelineClosedStopped: 'سشن متوقف شد.',
  timelineError: 'خطای غیرمنتظره.',
  // بخش «دستیارها» (SMO-M35/F)
  subagentsSectionTitle: 'دستیارها',
  subagentsEmpty: 'هنوز دستیاری اجرا نشده.',
  subagentsLoading: 'در حال بارگذاری…',
  subagentStatusRunning: 'در حال کار',
  subagentStatusCompleted: 'تمام',
  subagentStatusFailed: 'ناموفق',
  // SMO-M36/D2: ردیف آیکونی سربرگ — جمع/پهن و فایل‌ها (فعلاً بی‌کار)
  collapsePanel: 'جمع کردن پنل',
  expandPanel: 'پهن کردن پنل',
  filesLabel: 'فایل‌ها',
  filesSoon: 'به‌زودی: فایل‌های این گفتگو',
  // موبایل
  openPanelSheet: 'نمایش پنل سشن',
}
