// Source: apps/etebar/config/menu.ts
// card 19: dispatch/import items now driven by FEATURES flag — real link when on, disabled (به زودی) when off
//
// تفاوت‌ها با مرجع: فیلد `creditModule` (مخصوص etebar) حذف شد و `roles` از `string[]` به
// `Role[]` سخت شد. دلیل دوم: با `string[]` یک نقشِ جامانده از etebar (مثلاً "ADMIN")
// بی هیچ خطای کامپایل می‌نشیند و منوی کناری را برای همه‌ی کاربرهای دمو **خالی** می‌کند؛
// با `Role[]` همان اشتباه خطای tsc می‌دهد.
import type { Role } from '@prisma/barname-client'
import { FEATURES } from '@/config/features'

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
  // کارت ۱۴: داشبورد برای هر چهار نقش معنا دارد و اعدادش در خودِ کوئری به نقش محدود می‌شود
  // (`app/dashboard/overview/_lib/overview-access.ts` — متصدی فقط صدور شعبه‌ی خودش، نماینده فقط
  // توزیع شعبه‌ی خودش)، نه با پنهان‌کردن کارت‌ها پس از محاسبه. صفحه‌ی فرودِ هر نقش جداست
  // (`overview/_lib/role-home.ts`) ولی دسترسی به داشبورد را از کسی نمی‌گیریم.
  { title: "داشبورد", path: "/dashboard/overview", icon: "home-2", roles: ["SYSTEM_ADMIN", "HQ_EXPERT", "ISSUER", "CITY_AGENT"] },
  { title: "صدور بارنامه", path: "/dashboard/issue", icon: "notepad-edit", roles: ["ISSUER"] },
  { title: "توزیع امروز", path: "/dashboard/distribution", icon: "delivery", roles: ["CITY_AGENT"] },
  // متصدی صدور فقط بارنامه‌های شهر خودش را می‌بیند (گیت در خودِ صفحه، کارت ۸)
  { title: "بارنامه‌ها", path: "/dashboard/waybills", icon: "document", roles: ["SYSTEM_ADMIN", "HQ_EXPERT", "ISSUER"] },

  // گزارش‌ها
  { heading: "گزارش‌ها", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  // کارت ۱۴ — اصلاح دو لینک مرده: این دو مسیر هیچ‌وقت ساخته نشدند. کارت ۱۰ `reports/monthly` و
  // `reports/settlement` را ساخت (و یک hub روی `/dashboard/reports`)؛ «گزارش کسری و مفقودی»
  // صفحه‌ی مستقلی ندارد و فیلتر وضعیتِ کارت ۸ همان را نشان می‌دهد.
  { title: "تفکیک ماهانه‌ی شهرها", path: "/dashboard/reports/monthly", icon: "chart-line-up-2", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
  // ⚠️ هایلایتِ آیتم فعال در sidebar با `pathname` سنجیده می‌شود (`components/layouts/sidebar/
  // sidebar-menu.tsx:33`) و query string را نمی‌بیند؛ پس وقتی این لینک باز است، آیتم «بارنامه‌ها»
  // هایلایت می‌شود، نه این یکی. لینک درست کار می‌کند و صفحه‌ی موجود را با فیلتر «کسری» باز
  // می‌کند — رفعِ هایلایت به `components/**` (مالکِ کارت ۵) نیاز دارد، پس در این کارت نیست.
  { title: "کسری و مفقودی", path: "/dashboard/waybills?status=SHORTAGE", icon: "information-2", roles: ["SYSTEM_ADMIN", "HQ_EXPERT"] },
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
  // ت۸/ت۹: بارگیری-دیسپچ و ورود اکسل — card 19: real link when env flag is on, disabled (به زودی) when off
  FEATURES.dispatch
    ? { title: "بارگیری و دیسپچ", path: "/dashboard/dispatch", icon: "delivery-3", roles: ["SYSTEM_ADMIN"] as Role[] }
    : { title: "بارگیری و دیسپچ", icon: "delivery-3", roles: ["SYSTEM_ADMIN"] as Role[], disabled: true },
  FEATURES.excelImport
    ? { title: "ورود اکسل", path: "/dashboard/import", icon: "file-up", roles: ["SYSTEM_ADMIN"] as Role[] }
    : { title: "ورود اکسل", icon: "file-up", roles: ["SYSTEM_ADMIN"] as Role[], disabled: true },
]
