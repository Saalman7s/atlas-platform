import Link from 'next/link'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { KeenIcon } from '@/components/ui/keenicons'
import { IntroductionForm } from '../../_components/introduction-form'

export default async function EditIntroductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="/dashboard">داشبورد</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink href="/dashboard/introductions">معرفی‌نامه‌ها</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink href={`/dashboard/introductions/${id}`}>{id}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>ویرایش</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <ToolbarTitle>ویرایش معرفی‌نامه</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions><Link href={`/dashboard/introductions/${id}`}><Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button></Link></ToolbarActions>
        </Toolbar>
      </Container>
      <Container><IntroductionForm introductionId={id} /></Container>
    </>
  )
}
