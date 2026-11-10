// قالب جزئیات پروژه — سربرگ + تب‌ها، برای `page.tsx` ی خودش و صفحه‌ی
// `tasks/` ی کارت ۷.
//
// Source (شکل): apps/etebar/app/dashboard/personnel/[id]/layout.tsx
// (Toolbar + Tabs ی مترونیک؛ ساختار «صفحه جزئیات (Detail + Tabs)» ی
// docs/core/AGENT_TEMPLATE.md §ساختار فایل‌های استاندارد).
//
// drift از آن الگو: این‌جا server component است و پروژه را سمت سرور می‌خواند
// (`loadProject`)، نه `useQuery` در مرورگر — چون همه‌ی تماس‌های ERPNext باید
// سمت سرور بمانند (تصمیم §۲ ی PLAN) و برای یک سند، route ی جداگانه لازم نیست.
// `UserHero` هم نیست: پروژه آدم نیست و avatar/ایمیل ندارد.
import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  Badge,
  Button,
  Container,
  KeenIcon,
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { PmErrorShell } from '../_components/pm-error'
import { PROJECT_STATUS_LABELS } from '../_strings'
import { loadProject } from './_components/load-project'
import { ProjectTabs } from './_components/project-tabs'

export const dynamic = 'force-dynamic'

export default async function ProjectLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>
  children: ReactNode
}) {
  const { id } = await params
  const projectId = decodeURIComponent(id)
  const loaded = await loadProject(projectId)

  if (!loaded.ok) {
    // پروژه‌ی بی `atlas_workspace_id` (یا متعلق به محیط کاری دیگر) هم به همین
    // شاخه می‌رسد — `ErpNotFoundError` از `getProject` ی فیلتردار.
    return <PmErrorShell error={loaded.error} title="پروژه" description={projectId} />
  }

  const { project } = loaded
  const statusLabel = PROJECT_STATUS_LABELS[project.status] ?? project.status

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle className="flex items-center gap-2.5">
              {project.project_name}
              <Badge variant={project.status === 'Completed' ? 'success' : 'outline'}>{statusLabel}</Badge>
            </ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              <span className="font-mono" dir="ltr">
                {project.name}
              </span>
              {project.customer ? ` · مشتری: ${project.customer}` : ''}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/projects">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                فهرست پروژه‌ها
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <ProjectTabs projectId={project.name} />
      </Container>

      <Container className="space-y-5 pb-10">{children}</Container>
    </>
  )
}
