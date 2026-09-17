// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/toolbar-menu.tsx
// انحراف عمدی: از TOOLBAR_MENU بازار می‌خواند + فیلتر نقش واقعی
'use client';

import { useMenu } from '@/hooks/use-menu';
import { TOOLBAR_MENU } from '@/config/layout-14.config';
import { cn } from '@/lib/utils';
import { KeenIcon, Button, ComingSoonBadge, comingSoonToast } from '@atlas/ui';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

export function ToolbarMenu() {
  const pathname = usePathname();
  const { isActive } = useMenu(pathname);
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role ?? '';

  const visible = TOOLBAR_MENU.filter(
    (item) => !item.roles || item.roles.includes(role),
  );

  return (
    <div className="flex items-center min-w-0 overflow-x-auto">
      <nav className="list-none flex items-center gap-1">
        {visible.map((item) => {
          const active = isActive(item.path);
          return (
            <Button
              key={item.path}
              size="sm"
              variant="ghost"
              className={cn(
                'inline-flex items-center gap-1.5 text-sm font-medium shrink-0',
                active
                  ? 'bg-muted text-foreground'
                  : 'text-secondary-foreground hover:text-primary',
              )}
              asChild
            >
              <Link
                href={item.path}
                onClick={item.comingSoon ? () => comingSoonToast(item.title, item.expectedSprint) : undefined}
              >
                <KeenIcon icon={item.icon} className="size-4" />
                {item.title}
                {item.comingSoon && <ComingSoonBadge expectedSprint={item.expectedSprint} />}
              </Link>
            </Button>
          );
        })}
      </nav>
    </div>
  );
}
