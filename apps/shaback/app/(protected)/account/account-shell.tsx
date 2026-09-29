'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Luggage, Mail, MapPin, Pencil } from 'lucide-react';
import { UserHero } from '@/partials/common/user-hero';
import { Navbar, NavbarActions } from '@/partials/navbar/navbar';
import { Container } from '@/components/common/container';
import { UserAvatar } from '@/components/common/user-avatar';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';
import { getInitials } from '@/lib/helpers';
import { cn } from '@/lib/utils';

// Built per render so tab labels follow the active language.
function getAccountTabs(t: (key: string) => string) {
  return [
    { label: t('account.shell.tabs.profile'), href: '/account/home/profile' },
    { label: t('account.shell.tabs.edit'), href: '/account/home/edit-profile' },
    { label: t('account.shell.tabs.security'), href: '/account/security' },
    { label: t('account.shell.tabs.preferences'), href: '/account/preferences' },
    {
      label: t('account.shell.tabs.notifications'),
      href: '/account/notifications',
    },
  ];
}

interface AccountShellProps {
  children: ReactNode;
  actions?: ReactNode;
}

export function AccountShell({ children, actions }: AccountShellProps) {
  const { t } = useTranslation();
  const { user, avatarVersion } = useAuthStore();
  const pathname = usePathname();

  const accountTabs = getAccountTabs(t);

  const displayName =
    (user as any)?.full_name || user?.phone || t('account.hero.fallbackName');
  const rawAvatarUrl: string | undefined = (user as any)?.avatar_url ?? undefined;
  const avatarUrl = rawAvatarUrl
    ? `${rawAvatarUrl}${rawAvatarUrl.includes('?') ? '&' : '?'}v=${avatarVersion}`
    : undefined;
  const phone = user?.phone;

  const image = (
    <UserAvatar
      src={avatarUrl}
      name={displayName}
      phone={phone}
      size="xl"
      showIcon={true}
      className="border-[3px] border-green-500"
    />
  );

  return (
    <>
      <UserHero
        name={displayName}
        image={image}
        info={[
          { label: t('account.hero.brand'), icon: Luggage },
          { label: t('account.hero.country'), icon: MapPin },
          ...(phone ? [{ label: phone, icon: Mail }] : []),
        ]}
      />

      <Container>
        <Navbar>
          <div className="grid">
            <div className="kt-scrollable-x-auto">
              <div className="flex items-stretch gap-1 bg-transparent p-0 h-auto">
                {accountTabs.map((tab) => {
                  const isActive =
                    pathname === tab.href ||
                    pathname.startsWith(tab.href + '/');
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={cn(
                        'flex items-center px-3 py-3.5 text-sm border-b-2 border-transparent whitespace-nowrap',
                        'hover:text-primary hover:border-primary transition-colors',
                        isActive
                          ? 'text-primary border-primary font-medium'
                          : 'text-secondary-foreground',
                      )}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <NavbarActions>
            {actions ?? (
              <Button asChild>
                <Link href="/account/home/edit-profile">
                  <Pencil className="size-4" />
                  {t('account.shell.editProfile')}
                </Link>
              </Button>
            )}
          </NavbarActions>
        </Navbar>
      </Container>

      <Container>{children}</Container>
    </>
  );
}
