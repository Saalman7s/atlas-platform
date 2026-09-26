// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/header-toolbar.tsx
// انحراف عمدی: فقط منوی کاربر واقعی — بقیهٔ دکمه‌های Metronic (Coffee, Pin, Search …) TODO شدند
'use client';

import { LogOut, User, Settings } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarIndicator,
  AvatarStatus,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atlas/ui';
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { OrgSwitcher } from './org-switcher';
import { BookSwitcher } from './book-switcher';

function nameInitials(name: string | null | undefined): string {
  if (!name) return 'U';
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function HeaderToolbar() {
  const { data: session } = useSession();
  const name = session?.user?.name ?? '';
  const email = session?.user?.email ?? '';
  const initials = nameInitials(name);

  return (
    <nav className="flex items-center gap-2.5">
      {/* TODO: Coffee, MessageSquareCode, Pin, Search buttons (Metronic upstream) */}

      {/* فاز ۱۳: سوییچ سازمان — فقط SUPER_ADMIN، خودش وقتی نقش دیگری باشد چیزی رندر نمی‌کند */}
      <OrgSwitcher />

      {/* فاز ۲۴ کارت ۴: سوییچ دفتر — ADMIN و SUPER_ADMIN، فقط وقتی ماژول حسابداری روشن است */}
      <BookSwitcher />

      {/* منوی کاربر */}
      <DropdownMenu>
        <DropdownMenuTrigger className="cursor-pointer">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {initials}
            </AvatarFallback>
            <AvatarIndicator className="-end-1 -top-1">
              <AvatarStatus variant="online" className="size-2" />
            </AvatarIndicator>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" side="bottom" align="end" sideOffset={11}>
          {/* اطلاعات کاربر */}
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar>
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col items-start min-w-0">
              <span className="text-sm font-semibold text-foreground truncate">{name}</span>
              <span className="text-xs text-muted-foreground truncate">{email}</span>
            </div>
          </div>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <Link href="/profile">
              <User />
              <span>پروفایل</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link href="/settings">
              <Settings />
              <span>تنظیمات</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* TODO: theme toggle (Metronic upstream) */}

          <DropdownMenuItem
            className="text-destructive focus:text-destructive focus:bg-destructive/5"
            onClick={() => signOut({ callbackUrl: '/login' })}
          >
            <LogOut />
            <span>خروج</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
