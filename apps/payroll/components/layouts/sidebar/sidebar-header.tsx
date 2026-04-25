'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronFirst, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@atlas/ui';
import { useSidebar } from '@/hooks/use-sidebar';

export function SidebarHeader() {
  const { isCollapsed, toggleCollapse } = useSidebar();
  const pathname = usePathname();
  const isPortal = pathname.startsWith('/portal');

  const handleToggleClick = () => {
    toggleCollapse();
  };

  return (
    <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
      <Link href={isPortal ? '/portal/payslips' : '/dashboard'}>
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-md bg-primary flex items-center justify-center shrink-0 default-logo">
            <span className="text-xs font-bold text-primary-foreground">PH</span>
          </div>
          <div className="flex flex-col default-logo">
            <span className="text-xs font-bold text-foreground leading-tight">پارس هونام</span>
            <span className="text-[10px] text-muted-foreground leading-tight">سامانه فیش حقوقی</span>
          </div>
        </div>
      </Link>
      <Button
        onClick={handleToggleClick}
        size="sm"
        mode="icon"
        variant="outline"
        className={cn(
          'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4',
          isCollapsed ? 'ltr:rotate-180' : 'rtl:rotate-180',
        )}
      >
        <ChevronFirst className="size-4!" />
      </Button>
    </div>
  );
}
