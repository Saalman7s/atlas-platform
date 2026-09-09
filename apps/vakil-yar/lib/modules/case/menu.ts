import type { ModuleMenuItem } from '../types'
import { MENU_SECTIONS } from '@/config/menu'

export const caseMenu: ModuleMenuItem[] = [
  { title: 'پرونده‌ها', path: '/dashboard/cases', icon: 'briefcase', section: MENU_SECTIONS.cases },
  { title: 'تیم (کارآموزها)', path: '/dashboard/team', icon: 'people', roles: ['SUPERVISOR'], section: MENU_SECTIONS.office },
]
