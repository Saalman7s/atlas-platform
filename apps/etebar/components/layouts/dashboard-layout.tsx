'use client'

import { ReactNode, useEffect } from 'react'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'
import { BottomNav } from './bottom-nav/bottom-nav'
import { CreditModuleProvider } from '@/components/providers/credit-module-provider'

export function DashboardLayout({ children, creditModuleEnabled = true }: { children: ReactNode; creditModuleEnabled?: boolean }) {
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
    <CreditModuleProvider enabled={creditModuleEnabled}>
      {!isMobile && <Sidebar />}
      <div className="wrapper flex grow flex-col min-w-0">
        <Header />
        <main className="grow pt-5" role="content">
          {children}
        </main>
        <div className="pb-24 lg:pb-0">
          <Footer />
        </div>
      </div>
      <BottomNav />
    </CreditModuleProvider>
  )
}
