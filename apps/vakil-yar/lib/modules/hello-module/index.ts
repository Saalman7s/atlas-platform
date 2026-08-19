// تنها نقطه‌ی خروجی ماژول — رجوع کنید به docs/vakil-yar/architecture/MODULES.md قاعده‌ی ۱.
import type { ModuleDefinition } from '../types'
import { helloCapabilities } from './capabilities'
import { helloMenu } from './menu'
import { helloWidgets } from './widgets'

export const helloModule: ModuleDefinition = {
  id: 'hello-module',
  capabilities: helloCapabilities,
  menu: helloMenu,
  widgets: helloWidgets,
}
