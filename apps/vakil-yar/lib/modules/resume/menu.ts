import type { ModuleMenuItem } from '../types'
import { MENU_SECTIONS } from '@/config/menu'

export const resumeMenu: ModuleMenuItem[] = [
  { title: 'رزومه‌ی عمومی من', path: '/dashboard/resume', icon: 'profile-circle', section: MENU_SECTIONS.brand },
  // انتشار محتوا (بخش ب سند resume-templates-and-content.md) — گیت روی content.publish
  // (طرح طلایی)؛ هر سه نقش (کارآموز/مستقل/سرپرست) که طرح طلایی گرفته‌اند این قابلیت
  // را دارند، چون قیمت طرح طلایی برای هر سه یکسان است و رزومه هم از قبل به هر سه باز است.
  { title: 'مقالات من', path: '/dashboard/content', icon: 'note-2', section: MENU_SECTIONS.brand, permissions: ['content.publish'] },
]
