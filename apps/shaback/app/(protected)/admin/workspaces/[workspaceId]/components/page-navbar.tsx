'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Navbar, NavbarActions } from '@/app/components/partials/navbar/navbar';
import { NavbarMenu } from '@/app/components/partials/navbar/navbar-menu';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { MenuConfig } from '@/config/types';

interface PageNavbarProps {
  workspaceId: string;
}

export function PageNavbar({ workspaceId }: PageNavbarProps) {
  const { t } = useTranslation();
  const navItems: MenuConfig = [
    { title: t('admin.workspaceDetail.nav.overview'), path: `/admin/workspaces/${workspaceId}/overview` },
    { title: t('admin.workspaceDetail.nav.members'), path: `/admin/workspaces/${workspaceId}/members` },
    { title: t('admin.workspaceDetail.nav.channels'), path: `/admin/workspaces/${workspaceId}/channels` },
    { title: t('admin.workspaceDetail.nav.posts'), path: `/admin/workspaces/${workspaceId}/posts` },
    { title: t('admin.workspaceDetail.nav.teams'), path: `/admin/workspaces/${workspaceId}/teams` },
  ];

  return (
    <Container>
      <Navbar>
        <NavbarMenu items={navItems} />
        <NavbarActions>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/workspaces">
              <ArrowLeft className="size-4 me-1" />
              {t('admin.plans.back')}
            </Link>
          </Button>
        </NavbarActions>
      </Navbar>
    </Container>
  );
}
