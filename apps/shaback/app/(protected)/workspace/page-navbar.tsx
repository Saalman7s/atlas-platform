'use client';

import { Navbar } from '@/app/components/partials/navbar/navbar';
import { NavbarMenu } from '@/app/components/partials/navbar/navbar-menu';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { useSettings } from '@/providers/settings-provider';
import { Container } from '@/components/common/container';

const WorkspacePageNavbar = () => {
  const { settings } = useSettings();

  const rawItems = MENU_SIDEBAR.find(
    (item) => item.children?.some((c) => c.path === '/workspace/all'),
  )?.children;

  const workspaceMenuConfig = rawItems?.filter((item) => !item.hideFromMenu);

  if (workspaceMenuConfig && settings?.layout === 'main') {
    return (
      <Navbar>
        <Container>
          <NavbarMenu items={workspaceMenuConfig} />
        </Container>
      </Navbar>
    );
  } else {
    return <></>;
  }
};

export { WorkspacePageNavbar };
