// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/header.tsx
// انحراف عمدی (به درخواست سعید): به‌جای HeaderBreadcrumbs، همان ۴ آیتم پرکاربرد
// ToolbarMenu (فروش/فاکتورها/محصولات/مرجوعی) مستقیم در هدر — یک ردیف کمتر، دسترسی سریع‌تر
'use client';

import { HeaderLogo } from './header-logo';
import { HeaderToolbar } from './header-toolbar';
import { ToolbarMenu } from './toolbar-menu';
import { useLayout } from '../context';

export function Header() {
  const { isMobile } = useLayout();

  return (
    <header className="flex items-stretch fixed z-10 top-0 start-0 end-0 shrink-0 bg-background/95 border-b border-border backdrop-blur-sm supports-backdrop-filter:bg-background/60 h-(--header-height-mobile) lg:h-(--header-height) pe-[var(--removed-body-scroll-bar-size,0px)]">
      <div className="@container grow pe-5 flex items-stretch justify-between gap-2.5">
        <div className="flex items-stretch gap-x-6 min-w-0">
          <HeaderLogo />
          {!isMobile && <ToolbarMenu />}
        </div>
        <HeaderToolbar />
      </div>
    </header>
  );
}
