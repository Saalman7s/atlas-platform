import { Monitor, Settings, ShieldUser } from 'lucide-react';
import { type MenuConfig } from './types';

export const MENU_SIDEBAR: MenuConfig = [
  {
    title: 'مدیریت هاست',
    icon: Monitor,
    children: [
      { title: 'سایت‌ها', path: '/dashboard/sites' },
      { title: 'دامنه‌ها', path: '/dashboard/domains' },
      { title: 'فایل منیجر', path: '/dashboard/file-manager' },
      { title: 'مدیریت دیتابیس', path: '/dashboard/db-manager' },
      { title: 'مارکت‌پلیس افزونه‌ها', path: '/dashboard/marketplace/plugins' },
      { title: 'مارکت‌پلیس طراحی', path: '/dashboard/marketplace/design' },
      { title: 'پیامک', path: '/dashboard/sms' },
      { title: 'تنظیمات', path: '/dashboard/settings' },
    ],
  },
  {
    title: 'حساب کاربری',
    icon: Settings,
    children: [
      { title: 'پروفایل', path: '/account/home/user-profile' },
      { title: 'صورت‌حساب', path: '/account/billing/basic' },
      { title: 'امنیت', path: '/account/security/overview' },
    ],
  },
  { heading: 'مدیریت' },
  {
    title: 'مدیریت کاربران',
    icon: ShieldUser,
    adminOnly: true,
    children: [
      { title: 'کاربران', path: '/user-management/users' },
      { title: 'نقش‌ها', path: '/user-management/roles' },
      { title: 'دسترسی‌ها', path: '/user-management/permissions' },
      { title: 'لاگ‌ها', path: '/user-management/logs' },
      { title: 'تنظیمات', path: '/user-management/settings' },
    ],
  },
];
