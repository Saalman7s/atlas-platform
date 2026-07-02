'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, PlusCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SignOutButton } from './sign-out-button';

type AppShellProps = {
  userName?: string | null;
  children: ReactNode;
};

type NavItem = {
  label: string;
  href: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'داشبورد', href: '/dashboard' },
  { label: 'سفارشات', href: '/dashboard/orders' },
  { label: 'جاب‌ها', href: '/dashboard/jobs' },
  { label: 'سلامت Providerها', href: '/dashboard/providers' },
  { label: 'Tenant', href: '/dashboard/tenants' },
];

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ userName, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const title = useMemo(() => {
    const match = NAV_ITEMS.find((item) => isActivePath(pathname, item.href));
    return match?.label ?? 'AI Print Dashboard';
  }, [pathname]);

  return (
    <div className="flex h-full w-full">
      <aside className="hidden w-72 shrink-0 border-e border-border bg-card lg:flex lg:flex-col">
        <div className="border-b border-border px-5 py-4">
          <p className="text-sm text-muted-foreground">Atlas Platform</p>
          <h1 className="text-lg font-bold">AI Print</h1>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/dashboard/orders/new"
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <PlusCircle className="size-4" />
            سفارش جدید
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="inline-flex items-center justify-center rounded-md border border-border p-2 lg:hidden"
                aria-label="باز و بسته کردن منو"
              >
                <Menu className="size-4" />
              </button>
              <div>
                <p className="text-xs text-muted-foreground">پنل مدیریت</p>
                <h2 className="text-base font-semibold lg:text-lg">{title}</h2>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <p className="hidden text-sm text-muted-foreground sm:block">
                {userName ?? 'کاربر سیستم'}
              </p>
              <SignOutButton />
            </div>
          </div>
          {mobileOpen && (
            <nav className="space-y-1 border-t border-border p-3 lg:hidden">
              {NAV_ITEMS.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center rounded-lg px-3 py-2 text-sm ${
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/dashboard/orders/new"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
              >
                <PlusCircle className="size-4" />
                سفارش جدید
              </Link>
            </nav>
          )}
        </header>
        <main className="min-h-0 flex-1 overflow-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
