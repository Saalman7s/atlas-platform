'use client'

import { useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { IntroductionForm } from '../_components/introduction-form'

export default function NewIntroductionPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const purchaseRequestId = searchParams.get('purchaseRequestId') ?? undefined

  // اگر purchaseRequestId داریم، redirect به صفحه PR
  useEffect(() => {
    if (purchaseRequestId) {
      router.replace(`/dashboard/purchase-requests/${purchaseRequestId}`)
    }
  }, [purchaseRequestId, router])

  // اگر در حال redirect هستیم، چیزی نمایش نده
  if (purchaseRequestId) {
    return null
  }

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
