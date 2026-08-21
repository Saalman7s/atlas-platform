// تنها نقطه‌ی خروجی ماژول — رجوع کنید به docs/vakil-yar/architecture/MODULES.md قاعده‌ی ۱.
import type { ModuleDefinition } from '../types'
import { caseCapabilities } from './capabilities'
import { caseMenu } from './menu'
import { caseWidgets } from './widgets'

export const caseModule: ModuleDefinition = {
  id: 'case',
  capabilities: caseCapabilities,
  menu: caseMenu,
  widgets: caseWidgets,
}
