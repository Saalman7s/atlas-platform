import { Users, Home, FileText, Upload, Files, Building2, Calendar, Search } from 'lucide-react'
import type { MenuConfig } from './types'

export const MENU_SIDEBAR: MenuConfig = [
  { heading: 'داشبورد' },
  { title: 'خانه', path: '/dashboard', icon: Home },
  { heading: 'مدیریت' },
  { title: 'پیمان‌ها', path: '/dashboard/contracts', icon: Building2 },
  { title: 'پرسنل', path: '/dashboard/personnel', icon: Users },
  { title: 'حقوق ماهانه', path: '/dashboard/monthly-payroll', icon: Calendar },
  { title: 'جستجو با کد ملی', path: '/dashboard/lookup', icon: Search },
  { heading: 'فیش حقوقی' },
  { title: 'آپلود تکی', path: '/dashboard/slips/upload', icon: Upload },
  { title: 'آپلود دسته‌ای', path: '/dashboard/slips/bulk-upload', icon: Files },
  { title: 'لیست فیش‌ها', path: '/dashboard/slips', icon: FileText },
]

export const MENU_MEGA: MenuConfig = []

export const MENU_MEGA_MOBILE: MenuConfig = []
