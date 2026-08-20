// تنها نقطه‌ی خروجی ماژول — رجوع کنید به docs/vakil-yar/architecture/MODULES.md قاعده‌ی ۱.
import type { ModuleDefinition } from '../types'
import { resumeCapabilities } from './capabilities'
import { resumeMenu } from './menu'
import { resumeWidgets } from './widgets'

export const resumeModule: ModuleDefinition = {
  id: 'resume',
  capabilities: resumeCapabilities,
  menu: resumeMenu,
  widgets: resumeWidgets,
}
