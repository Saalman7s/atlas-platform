// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/wrapper.tsx
// انحراف عمدی (به درخواست سعید): ۴ آیتم ToolbarMenu به هدر منتقل شدند (به‌جای
// breadcrumb) — پس دیگر ردیف Toolbar جدا فقط برای موبایل لازم است (ToolbarMenuMobile)،
// نه برای دسکتاپ؛ ToolbarActions (Sort/View/Filter/Search) بازار ندارد — TODO شدند
'use client';

import { useLayout } from '../context';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { Toolbar, ToolbarHeading } from './toolbar';
import { ToolbarMenuMobile } from './toolbar-menu-mobile';
import { HeaderBreadcrumbs } from './header-breadcrumbs';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function Wrapper({ children }: { children: React.ReactNode }) {
  const { isMobile } = useLayout();
  const [enableTransitions, setEnableTransitions] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setEnableTransitions(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <>
      <Header />
      {!isMobile && <Sidebar />}

      <div
        className={cn(
          'grow overflow-y-auto pt-(--header-height-mobile) lg:pt-(--header-height) lg:ps-(--sidebar-width) lg:in-data-[sidebar-open=false]:ps-(--sidebar-collapsed-width) duration-300',
          enableTransitions ? 'transition-all duration-300' : 'transition-none',
        )}
      >
        {isMobile && (
          <Toolbar>
            <ToolbarHeading>
              <ToolbarMenuMobile />
            </ToolbarHeading>
          </Toolbar>
        )}

        <main className="grow p-5" role="content">
          {isMobile && <HeaderBreadcrumbs />}
          {children}
        </main>
      </div>
    </>
  );
}
