'use client';

import Link from 'next/link';
import { ChevronFirst, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSettings } from '@/providers/settings-provider';
import { Button } from '@atlas/ui';

export function SidebarHeader() {
  const { settings, storeOption } = useSettings();

  const handleToggleClick = () => {
    storeOption('layouts.demo1.sidebarCollapse', !settings.layouts.demo1.sidebarCollapse);
  };

  return (
    <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
      <Link href="/dashboard">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-md bg-primary flex items-center justify-center shrink-0 default-logo">
            <FileText className="size-4 text-primary-foreground" />
          </div>
          <span className="text-sm font-semibold text-foreground default-logo">سامانه فیش حقوقی</span>
          <div className="size-7 rounded-md bg-primary flex items-center justify-center shrink-0 small-logo">
            <FileText className="size-4 text-primary-foreground" />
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
          settings.layouts.demo1.sidebarCollapse ? 'ltr:rotate-180' : 'rtl:rotate-180',
        )}
      >
        <ChevronFirst className="size-4!" />
      </Button>
    </div>
  );
}
