// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/wrapper.tsx
// انحراف عمدی (به درخواست سعید): ToolbarMenu همیشه در خود Header است (ردیف دوم فقط
// زیر sm) — دیگر نه ردیف Toolbar جدا لازم است، نه breadcrumb؛ main فقط به‌اندازهٔ
// ارتفاع واقعی هدر (یک یا دو ردیف، بسته به breakpoint) padding می‌گیرد؛
// ToolbarActions (Sort/View/Filter/Search) بازار ندارد — TODO شدند
// ۱۴۰۵/۰۶/۱۲: هدر از حالت fixed درآمد و به داخل ظرف اسکرول منتقل شد، پس دیگر
// padding-top جبرانی لازم نیست؛ خودِ هدر جای خودش را در جریان صفحه می‌گیرد.
'use client';

import { useLayout } from '../context';
import { Sidebar } from './sidebar';
import { Header } from './header';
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
      {!isMobile && <Sidebar />}

      <div
        className={cn(
          'grow overflow-y-auto lg:ps-(--sidebar-width) lg:in-data-[sidebar-open=false]:ps-(--sidebar-collapsed-width) duration-300',
          enableTransitions ? 'transition-all duration-300' : 'transition-none',
        )}
      >
        <Header />
        <main className="grow p-5" role="content">
          {children}
        </main>
      </div>
    </>
  );
}
