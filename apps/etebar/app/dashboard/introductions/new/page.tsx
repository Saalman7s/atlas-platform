'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { KeenIcon } from '@/components/ui/keenicons'
import { IntroductionForm } from '../_components/introduction-form'

export default function NewIntroductionPage() {
  const searchParams = useSearchParams()
  const purchaseRequestId = searchParams.get('purchaseRequestId') ?? undefined

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="/dashboard">پیشخوان</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink href="/dashboard/introductions">معرفی‌نامه‌ها</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>جدید</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <ToolbarTitle>معرفی‌نامه جدید</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions><Link href="/dashboard/introductions"><Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button></Link></ToolbarActions>
        </Toolbar>
      </Container>
      <Container><IntroductionForm initialPurchaseRequestId={purchaseRequestId} /></Container>
    </>
  )
}
