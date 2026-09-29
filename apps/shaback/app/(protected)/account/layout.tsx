'use client';

import { Fragment, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { UserHero } from '@/app/components/partials/common/user-hero';
import { UserAvatar } from '@/components/common/user-avatar';
import { useAuthStore } from '@/store/authStore';
import { getInitials } from '@/lib/helpers';
import { Luggage, Mail, MapPin } from 'lucide-react';
import { Container } from '@/components/common/container';
import { PageNavbar } from './page-navbar';

interface AccountLayoutProps {
  children: ReactNode;
}

export default function AccountLayout({ children }: AccountLayoutProps) {
  const { t } = useTranslation();
  const { user, avatarVersion } = useAuthStore();

  const displayName = user?.first_name 
    ? (user.last_name ? `${user.first_name} ${user.last_name}` : user.first_name)
    : (user?.phone || t('account.hero.fallbackName'));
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
      className="border-[3px] border-success"
    />
  );

  return (
    <Fragment>
      <UserHero
        name={displayName}
        image={image}
        info={[
          { label: t('account.hero.brand'), icon: Luggage },
          { label: t('account.hero.country'), icon: MapPin },
          ...(phone ? [{ label: phone, icon: Mail }] : []),
        ]}
      />
      <PageNavbar />
      {children}
    </Fragment>
  );
}
