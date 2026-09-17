// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/context.tsx
'use client';

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { TooltipProvider } from '@atlas/ui';

interface LayoutState {
  style: React.CSSProperties;
  bodyClassName: string;
  isMobile: boolean;
  isSidebarOpen: boolean;
  sidebarToggle: () => void;
}

const LayoutContext = createContext<LayoutState | undefined>(undefined);

interface LayoutProviderProps {
  children: ReactNode;
  style?: React.CSSProperties;
  bodyClassName?: string;
}

export function LayoutProvider({ children, style: customStyle, bodyClassName = '' }: LayoutProviderProps) {
  const isMobile = useIsMobile();
  // به درخواست سعید: سایدبار به‌صورت پیش‌فرض بسته باشد — اپراتور معمولاً فقط با
  // ToolbarMenu کار می‌کند و سایدبار (ابزارهای مدیریتی) را کمتر لازم دارد
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const defaultStyle: React.CSSProperties = {
    '--sidebar-width': '310px',
    // آیکون‌ریل SidebarPrimary حذف شد (به درخواست سعید) — سایدبار بسته‌شده دیگر
    // چیزی برای نشان‌دادن ندارد، پس عرض جمع‌شده صفر است، نه یک ریل ۶۰px
    '--sidebar-collapsed-width': '0px',
    // به درخواست سعید: هدر برای مانیتورهای کم‌ارتفاع فشرده‌تر شد (۶۰px → ۵۲px)
    '--header-height': '52px',
    '--header-height-mobile': '52px',
    '--toolbar-height': '54px',
  } as React.CSSProperties;

  const style: React.CSSProperties = { ...defaultStyle, ...customStyle };

  const sidebarToggle = () => setIsSidebarOpen((open) => !open);

  useEffect(() => {
    if (bodyClassName) {
      const body = document.body;
      const existing = body.className;
      body.className = `${existing} ${bodyClassName}`.trim();
      return () => { body.className = existing; };
    }
  }, [bodyClassName]);

  return (
    <LayoutContext.Provider value={{ bodyClassName, style, isMobile, isSidebarOpen, sidebarToggle }}>
      <div
        data-slot="layout-wrapper"
        className="flex grow"
        data-sidebar-open={isSidebarOpen}
        style={style}
      >
        <TooltipProvider delayDuration={0}>
          {children}
        </TooltipProvider>
      </div>
    </LayoutContext.Provider>
  );
}

export const useLayout = () => {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error('useLayout must be used within a LayoutProvider');
  return ctx;
};
