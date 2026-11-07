// نگاشت نام آیکون (از config/landing.ts) به کامپوننت lucide-react
// config بی‌وابستگی به React می‌ماند؛ فقط این فایل lucide را می‌آورد.
export {
  FileText,
  BarChart2,
  Globe,
  LayoutDashboard,
  Terminal,
  ShieldCheck,
  Users,
  Server,
  Cloud,
  Cpu,
  Menu,
  X as XIcon,
} from 'lucide-react'

import type { LucideIcon } from 'lucide-react'
import {
  FileText,
  BarChart2,
  Globe,
  LayoutDashboard,
  Terminal,
  ShieldCheck,
  Users,
  Server,
  Cloud,
  Cpu,
} from 'lucide-react'

export const ICON_MAP: Record<string, LucideIcon> = {
  'file-text': FileText,
  'bar-chart-2': BarChart2,
  'globe': Globe,
  'layout-dashboard': LayoutDashboard,
  'terminal': Terminal,
  'shield-check': ShieldCheck,
  'users': Users,
  'server': Server,
  'cloud': Cloud,
  'cpu': Cpu,
}
