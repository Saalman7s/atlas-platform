import type { ModuleMenuItem } from '../types'
import { MENU_SECTIONS } from '@/config/menu'

export const resumeMenu: ModuleMenuItem[] = [
  { title: 'رزومه‌ی عمومی من', path: '/dashboard/resume', icon: 'profile-circle', section: MENU_SECTIONS.brand },
  // انتشار محتوا (بخش ب سند resume-templates-and-content.md) — گیت موقت روی
  // document.archive.manage (طرح طلایی)؛ content.publish هنوز به plans.ts اضافه نشده،
  // رجوع به گزارش پایان کار همان نشست.
  { title: 'مقالات من', path: '/dashboard/content', icon: 'note-2', section: MENU_SECTIONS.brand, permissions: ['document.archive.manage'] },
]
