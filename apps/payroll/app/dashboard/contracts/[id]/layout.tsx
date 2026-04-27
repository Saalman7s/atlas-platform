'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/layout.tsx

import { use, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { FileText, Users, MoveRight } from 'lucide-react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@atlas/ui'
import { Container } from '@/components/layout/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/layout/toolbar'
import { ContractHero } from './components/contract-hero'

type NavRoutes = Record<
  string,
  {
    title: string
    icon: React.FC<React.SVGProps<SVGSVGElement>>
    path: string
  }
>

export default function ContractLayout({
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
      overview: {
        title: 'اطلاعات کلی',
        icon: FileText,
        path: `/dashboard/contracts/${id}`,
      },
      personnel: {
        title: 'پرسنل',
        icon: Users,
        path: `/dashboard/contracts/${id}/personnel`,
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
      setActiveTab('overview')
    }
  }, [navRoutes, pathname])

  const { data: contractData, isLoading } = useQuery({
    queryKey: ['payroll-contract', id],
    queryFn: async () => {
      const response = await fetch(`/api/payroll-contracts/${id}`)

      if (response.status === 404) {
        router.push('/dashboard/contracts')
      }

      if (!response.ok) {
        const { error } = await response.json()
        throw new Error(error)
      }

      return response.json()
    },
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  })

  const contract = contractData?.data

  const handleTabClick = (key: string, path: string) => {
    setActiveTab(key)
    router.push(path)
  }

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>جزئیات پیمان</ToolbarTitle>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard">داشبورد</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/contracts">پیمان‌ها</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{contract?.name || '...'}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </ToolbarHeading>
        <ToolbarActions>
          <Button asChild variant="outline">
            <Link href="/dashboard/contracts">
              بازگشت به لیست <MoveRight className="ms-2" />
            </Link>
          </Button>
        </ToolbarActions>
      </Toolbar>

      <ContractHero contract={contract} isLoading={isLoading} />

      <Tabs defaultValue={activeTab} value={activeTab}>
        <TabsList variant="line" className="mb-5">
          {Object.entries(navRoutes).map(([key, { title, icon: Icon, path }]) => (
            <TabsTrigger
              key={key}
              value={key}
              disabled={isLoading}
              onClick={() => handleTabClick(key, path)}
            >
              <Icon />
              <span>{title}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {children}
    </Container>
  )
}
