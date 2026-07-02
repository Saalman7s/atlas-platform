// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo8/components/sidebar-menu.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Layers,
  Settings,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type MenuItem = {
  title: string;
  icon: any;
  path?: string;
  children?: MenuItem[];
};

export function SidebarMenu() {
  const pathname = usePathname();

  const isActive = (path?: string) => {
    if (!path) return false;
    if (pathname === path) return true;
    // '/dashboard' is a prefix of every route, so only treat it as an exact
    // match; other paths (e.g. '/dashboard/orders') still match sub-routes.
    return path !== '/dashboard' && pathname.startsWith(`${path}/`);
  };

  const hasActiveChild = (children?: MenuItem[]) => {
    if (!children) return false;
    return children.some((child) => isActive(child.path));
  };

  const menuConfig: MenuItem[] = [
    {
      title: 'داشبورد',
      icon: LayoutDashboard,
      path: '/dashboard',
    },
    {
      title: 'سفارشات',
      icon: FileText,
      path: '/dashboard/orders',
    },
    {
      title: 'جاب‌ها',
      icon: Layers,
      path: '/dashboard/jobs',
    },
    {
      title: 'مدیریت',
      icon: Settings,
      children: [
        { title: 'Providerها', icon: Settings, path: '/dashboard/providers' },
        { title: 'Tenantها', icon: Users, path: '/dashboard/tenants' },
      ],
    },
  ];

  const buildMenu = (items: MenuItem[]) => {
    return items.map((item, index) => (
      <div key={index} className="flex flex-col items-center">
        {item.children ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                data-here={hasActiveChild(item.children) || undefined}
                className={cn(
                  'flex flex-col items-center justify-center w-[60px] h-[60px] gap-1 rounded-lg shadow-none',
                  'text-xs font-medium text-secondary-foreground bg-transparent',
                  'hover:text-primary hover:bg-background hover:border-border',
                  'data-[state=open]:text-primary data-[state=open]:bg-background data-[state=open]:border-border',
                  'data-[here=true]:text-primary data-[here=true]:bg-background data-[here=true]:border-border',
                )}
              >
                {item.icon && <item.icon className="size-5!" />}
                {item.title}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side="right"
              className="w-[200px]"
            >
              <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {item.children.map((child, childIndex) => (
                <DropdownMenuItem key={childIndex} asChild>
                  <Link href={child.path || '#'}>{child.title}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link
            data-active={isActive(item.path) || undefined}
            href={item.path || '#'}
            className={cn(
              'flex flex-col items-center justify-center w-[62px] h-[60px] gap-1 p-2 rounded-lg',
              'text-xs font-medium text-muted-foreground bg-transparent',
              'hover:text-primary hover:bg-background hover:border-border',
              'data-[active=true]:text-primary data-[active=true]:bg-background data-[active=true]:border-border',
            )}
          >
            {item.icon && <item.icon className="size-5!" />}
            {item.title}
          </Link>
        )}
      </div>
    ));
  };

  return (
    <div className="flex flex-col gap-2.5 grow kt-scrollable-y-auto max-h-[calc(100vh-5rem)] lg:max-h-[calc(100vh-6rem)]">
      {buildMenu(menuConfig)}
    </div>
  );
}
