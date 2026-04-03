'use client';

import { ReactNode, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSettings } from '@/providers/settings-provider';
import { Footer } from '@/components/layouts/footer/footer';

const Sidebar = dynamic(
  () => import('@/components/layouts/sidebar/sidebar').then(m => ({ default: m.Sidebar })),
  { ssr: false },
);
const Header = dynamic(
  () => import('@/components/layouts/header/header').then(m => ({ default: m.Header })),
  { ssr: false },
);

export function Demo1Layout({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile();
  const { settings, setOption } = useSettings();

  useEffect(() => {
    setOption('layout', 'demo1');
  }, [setOption]);

  useEffect(() => {
    const bodyClass = document.body.classList;
    if (settings.layouts.demo1.sidebarCollapse) {
      bodyClass.add('sidebar-collapse');
    } else {
      bodyClass.remove('sidebar-collapse');
    }
  }, [settings]);

  useEffect(() => {
    const bodyClass = document.body.classList;
    bodyClass.add('demo1', 'sidebar-fixed', 'header-fixed');
    const timer = setTimeout(() => bodyClass.add('layout-initialized'), 1000);
    return () => {
      bodyClass.remove('demo1', 'sidebar-fixed', 'sidebar-collapse', 'header-fixed', 'layout-initialized');
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {!isMobile && <Sidebar />}
      <div className="wrapper flex grow flex-col">
        <Header />
        <main className="grow pt-5" role="content">
          {children}
        </main>
        <Footer />
      </div>
    </>
  );
}
