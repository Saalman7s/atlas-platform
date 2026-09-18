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
  /** گیت قابلیت (موتور @atlas/entitlements) — قرینه‌ی MenuItem هسته در config/menu.ts.
   * هر کدام از قابلیت‌های این آرایه کافی است (OR) — برای صفحه‌ای که چند طرح آن را باز می‌کند. */
  permissions?: string[]
  /** بخش منو (از MENU_SECTIONS در config/menu.ts) — ماژول خودش را زیر آن بخش می‌نشاند */
  section?: string
  /** نشان یکدست «به‌زودی» — سایدبار نشان را می‌گذارد و کلیک را می‌گیرد (S1-S) */
  comingSoon?: boolean
  expectedSprint?: string | number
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
