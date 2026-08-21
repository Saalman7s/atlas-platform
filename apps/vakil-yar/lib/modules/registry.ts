// تنها فایل هسته‌ای که با افزودن/حذف ماژول ویرایش می‌شود — رجوع کنید به
// docs/vakil-yar/architecture/MODULES.md قاعده‌ی ۳. هیچ فایل دیگری نباید تغییر کند.
import type { ModuleCapability, ModuleDefinition, ModuleMenuItem, ModuleWidget } from './types'
import { helloModule } from './hello-module'
import { resumeModule } from './resume'
import { caseModule } from './case'

const MODULES: ModuleDefinition[] = [
  helloModule,
  resumeModule,
  caseModule,
]

export function getModuleMenuItems(): ModuleMenuItem[] {
  return MODULES.flatMap((m) => m.menu)
}

export function getModuleWidgets(): ModuleWidget[] {
  return MODULES.flatMap((m) => m.widgets)
}

export function getModuleCapabilities(): ModuleCapability[] {
  return MODULES.flatMap((m) => m.capabilities)
}
