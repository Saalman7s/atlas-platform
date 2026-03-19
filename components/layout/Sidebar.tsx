'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'داشبورد' },
  { href: '/dashboard/credits', label: 'مدیریت اعتبارات' },
  { href: '/dashboard/users', label: 'کاربران' },
  { href: '/dashboard/reports', label: 'گزارش‌ها' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col h-full">
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-xl font-bold">اعتبار</h1>
        <p className="text-xs text-muted-foreground mt-1">سامانه مدیریت اعتبارات</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'block px-4 py-2 rounded-md text-sm transition-colors',
              pathname === item.href
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-white/10'
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
