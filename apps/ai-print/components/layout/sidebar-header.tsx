// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo8/components/sidebar-header.tsx
'use client';

import Link from 'next/link';

export function SidebarHeader() {
  return (
    <div className="hidden lg:flex items-center justify-center shrink-0 pt-8 pb-3.5">
      <Link href="/dashboard">
        <div className="flex items-center justify-center size-[42px] rounded-lg bg-primary text-primary-foreground font-bold text-lg">
          AI
        </div>
      </Link>
    </div>
  );
}
