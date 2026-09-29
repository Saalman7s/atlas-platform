'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { SearchDialog } from '@/app/components/partials/dialogs/search/search-dialog';
import { ChatSheet } from '@/app/components/partials/topbar/chat-sheet';
import { DropdownMenuApps } from '@/app/components/partials/topbar/dropdown-menu-apps';
import { NotificationsSheet } from '@/app/components/partials/topbar/notifications-sheet';
import { UserDropdownMenu } from '@/app/components/partials/topbar/user-dropdown-menu';
import { useAuthStore } from '@/store/authStore';
import { Bell, Building2, Headset, Search } from 'lucide-react';
import { DEFAULT_AVATAR_URL } from '@/lib/constants';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUnreadCount } from '@/hooks/use-notifications';
import { useScrollPosition } from '@/hooks/use-scroll-position';
import { useSupportChat } from '@/providers/support-chat-provider';
import { UserAvatar } from '@/components/common/user-avatar';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { Breadcrumb } from './breadcrumb';

export function Header() {
  const { t } = useTranslation();
  const { isOpen: isChatOpen, setIsOpen: setChatOpen } = useSupportChat();

  const mobileMode = useIsMobile();
  const { user, avatarVersion } = useAuthStore();
  const { data: unreadCount } = useUnreadCount();
  const userDisplayName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
    user?.full_name?.trim() ||
    user?.phone ||
    t('components.layouts.header.fallbackUserName');
  const avatarRaw = user?.avatar_url || DEFAULT_AVATAR_URL;
  const avatarBase = avatarRaw.startsWith('http')
    ? avatarRaw
    : toAbsoluteUrl(avatarRaw);
  const avatarSrc = user?.avatar_url
    ? `${avatarBase}${avatarBase.includes('?') ? '&' : '?'}v=${avatarVersion}`
    : avatarBase;

  const scrollPosition = useScrollPosition();
  const headerSticky: boolean = scrollPosition > 0;

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border',
      )}
    >
      <Container className="flex items-stretch lg:gap-4">
        {/* HeaderLogo — mobile nav access now lives in the bottom nav's "بیشتر" sheet */}
        <div className="flex gap-1 lg:hidden items-center gap-2.5">
          <Link href="/" className="shrink-0">
            <img
              src={toAbsoluteUrl('/media/app/mini-logo.svg')}
              className="h-[25px] w-full"
              alt="mini-logo"
            />
          </Link>
        </div>

        {/* Main Content */}
        {!mobileMode && <Breadcrumb />}

        {/* HeaderTopbar — ms-auto keeps this at the inline-end (left in RTL) always */}
        <div className="ms-auto flex items-center gap-3">
          <SearchDialog
            trigger={
              <Button
                variant="ghost"
                mode="icon"
                shape="circle"
                className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
              >
                <Search className="size-4.5!" />
              </Button>
            }
          />
          <NotificationsSheet
            trigger={
              <Button
                variant="ghost"
                mode="icon"
                shape="circle"
                className="relative size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
              >
                <Bell className="size-4.5!" />
                {!!unreadCount && (
                  <span className="absolute -top-0.5 -end-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Button>
            }
          />
          <ChatSheet
            open={isChatOpen}
            onOpenChange={setChatOpen}
            trigger={
              <Button
                variant="ghost"
                mode="icon"
                shape="circle"
                className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
              >
                <Headset className="size-4.5!" />
              </Button>
            }
          />
          <DropdownMenuApps
            trigger={
              <Button
                variant="ghost"
                mode="icon"
                shape="circle"
                className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
              >
                <Building2 className="size-4.5!" />
              </Button>
            }
          />
          <UserDropdownMenu
            trigger={
              <button className="shrink-0 cursor-pointer focus:outline-none">
                <UserAvatar
                  src={avatarSrc}
                  name={userDisplayName}
                  size="sm"
                />
              </button>
            }
          />
        </div>
      </Container>
    </header>
  );
}
