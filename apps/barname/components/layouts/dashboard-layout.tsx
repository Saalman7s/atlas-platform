// Source: apps/etebar/components/layouts/dashboard-layout.tsx
//
// تفاوت با مرجع: `CreditModuleProvider` و prop ی `creditModuleEnabled` حذف شد (مخصوص etebar).
// hook های چیدمان (`use-sidebar`, `use-body-class`, `use-current-user`, `use-menu`,
// `use-scroll-position`) در etebar زیر `apps/etebar/hooks/**` هستند و هیچ منطق تجاری ندارند
// ⇒ جای درستشان `packages/core/ui/hooks/**` است (قانون ۰/۱۴)؛ این کارت مالک core و مالک
// `apps/barname/hooks/**` نیست، پس کنار مصرف‌کننده نشسته‌اند (`./hooks/**`، قانون ۳).
'use client'

import { ReactNode, useEffect } from 'react'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from './hooks/use-sidebar'
import { useBodyClass } from './hooks/use-body-class'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'
import { BottomNav } from './bottom-nav/bottom-nav'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  const { isCollapsed } = useSidebar()

  useBodyClass('demo1 sidebar-fixed header-fixed')
  useBodyClass(isCollapsed ? 'sidebar-collapse' : '')

  useEffect(() => {
    const timer = setTimeout(() => {
      document.body.classList.add('layout-initialized')
    }, 300)
    return () => {
      clearTimeout(timer)
      document.body.classList.remove('layout-initialized')
    }
  }, [])

  return (
    <>
      {!isMobile && <Sidebar />}
      <div className="wrapper flex grow flex-col">
        <Header />
        <main className="grow pt-5" role="content">
          {children}
        </main>
        <div className="pb-24 lg:pb-0">
          <Footer />
        </div>
      </div>
      <BottomNav />
    </>
  )
}
