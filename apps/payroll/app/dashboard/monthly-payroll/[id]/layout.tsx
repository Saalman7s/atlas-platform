// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/layout.tsx
'use client'

import React, { use, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { MoveLeft, FileText, Users } from 'lucide-react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { PayrollProvider } from './components/payroll-context'
import PayrollHero from './components/payroll-hero'

type NavRoutes = Record<
  string,
  {
    title: string
    icon: React.FC<React.SVGProps<SVGSVGElement>>
    path: string
  }
>

export default function MonthlyPayrollLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>
  children: React.ReactNode
}) {
  const { id } = use(params)
  const pathname = usePathname()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<string>('')

  const navRoutes = useMemo<NavRoutes>(
    () => ({
      general: {
        title: 'جزئیات',
        icon: FileText,
        path: `/dashboard/monthly-payroll/${id}`,
      },
      items: {
        title: 'فیش‌های حقوقی',
        icon: Users,
        path: `/dashboard/monthly-payroll/${id}/items`,
      },
    }),
    [id]
  )

  useEffect(() => {
    const found = Object.keys(navRoutes).find(
      (key) => pathname === navRoutes[key].path
    )
    if (found) {
      setActiveTab(found)
    } else {
      setActiveTab('general')
    }
  }, [navRoutes, pathname])

  const { data: payroll, isLoading } = useQuery({
    queryKey: ['monthly-payroll', id],
    queryFn: async () => {
      const response = await fetch(`/api/monthly-payroll/${id}`)

      if (response.status === 404) {
        router.push('/dashboard/monthly-payroll')
      }

      if (!response.ok) {
        const { message } = await response.json()
        throw new Error(message)
      }

      const json = await response.json()
      return json.data
    },
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  })

  const handleTabClick = (key: string, path: string) => {
    setActiveTab(key)
    router.push(path)
  }

  return (
    <PayrollProvider payroll={payroll} isLoading={isLoading}>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>حقوق ماهانه</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard">داشبورد</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/monthly-payroll">
                    حقوق ماهانه
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>جزئیات</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/dashboard/monthly-payroll">
                <MoveLeft /> بازگشت
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
        <PayrollHero payroll={payroll} isLoading={isLoading} />
        <Tabs defaultValue={activeTab} value={activeTab}>
          <TabsList variant="line" className="mb-5">
            {Object.entries(navRoutes).map(
              ([key, { title, icon: Icon, path }]) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  disabled={isLoading}
                  onClick={() => handleTabClick(key, path)}
                >
                  <Icon />
                  <span>{title}</span>
                </TabsTrigger>
              )
            )}
          </TabsList>
        </Tabs>
        {children}
      </Container>
    </PayrollProvider>
  )
}
