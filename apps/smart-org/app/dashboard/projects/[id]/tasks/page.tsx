// تب «تسک‌ها» ی یک پروژه — محتوای تب، داخل قالب `[id]/layout.tsx` که سربرگ و
// تب‌ها را می‌گذارد. پس این صفحه خودش `PageShell` **نمی‌گذارد** (همان کار
// `[id]/page.tsx` ی کارت ۶؛ ساختار «Detail + Tabs» ی AGENT_TEMPLATE).
//
// همان گیت صفحه‌های دیگر این مسیر: `loadProject` (کارت ۶) هم `requirePmContext`
// را می‌زند و هم پروژه را با فیلتر `atlas_workspace_id` می‌خواند، پس پروژه‌ی محیط
// کاری دیگر همین‌جا به `PmErrorCard` می‌رسد و هیچ درخواست تسکی زده نمی‌شود.
//
// داده‌ی تسک‌ها عمداً سمت **مرورگر** خوانده می‌شود (نه server component مثل
// `[id]/page.tsx`): فیلتر، صفحه‌بندی و کشیدن کانبان همه تعاملی‌اند و هر کدام
// یک رفت‌وبرگشت به `/api/pm/tasks` است، نه رندر دوباره‌ی کل صفحه.
import { PmErrorCard } from '../../_components/pm-error'
import { loadProject } from '../_components/load-project'
import { TaskViews } from './_components/task-views'

export const dynamic = 'force-dynamic'

export default async function ProjectTasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const loaded = await loadProject(decodeURIComponent(id))

  // قالب خودش همین خطا را با سربرگ نشان داده است؛ این‌جا فقط کارت، بی تکرار عنوان.
  if (!loaded.ok) return <PmErrorCard error={loaded.error} />

  return <TaskViews projectId={loaded.project.name} canManage={loaded.ctx.canManage} />
}
