'use client'

import { ReactNode, useEffect } from 'react'
import { useIsMobile } from '@/hooks/use-mobile'
import { useSidebar } from '@/hooks/use-sidebar'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  const { isCollapsed } = useSidebar()

  useEffect(() => {
    const bodyClass = document.body.classList
    bodyClass.add('demo1', 'sidebar-fixed', 'header-fixed')

    const timer = setTimeout(() => {
      bodyClass.add('layout-initialized')
    }, 300)

    return () => {
      bodyClass.remove('demo1', 'sidebar-fixed', 'sidebar-collapse', 'header-fixed', 'layout-initialized')
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (isCollapsed) {
      document.body.classList.add('sidebar-collapse')
    } else {
      document.body.classList.remove('sidebar-collapse')
    }
  }, [isCollapsed])

  return (
    <>
      {!isMobile && <Sidebar />}
      <div className="wrapper flex grow flex-col">
        <Header />
        <main className="grow pt-5 lg:pt-[70px]" role="content">
          <div className="container-fixed">
            {children}
          </div>
        </main>
        <Footer />
      </div>
    </>
  )
}
