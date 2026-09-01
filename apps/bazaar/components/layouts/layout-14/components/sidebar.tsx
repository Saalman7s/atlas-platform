// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/sidebar.tsx
// انحراف عمدی (به درخواست سعید): SidebarPrimary (آیکون‌ریل خاکستری) حذف شد —
// مانیتور اپراتور کوچک است و این ستون جدا فقط جا اشغال می‌کرد؛ بخش‌های
// عملیات/کالا/مالی/مدیریت مستقیماً در آکاردئون SidebarSecondary دیده می‌شوند
'use client';

import { SidebarSecondary } from './sidebar-secondary';

export function Sidebar() {
  return (
    <aside className="fixed overflow-hidden top-(--header-height) start-0 z-20 bottom-0 transition-all duration-300 flex items-stretch flex-shrink-0 w-(--sidebar-width) in-data-[sidebar-open=false]:w-(--sidebar-collapsed-width) border-e border-border">
      <SidebarSecondary />
    </aside>
  );
}
