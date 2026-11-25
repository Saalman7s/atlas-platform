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
  /** آیتم سامانه اعتبار — با کلید خاموش برای هر نقش جز SUPER_ADMIN «به زودی» می‌شود (credit-module-toggle) */
  creditModule?: boolean
}

export const sidebarMenu: MenuItem[] = [
  // پیشخوان
  { heading: "پیشخوان" },
  { title: "داشبورد", path: "/dashboard/overview", icon: "home-2" },
  { title: "سهام من", path: "/dashboard/my-shares", icon: "chart-pie-3", roles: ["PERSONNEL"] },

  // کارکنان (لینک مستقیم)
  { title: "کارکنان", path: "/dashboard/personnel", icon: "people", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  { title: "سهامداران", path: "/dashboard/shares", icon: "chart-pie-3", roles: ["SUPER_ADMIN", "ADMIN"] },

  // خرید اعتباری
  { heading: "خرید اعتباری", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR", "SUPPLIER", "PERSONNEL"] },
  { title: "اعتبارات", path: "/dashboard/credits", icon: "wallet", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"], creditModule: true },
  { title: "اعتبارات", icon: "wallet", roles: ["PERSONNEL"], disabled: true, creditModule: true },
  { title: "خریدهای اعتباری", path: "/dashboard/purchase-requests", icon: "document", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR", "SUPPLIER"], creditModule: true },
  { title: "خریدهای اعتباری", icon: "document", roles: ["PERSONNEL"], disabled: true, creditModule: true },
  { title: "معرفی‌نامه‌ها", path: "/dashboard/introductions", icon: "document", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"], creditModule: true },
  { title: "معرفی‌نامه‌ها", icon: "document", roles: ["PERSONNEL"], disabled: true, creditModule: true },

  // اقساط و تسویه (لینک مستقیم، بالای حسابداری)
  { title: "اقساط", path: "/dashboard/installments", icon: "calendar", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"], creditModule: true },
  { title: "اقساط", icon: "calendar", roles: ["PERSONNEL"], disabled: true, creditModule: true },
  { title: "تسویه حساب", path: "/dashboard/settlements", icon: "calculator", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"], creditModule: true },

  // فروشگاه‌ها و قراردادها
  { heading: "فروشگاه‌ها و قراردادها", roles: ["SUPER_ADMIN", "ADMIN", "SUPPLIER", "PERSONNEL"] },
  { title: "فروشگاه‌ها", path: "/dashboard/suppliers", icon: "shop", roles: ["SUPER_ADMIN", "ADMIN", "SUPPLIER"], creditModule: true },
  { title: "فروشگاه‌ها", icon: "shop", roles: ["PERSONNEL"], disabled: true, creditModule: true },
  { title: "قراردادها", path: "/dashboard/contracts", icon: "notepad", roles: ["SUPER_ADMIN", "ADMIN"], creditModule: true },
  { title: "تبلیغات", path: "/dashboard/promotions", icon: "abstract-14", roles: ["SUPER_ADMIN", "ADMIN"], creditModule: true },

  // حسابداری
  { heading: "حسابداری", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },
  { title: "درآمدها", path: "/dashboard/revenues", icon: "chart-line-up-2", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "هزینه‌ها", path: "/dashboard/expenses", icon: "receipt-square", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "گزارش مالی", path: "/dashboard/reports/financial", icon: "dollar", roles: ["SUPER_ADMIN", "ADMIN", "OPERATOR"] },

  // سامانه
  { heading: "سامانه", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "کاربران سامانه", path: "/dashboard/users", icon: "user-square", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "گزارش ورودی‌ها", path: "/dashboard/import-logs", icon: "file-up", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "گزارش فعالیت‌ها", path: "/dashboard/logs", icon: "scroll", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "پیامک انبوه", path: "/dashboard/sms", icon: "sms", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "تنظیمات سامانه", path: "/dashboard/settings", icon: "setting-2", roles: ["SUPER_ADMIN", "ADMIN"] },
  { title: "مدیریت سازمان‌ها", path: "/dashboard/organizations", icon: "bank", roles: ["SUPER_ADMIN"] },
]
