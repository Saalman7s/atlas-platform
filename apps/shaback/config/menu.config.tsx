import {
  Activity,
  AppWindow,
  CalendarDays,
  FileText,
  Layers3,
  LayoutDashboard,
  MessageSquare,
  Settings,
  UserCircle2,
  Users,
} from 'lucide-react';
import { type MenuConfig } from './types';

export const MENU_SIDEBAR: MenuConfig = [
  {
    title: 'sidebar.dashboard',
    icon: LayoutDashboard,
    path: '/dashboard',
  },
  { heading: 'sidebar.admin_section', requiresPermission: 'users.read' },
  {
    title: 'داشبورد مدیریت',
    icon: Activity,
    path: '/admin',
    requiresPermission: 'users.read',
  },
  {
    title: 'sidebar.admin.users',
    icon: Users,
    path: '/admin/users',
    requiresPermission: 'users.read',
  },
  {
    title: 'sidebar.admin.workspaces',
    icon: AppWindow,
    path: '/admin/workspaces',
    requiresPermission: 'users.read',
  },
  {
    title: 'sidebar.admin.plans',
    icon: Layers3,
    path: '/admin/plans',
    requiresPermission: 'plans.read',
  },
  {
    title: 'sidebar.admin.roles',
    icon: Settings,
    path: '/admin/roles',
    requiresPermission: 'roles.read',
  },
  {
    title: 'اشتراک‌ها',
    icon: UserCircle2,
    path: '/admin/subscriptions',
    requiresPermission: 'plans.read',
  },
  {
    title: 'پرداخت‌ها',
    icon: AppWindow,
    path: '/admin/payments',
    requiresPermission: 'plans.read',
  },
  { heading: 'sidebar.content_management' },
  {
    title: 'sidebar.posts.title',
    icon: FileText,
    children: [
      { title: 'sidebar.posts.all', path: '/posts/all' },
      { title: 'sidebar.posts.create', path: '/posts/create' },
      { title: 'sidebar.posts.scheduled', path: '/posts/scheduled' },
      { title: 'sidebar.posts.drafts', path: '/posts/drafts' },
      // catch-all for /posts/[id]/edit — must be last
      { title: 'ویرایش پست', path: '/posts/', hideFromMenu: true },
    ],
  },
  {
    title: 'sidebar.channels.title',
    icon: MessageSquare,
    children: [
      { title: 'sidebar.channels.all', path: '/channels/all' },
      { title: 'sidebar.channels.connect', path: '/channels/connect' },
      {
        title: 'sidebar.channels.eitaa',
        path: '/channels/eitaa',
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.bale',
        path: '/channels/bale',
        disabled: true,
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.rubika',
        path: '/channels/rubika',
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.gap',
        path: '/channels/gap',
        disabled: true,
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.igap',
        path: '/channels/igap',
        disabled: true,
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.soroush_plus',
        path: '/channels/soroush',
        disabled: true,
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.aparat',
        path: '/channels/aparat',
        disabled: true,
        hideFromMenu: true,
      },
      {
        title: 'sidebar.channels.wordpress',
        path: '/channels/wordpress',
        disabled: true,
        hideFromMenu: true,
      },
      // catch-all for /channels/[channelId] — must be last
      { title: 'جزئیات کانال', path: '/channels/', hideFromMenu: true },
    ],
  },
  {
    title: 'sidebar.calendar',
    icon: CalendarDays,
    path: '/calendar',
  },
  { heading: 'sidebar.workspace' },
  {
    title: 'sidebar.workspaces.title',
    icon: Users,
    children: [
      { title: 'sidebar.workspaces.my_workspaces', path: '/workspace/all' },
      {
        title: 'sidebar.workspaces.create',
        path: '/workspace/create',
        hideFromMenu: true,
      },
      {
        title: 'اعضا و نقش‌ها',
        path: '/workspace/members',
        requiresWorkspaceType: ['team', 'organization'],
      },
      {
        title: 'تیم‌ها',
        path: '/workspace/teams',
        requiresWorkspaceType: ['organization'],
      },
      { title: 'مدیریت اشتراک', path: '/workspace/billing' },
      { title: 'کیف‌پول', path: '/workspace/wallet' },
      // catch-all for /workspace/[id]/edit — must be last
      { title: 'ویرایش محیط کاری', path: '/workspace/', hideFromMenu: true },
    ],
  },
  { heading: 'تنظیمات' },
  {
    title: 'حساب کاربری',
    icon: UserCircle2,
    children: [
      { title: 'پروفایل', path: '/account/home/profile' },
      {
        title: 'امنیت',
        children: [
          { title: 'نمای کلی امنیت', path: '/account/security/overview' },
          {
            title: 'مدیریت دستگاه‌ها',
            path: '/account/security/device-management',
          },
          {
            title: 'بک‌آپ و بازیابی',
            path: '/account/security/backup-and-recovery',
          },
          { title: 'لاگ امنیتی', path: '/account/security/security-log' },
        ],
      },
      { title: 'معرفی دوستان', path: '/account/referral' },
      { title: 'اعلان‌ها', path: '/account/notifications' },
      { title: 'ظاهر', path: '/account/appearance' },
    ],
  },
  {
    title: 'قابلیت‌ها',
    icon: Layers3,
    badge: 'به‌زودی',
    children: [
      { title: 'برچسب‌ها', path: '/features/tags', disabled: true },
      {
        title: 'گروه‌های کانال',
        path: '/features/channel-groups',
      },
      {
        title: 'پاسخ‌های ذخیره‌شده',
        path: '/features/saved-replies',
        disabled: true,
      },
    ],
  },
  {
    title: 'سایر',
    icon: AppWindow,
    badge: 'به‌زودی',
    children: [
      {
        title: 'اپ‌ها و افزونه‌ها',
        path: '/other/apps-extras',
        disabled: true,
      },
      { title: 'قابلیت‌های بتا', path: '/other/beta-features', disabled: true },
      { title: 'دعوت از دوستان', path: '/other/refer', disabled: true },
    ],
  },
];

export const MENU_SIDEBAR_CUSTOM: MenuConfig = [
  // Menu intentionally left empty. Demo store routes are disabled for Shaback.
];

export const MENU_SIDEBAR_COMPACT: MenuConfig = [
  {
    title: 'sidebar.dashboard',
    icon: LayoutDashboard,
    children: [
      { title: 'نمای کلی', path: '/' },
      {
        title: 'sidebar.admin.plans',
        path: '/admin/plans',
        requiresPermission: 'plans.read',
      },
      {
        title: 'sidebar.admin.roles',
        path: '/admin/roles',
        requiresPermission: 'roles.read',
      },
      {
        title: 'sidebar.admin.users',
        path: '/admin/users',
        requiresPermission: 'users.read',
      },
      {
        title: 'اشتراک‌ها',
        path: '/admin/subscriptions',
        requiresPermission: 'plans.read',
      },
      {
        title: 'پرداخت‌ها',
        path: '/admin/payments',
        requiresPermission: 'plans.read',
      },
    ],
  },
  {
    title: 'sidebar.posts.title',
    icon: FileText,
    children: [
      { title: 'sidebar.posts.all', path: '/posts/all' },
      { title: 'sidebar.posts.create', path: '/posts/create' },
      { title: 'sidebar.posts.scheduled', path: '/posts/scheduled' },
      { title: 'sidebar.posts.drafts', path: '/posts/drafts' },
      // catch-all for /posts/[id]/edit — must be last
      { title: 'ویرایش پست', path: '/posts/', hideFromMenu: true },
    ],
  },
  {
    title: 'sidebar.channels.title',
    icon: MessageSquare,
    children: [
      { title: 'sidebar.channels.all', path: '/channels/all' },
      { title: 'sidebar.channels.connect', path: '/channels/connect' },
      { title: 'sidebar.channels.eitaa', path: '/channels/eitaa' },
      {
        title: 'sidebar.channels.bale',
        path: '/channels/bale',
        disabled: true,
      },
      {
        title: 'sidebar.channels.rubika',
        path: '/channels/rubika',
        disabled: true,
      },
      { title: 'sidebar.channels.gap', path: '/channels/gap', disabled: true },
      {
        title: 'sidebar.channels.igap',
        path: '/channels/igap',
        disabled: true,
      },
      {
        title: 'sidebar.channels.soroush_plus',
        path: '/channels/soroush',
        disabled: true,
      },
      {
        title: 'sidebar.channels.aparat',
        path: '/channels/aparat',
        disabled: true,
      },
      {
        title: 'sidebar.channels.telegram',
        path: '/channels/telegram',
        disabled: true,
      },
      {
        title: 'sidebar.channels.wordpress',
        path: '/channels/wordpress',
        disabled: true,
      },
      // catch-all for /channels/[channelId] — must be last
      { title: 'جزئیات کانال', path: '/channels/' },
    ],
  },
  {
    title: 'تنظیمات',
    icon: Settings,
    children: [
      { title: 'پروفایل', path: '/account/home/profile' },
      { title: 'ظاهر', path: '/account/appearance' },
      { title: 'اعلان‌ها', path: '/account/notifications' },
      { title: 'امنیت', path: '/account/security/overview' },
      {
        title: 'مدیریت دستگاه‌ها',
        path: '/account/security/device-management',
      },
      { title: 'لاگ امنیتی', path: '/account/security/security-log' },
      {
        title: 'بک‌آپ و بازیابی',
        path: '/account/security/backup-and-recovery',
      },
      { title: 'صورتحساب', path: '/workspace/billing' },
      { title: 'کیف‌پول', path: '/workspace/wallet' },
    ],
  },
];

// Mega menu is intentionally disabled for now.
// Keep exported constants to avoid breaking imports in layout components.
export const MENU_MEGA: MenuConfig = [];
export const MENU_MEGA_MOBILE: MenuConfig = [];
