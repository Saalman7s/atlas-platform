// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/header.tsx
// انحراف عمدی (به درخواست سعید): به‌جای HeaderBreadcrumbs، همان ۴ آیتم پرکاربرد
// ToolbarMenu (فروش/فاکتورها/محصولات/مرجوعی) مستقیم در هدر — بدون هیچ‌وقت «... منو».
// از sm (۶۴۰px) به بالا (تبلت و دسکتاپ) در همان ردیف هدر جا می‌شوند. زیر sm (موبایل)
// جا نمی‌شوند، پس در ردیف دوم زیر هدر می‌آیند — باز هم همان لیست دکمه‌ها، نه دراپ‌داون.
'use client';

import { HeaderLogo } from './header-logo';
import { HeaderToolbar } from './header-toolbar';
import { ToolbarMenu } from './toolbar-menu';

export function Header() {
  return (
    <header className="flex flex-col fixed z-10 top-0 start-0 end-0 shrink-0 bg-background/95 border-b border-border backdrop-blur-sm supports-backdrop-filter:bg-background/60 pe-[var(--removed-body-scroll-bar-size,0px)]">
      <div className="@container grow pe-5 flex items-stretch justify-between gap-2.5 min-w-0 h-(--header-height-mobile) sm:h-(--header-height)">
        <div className="flex items-stretch gap-x-4 min-w-0">
          <HeaderLogo />
          <div className="hidden sm:flex">
            <ToolbarMenu />
          </div>
        </div>
        <HeaderToolbar />
      </div>

      {/* ردیف دوم — فقط موبایل (زیر sm)، همان لیست دکمه‌ها بدون دراپ‌داون */}
      <div className="sm:hidden border-t border-border px-3 h-(--toolbar-height) flex items-center">
        <ToolbarMenu />
      </div>
    </header>
  );
}
