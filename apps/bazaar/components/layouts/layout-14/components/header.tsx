// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/header.tsx
// انحراف عمدی (به درخواست سعید): به‌جای HeaderBreadcrumbs، همان ۴ آیتم پرکاربرد
// ToolbarMenu (فروش/فاکتورها/محصولات/مرجوعی) مستقیم در هدر — بدون هیچ‌وقت «... منو».
// از sm (۶۴۰px) به بالا (تبلت و دسکتاپ) در همان ردیف هدر جا می‌شوند. زیر sm (موبایل)
// جا نمی‌شوند، پس در ردیف دوم زیر هدر می‌آیند — باز هم همان لیست دکمه‌ها، نه دراپ‌داون.
//
// انحراف عمدی دوم (به درخواست سعید، ۱۴۰۵/۰۶/۱۲): هدر دیگر fixed نیست و با صفحه اسکرول
// می‌شود. سر صندوق ارتفاع صفحه گران است و یک نوار همیشه‌حاضر بالای صفحه فقط جا می‌گیرد؛
// به‌جایش صفحهٔ فروش در موبایل/تبلت نوار «قابل پرداخت + ثبت فاکتور» را به پایین می‌چسباند.
'use client';

import { HeaderLogo } from './header-logo';
import { HeaderToolbar } from './header-toolbar';
import { ToolbarMenu } from './toolbar-menu';

export function Header() {
  return (
    <header className="flex flex-col shrink-0 bg-background border-b border-border">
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
