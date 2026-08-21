// قرارداد ماژول — رجوع کنید به docs/vakil-yar/architecture/MODULES.md
// هر ماژول دقیقاً همین چهار فایل را دارد: capabilities.ts، menu.ts، widgets.ts(x)، index.ts.
// index.ts تنها نقطه‌ای است که بیرون از پوشه‌ی ماژول import می‌شود.
import type { ComponentType } from 'react'

export type ModuleCapability = {
  key: string
  label: string
}

export type ModuleMenuItem = {
  title: string
  path: string
  icon?: string
  /** اگر خالی/نامشخص باشد آیتم برای همه‌ی نقش‌ها نمایش داده می‌شود (مثل sidebarMenu هسته) */
  roles?: string[]
}

export type ModuleWidget = {
  id: string
  title: string
  Component: ComponentType
}

export type ModuleDefinition = {
  id: string
  capabilities: ModuleCapability[]
  menu: ModuleMenuItem[]
  widgets: ModuleWidget[]
}
