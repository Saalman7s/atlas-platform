export interface MenuItem {
  title?: string
  path?: string
  icon?: string
  badge?: string
  badgeVariant?: "primary" | "success" | "warning" | "danger"
  children?: MenuItem[]
  roles?: string[]
  permissions?: string[]
  disabled?: boolean
  separator?: boolean
  heading?: string
}

export const sidebarMenu: MenuItem[] = [
  { heading: "داشبورد" },
  { title: "خانه", path: "/dashboard", icon: "home-2" },

  { heading: "مدیریت پرسنل", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  { title: "لیست پرسنل", path: "/dashboard/personnel", icon: "people", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  { title: "افزودن پرسنل", path: "/dashboard/personnel/create", icon: "user-plus", roles: ["SUPER_ADMIN", "ADMIN"] },

  { heading: "خرید اعتباری", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR", "SUPPLIER", "PERSONNEL"] },
  {
    title: "درخواست‌های خرید اعتباری",
    icon: "bag-tick",
    roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR", "SUPPLIER", "PERSONNEL"],
    children: [
      { title: "لیست درخواست‌ها", path: "/dashboard/purchase-requests", icon: "document" },
      { title: "درخواست جدید", path: "/dashboard/purchase-requests/new", icon: "plus-circle" },
    ],
  },
  {
    title: "معرفی‌نامه‌ها",
    icon: "file-text",
    roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"],
    children: [
      { title: "لیست معرفی‌نامه‌ها", path: "/dashboard/introductions", icon: "document" },
      { title: "معرفی‌نامه جدید", path: "/dashboard/introductions/new", icon: "plus-circle", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
    ],
  },

  { heading: "مدیریت اعتبارات", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  {
    title: "اعتبارات",
    icon: "wallet",
    roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"],
    children: [
      { title: "تخصیص اعتبار", path: "/dashboard/credits/new", icon: "plus-circle" },
      { title: "لیست اعتبارات", path: "/dashboard/credits", icon: "document" },
      { title: "گزارش مصرف", path: "/dashboard/credits/report", icon: "chart-line" },
    ],
  },

  { heading: "اقساط", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  {
    title: "مدیریت اقساط",
    icon: "calendar",
    roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"],
    children: [
      { title: "لیست اقساط", path: "/dashboard/installments", icon: "document" },
      { title: "اقساط معوق", path: "/dashboard/installments/overdue", icon: "notification-bing", badge: "!", badgeVariant: "danger" },
    ],
  },

  { heading: "تسویه مالی", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  {
    title: "تسویه مالی", 
    icon: "calculator",
    roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"],
    children: [
      { title: "تسویه مالی", path: "/dashboard/settlements", icon: "dollar" },
      { title: "تاریخچه تسویه‌ها", path: "/dashboard/settlements/history", icon: "time" },
    ],
  },

  { heading: "فروشگاه‌ها", roles: ["SUPER_ADMIN", "ADMIN", "SUPPLIER"] },
  { title: "فروشگاه‌ها", path: "/dashboard/suppliers", icon: "shop", roles: ["SUPER_ADMIN", "ADMIN", "SUPPLIER"] },

  { heading: "قراردادها", roles: ["SUPER_ADMIN", "ADMIN"] },
  {
    title: "قراردادها",
    icon: "notepad",
    roles: ["SUPER_ADMIN", "ADMIN"],
    children: [
      { title: "لیست قراردادها", path: "/dashboard/contracts", icon: "document" },
      { title: "قرارداد جدید", path: "/dashboard/contracts/new", icon: "plus-circle" },
      { title: "گزارش قراردادها", path: "/dashboard/contracts/report", icon: "chart-line" },
    ],
  },


  { heading: "تبلیغات و مالی", roles: ["SUPER_ADMIN", "ADMIN"] },
  {
    title: "تبلیغات",
    icon: "abstract-14",
    roles: ["SUPER_ADMIN", "ADMIN"],
    children: [
      { title: "لیست تبلیغات", path: "/dashboard/promotions", icon: "document" },
      { title: "تبلیغ جدید", path: "/dashboard/promotions/new", icon: "plus-circle" },
    ],
  },
  {
    title: "هزینه‌ها",
    icon: "receipt-square",
    roles: ["SUPER_ADMIN", "ADMIN"],
    children: [
      { title: "لیست هزینه‌ها", path: "/dashboard/expenses", icon: "document" },
      { title: "هزینه جدید", path: "/dashboard/expenses/new", icon: "plus-circle" },
    ],
  },
  { title: "سود و زیان", path: "/dashboard/profit-loss", icon: "chart-line-up-2", roles: ["SUPER_ADMIN", "ADMIN"] },
  { heading: "سازمان", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "مدیریت سازمان‌ها", path: "/dashboard/organizations", icon: "bank", roles: ["SUPER_ADMIN"] },
  { title: "تنظیمات سازمان", path: "/dashboard/organization/settings", icon: "setting-2", roles: ["SUPER_ADMIN", "ADMIN"] },

  { heading: "گزارشات", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  {
    title: "گزارشات",
    icon: "chart-pie-simple",
    roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"],
    children: [
      { title: "گزارش مالی", path: "/dashboard/reports/financial", icon: "dollar" },
      { title: "گزارش پرسنل", path: "/dashboard/reports/personnel", icon: "people" },
      { title: "سود و زیان", path: "/dashboard/reports/profit-loss", icon: "chart-line-up-2", roles: ["SUPER_ADMIN", "ADMIN"] },
    ],
  },

  { heading: "سیستم", roles: ["SUPER_ADMIN"] },
  { title: "کاربران سیستم", path: "/dashboard/users", icon: "user-square", roles: ["SUPER_ADMIN"] },
  { title: "لاگ ورودی‌های دسته‌ای", path: "/dashboard/import-logs", icon: "file-up", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "لاگ فعالیت‌ها", path: "/dashboard/logs", icon: "scroll", roles: ["SUPER_ADMIN"] },
  { title: "تنظیمات سیستم", path: "/dashboard/settings", icon: "setting-2", roles: ["SUPER_ADMIN"] },
]
