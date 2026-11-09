// Source: apps/etebar/config/menu.ts
//
// تفاوت‌ها با مرجع: فیلد `creditModule` (مخصوص etebar) حذف شد و `roles` از `string[]` به
// `Role[]` سخت شد. دلیل دوم: با `string[]` یک نقشِ جامانده از etebar (مثلاً "ADMIN")
// بی هیچ خطای کامپایل می‌نشیند و منوی کناری را برای همه‌ی کاربرهای دمو **خالی** می‌کند؛
// با `Role[]` همان اشتباه خطای tsc می‌دهد.
import type { Role } from '@prisma/barname-client'

export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: "primary" | "success" | "warning" | "danger"
  children?: MenuItem[]
  roles?: Role[]
  permissions?: string[]
  /** آیتمِ ساخته‌شده ولی خاموش — با بج «به زودی» رندر می‌شود، بی لینک */
  disabled?: boolean
  separator?: boolean
  heading?: string
}

// نگاشت نقش → صفحه عیناً از DECISIONS.md §ت۹. مسیرهای کارت‌های ۷ تا ۱۶ هنوز وجود ندارند؛
// ردیفشان این‌جا هست تا اسکلت کامل باشد (ساختِ صفحه‌ها کار این کارت نیست).
export const sidebarMenu: MenuItem[] = [
  // پیشخوان
  { heading: "پیشخوان" },
  { title: "داشبورد", path: "/dashboard/overview", icon: "home-2", roles: ["SYSTEM_ADMIN"] },
  { title: "صدور بارنامه", path: "/dashboard/issue", icon: "notepad-edit", roles: ["ISSUER"] },
  { title: "توزیع امروز", path: "/dashboard/distribution", icon: "delivery", roles: ["CITY_AGENT"] },
  // متصدی صدور فقط بارنامه‌های شهر خودش را می‌بیند (گیت در خودِ صفحه، کارت ۸)
  { title: "بارنامه‌ها", path: "/dashboard/waybills", icon: "document", roles: ["SYSTEM_ADMIN", "HQ_EXPERT", "ISSUER"] },

  // گزارش‌ها
  { heading: "گزارش‌ها", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  { title: "گزارش بارنامه‌ها", path: "/dashboard/reports/waybills", icon: "chart-line-up-2", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  { title: "گزارش کسری و مفقودی", path: "/dashboard/reports/discrepancies", icon: "information-2", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  // ت۱۰: گزارش تسویه با برچسب «نمونه» ارائه می‌شود
  { title: "گزارش تسویه", path: "/dashboard/reports/settlement", icon: "calculator", badge: "نمونه", badgeVariant: "warning", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },

  // داده‌ی پایه
  { heading: "داده‌ی پایه", roles: ["SYSTEM_ADMIN"] },
  { title: "شهرها", path: "/dashboard/admin/cities", icon: "geolocation", roles: ["SYSTEM_ADMIN"] },
  { title: "شعبه‌ها", path: "/dashboard/admin/branches", icon: "bank", roles: ["SYSTEM_ADMIN"] },
  { title: "کاربران", path: "/dashboard/admin/users", icon: "user-square", roles: ["SYSTEM_ADMIN"] },
  { title: "تعرفه‌ها", path: "/dashboard/admin/tariffs", icon: "dollar", roles: ["SYSTEM_ADMIN"] },

  // سامانه
  { heading: "سامانه", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  { title: "صندوق پیامک", path: "/dashboard/sms", icon: "sms", roles: ["SYSTEM_ADMIN"] },
  { title: "گزارش فعالیت‌ها", path: "/dashboard/logs", icon: "scroll", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  // ت۸/ت۹: بارگیری-دیسپچ و ورود اکسل ساخته می‌شوند ولی فلگشان در این دمو خاموش است
  { title: "بارگیری و دیسپچ", icon: "delivery-3", roles: ["SYSTEM_ADMIN"], disabled: true },
  { title: "ورود اکسل", icon: "file-up", roles: ["SYSTEM_ADMIN"], disabled: true },
]
