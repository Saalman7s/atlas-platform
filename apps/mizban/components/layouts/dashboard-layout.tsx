// Source: apps/etebar/components/layouts/dashboard-layout.tsx
'use client'

import { ReactNode, useEffect } from 'react'
import { useIsMobile } from '@/hooks/use-mobile'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'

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
        <Footer />
      </div>
    </>
  )
}
