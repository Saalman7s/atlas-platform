// نگاشت نام آیکون‌های config/landing.ts به lucide — config داده‌ی خالص می‌ماند و به React وابسته نیست.
import {
  BadgeCheck,
  Bell,
  CalendarDays,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import type { LandingIcon } from '@/config/landing'

export const landingIcons: Record<LandingIcon, LucideIcon> = {
  smartphone: Smartphone,
  'user-check': UserCheck,
  'shield-check': ShieldCheck,
  'file-text': FileText,
  'credit-card': CreditCard,
  'badge-check': BadgeCheck,
  'layout-dashboard': LayoutDashboard,
  history: History,
  bell: Bell,
  phone: Phone,
  store: Store,
  calendar: CalendarDays,
}
