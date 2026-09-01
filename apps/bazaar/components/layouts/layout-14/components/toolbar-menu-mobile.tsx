// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/toolbar-menu-mobile.tsx
'use client';

import { useMenu } from '@/hooks/use-menu';
import { Menu } from 'lucide-react';
import { TOOLBAR_MENU } from '@/config/layout-14.config';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

export function ToolbarMenuMobile() {
  const pathname = usePathname();
  const { isActive } = useMenu(pathname);
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role ?? '';

  const visible = TOOLBAR_MENU.filter(
    (item) => !item.roles || item.roles.includes(role),
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-start">
          <Menu /> منو
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width)">
        {visible.map((item) => {
          const active = isActive(item.path);
          return (
            <DropdownMenuItem
              key={item.path}
              asChild
              {...(active && { 'data-here': 'true' })}
            >
              <Link href={item.path} className="flex items-center gap-2">
                <KeenIcon icon={item.icon} className="size-4" />
                {item.title}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
