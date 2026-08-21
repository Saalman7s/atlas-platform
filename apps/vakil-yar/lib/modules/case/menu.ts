import type { ModuleMenuItem } from '../types'

export const caseMenu: ModuleMenuItem[] = [
  { title: 'پرونده‌ها', path: '/dashboard/cases', icon: 'briefcase' },
  { title: 'تیم (کارآموزها)', path: '/dashboard/team', icon: 'people', roles: ['SUPERVISOR'] },
]
