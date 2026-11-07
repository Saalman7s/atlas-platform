// برچسب‌های فارسی برای چارت سازمانی
// منبع: `packages/core/database/prisma/smart-org/schema.prisma` — `enum OrgUnit` (خط ۵۰)
// و `enum WorkspaceRole` (خط ۴۰)

/** برچسب فارسی سیزده واحد سازمانی (OrgUnit) */
export const ORG_UNIT_LABELS: Record<string, string> = {
  MANAGEMENT: 'مدیریت',
  MARKETING: 'بازاریابی',
  SALES: 'فروش',
  LEGAL: 'حقوقی',
  FINANCE: 'مالی',
  HR: 'منابع انسانی',
  CUSTOMER: 'مشتریان و پشتیبانی',
  CONTENT: 'محتوا و شبکه اجتماعی',
  TECH: 'فنی و عملیات',
  INFRASTRUCTURE: 'زیرساخت و سرور',
  PROCUREMENT: 'خرید و تأمین',
  INVENTORY: 'انبار و موجودی',
  PRODUCTION: 'تولید',
}

/** برچسب فارسی پنج نقش عضویت (WorkspaceRole) */
export const WORKSPACE_ROLE_LABELS: Record<string, string> = {
  OWNER: 'مالک',
  ADMIN: 'مدیر محیط کاری',
  MANAGER: 'مدیر واحد',
  MEMBER: 'کارمند',
  VIEWER: 'فقط خواندن',
}
