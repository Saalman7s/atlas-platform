import type { ModuleMenuItem } from '../types'
import { MENU_SECTIONS } from '@/config/menu'

export const helloMenu: ModuleMenuItem[] = [
  { title: 'ماژول نمونه', path: '/dashboard/hello', icon: 'abstract-26', section: MENU_SECTIONS.system },
]
