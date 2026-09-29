'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Navbar, NavbarActions } from '@/app/components/partials/navbar/navbar';
import { NavbarMenu } from '@/app/components/partials/navbar/navbar-menu';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { useSettings } from '@/providers/settings-provider';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';

const PageNavbar = () => {
  const { t } = useTranslation();
  const { settings } = useSettings();
  // Matched by route instead of title so the lookup survives menu translation.
  const accountMenu = MENU_SIDEBAR.find((item) =>
    item.children?.some((child) => child.path?.startsWith('/account')),
  );
  const accountMenuConfig = accountMenu?.children;

  if (accountMenuConfig && settings?.layout === 'main') {
    return (
      <Container>
      <Navbar>
        <NavbarMenu items={accountMenuConfig} />
        <NavbarActions>
          <Button asChild>
            <Link href="/account/home/edit-profile">
              {t('account.shell.editProfile')}
            </Link>
          </Button>
        </NavbarActions>
      </Navbar>
      </Container>
    );
  }
  
  return null;
};

export { PageNavbar };
